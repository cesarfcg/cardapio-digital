from django.test import TestCase
from django.contrib.auth import get_user_model
from decimal import Decimal
from types import SimpleNamespace
from django.utils import timezone
from rest_framework.test import APIClient

from apps.pedidos.models import Categoria, ItemPedido, Pedido, Produto
from apps.pedidos.serializers import PedidoSerializer


class PedidoSerializerTests(TestCase):
    def setUp(self):
        self.cliente = get_user_model().objects.create_user(
            username='cliente@example.com',
            email='cliente@example.com',
            password='SenhaSegura123!',
        )
        self.categoria = Categoria.objects.create(nome='Lanches', ordem=1)
        self.produto = Produto.objects.create(
            categoria=self.categoria,
            nome='Hambúrguer',
            preco=Decimal('12.50'),
        )
        self.request = SimpleNamespace(user=self.cliente)

    def serializer(self, data):
        return PedidoSerializer(data=data, context={'request': self.request})

    def test_create_nested_items_freezes_product_price(self):
        serializer = self.serializer({
            'tipo': 'mesa',
            'mesa': 3,
            'itens': [{'produto': self.produto.pk, 'quantidade': 2}],
        })
        self.assertTrue(serializer.is_valid(), serializer.errors)

        pedido = serializer.save(cliente=self.cliente)
        item = ItemPedido.objects.get(pedido=pedido)
        self.produto.preco = Decimal('15.00')
        self.produto.save()

        self.assertEqual(item.preco_unitario, Decimal('12.50'))
        self.assertEqual(pedido.total, Decimal('25.00'))
        self.assertEqual(PedidoSerializer(pedido).data['tipo'], 'mesa')
        self.assertEqual(PedidoSerializer(pedido).data['itens'][0]['produto_nome'], 'Hambúrguer')

    def test_table_order_requires_table_number(self):
        serializer = self.serializer({
            'tipo': 'mesa',
            'itens': [{'produto': self.produto.pk, 'quantidade': 1}],
        })

        self.assertFalse(serializer.is_valid())
        self.assertIn('mesa', serializer.errors)

    def test_unavailable_product_cannot_be_added(self):
        self.produto.disponivel = False
        self.produto.save()
        serializer = self.serializer({
            'tipo': 'retirada',
            'itens': [{'produto': self.produto.pk, 'quantidade': 1}],
        })

        self.assertFalse(serializer.is_valid())
        self.assertIn('itens', serializer.errors)

    def test_customer_cannot_exceed_two_open_orders(self):
        Pedido.objects.create(cliente=self.cliente, tipo='MESA', mesa=1)
        Pedido.objects.create(cliente=self.cliente, tipo='MESA', mesa=2)
        serializer = self.serializer({
            'tipo': 'retirada',
            'itens': [{'produto': self.produto.pk, 'quantidade': 1}],
        })

        self.assertFalse(serializer.is_valid())
        self.assertIn('detail', serializer.errors)


class PedidoEndpointTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.cliente = user_model.objects.create_user(
            username='cliente@example.com',
            email='cliente@example.com',
            password='SenhaSegura123!',
            first_name='Cliente',
        )
        self.outro_cliente = user_model.objects.create_user(
            username='outro@example.com',
            email='outro@example.com',
            password='SenhaSegura123!',
        )
        self.admin = user_model.objects.create_user(
            username='admin@example.com',
            email='admin@example.com',
            password='SenhaSegura123!',
            is_staff=True,
        )
        self.categoria = Categoria.objects.create(nome='Lanches', ordem=1)
        self.produto = Produto.objects.create(
            categoria=self.categoria,
            nome='Hambúrguer',
            preco=Decimal('12.50'),
        )
        self.client = APIClient()

    def criar_pedido(self):
        return Pedido.objects.create(cliente=self.cliente, tipo='mesa', mesa=3)

    def test_create_order_and_keep_customer_data_private(self):
        self.client.force_authenticate(self.cliente)
        response = self.client.post('/api/pedidos/', {
            'cliente': self.outro_cliente.pk,
            'status': Pedido.STATUS_ENTREGUE,
            'tipo': 'mesa',
            'mesa': 3,
            'nota': 5,
            'itens': [{
                'produto': self.produto.pk,
                'quantidade': 2,
                'preco_unitario': '0.01',
            }],
        }, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['total'], '25.00')
        self.assertEqual(response.data['cliente'], self.cliente.pk)
        self.assertEqual(response.data['status'], Pedido.STATUS_RECEBIDO)
        self.assertIsNone(response.data['nota'])
        self.assertEqual(response.data['itens'][0]['preco_unitario'], '12.50')
        pedido_id = response.data['id']
        self.assertEqual(self.client.get('/api/pedidos/').data['count'], 1)

        self.client.force_authenticate(self.outro_cliente)
        self.assertEqual(self.client.get('/api/pedidos/').data['count'], 0)
        self.assertEqual(self.client.get(f'/api/pedidos/{pedido_id}/').status_code, 404)

    def test_order_input_validation_and_takeaway_table_handling(self):
        self.client.force_authenticate(self.cliente)
        url = '/api/pedidos/'
        valid_item = [{'produto': self.produto.pk, 'quantidade': 1}]
        invalid_payloads = [
            {'tipo': 'retirada', 'itens': []},
            {'tipo': 'mesa', 'itens': valid_item},
            {'tipo': 'mesa', 'mesa': 31, 'itens': valid_item},
            {'tipo': 'retirada', 'itens': [{'produto': self.produto.pk, 'quantidade': 21}]},
        ]
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                self.assertEqual(self.client.post(url, payload, format='json').status_code, 400)

        self.produto.disponivel = False
        self.produto.save(update_fields=['disponivel'])
        unavailable = self.client.post(url, {
            'tipo': 'retirada',
            'itens': valid_item,
        }, format='json')
        self.assertEqual(unavailable.status_code, 400)

        self.produto.disponivel = True
        self.produto.save(update_fields=['disponivel'])
        takeaway = self.client.post(url, {
            'tipo': 'retirada',
            'mesa': 4,
            'itens': valid_item,
        }, format='json')
        self.assertEqual(takeaway.status_code, 201)
        self.assertIsNone(takeaway.data['mesa'])

    def test_open_order_limit_counts_only_nonterminal_orders(self):
        Pedido.objects.create(cliente=self.cliente, tipo='mesa', mesa=1)
        Pedido.objects.create(
            cliente=self.cliente,
            tipo='retirada',
            status=Pedido.STATUS_EM_PREPARO,
        )
        self.client.force_authenticate(self.cliente)
        payload = {
            'tipo': 'retirada',
            'itens': [{'produto': self.produto.pk, 'quantidade': 1}],
        }
        blocked = self.client.post('/api/pedidos/', payload, format='json')
        self.assertEqual(blocked.status_code, 400)

        closed = Pedido.objects.filter(cliente=self.cliente).first()
        closed.status = Pedido.STATUS_CANCELADO
        closed.save(update_fields=['status'])
        accepted = self.client.post('/api/pedidos/', payload, format='json')
        self.assertEqual(accepted.status_code, 201)

    def test_public_menu_and_admin_top_products(self):
        menu = self.client.get('/api/cardapio/')
        self.assertEqual(menu.status_code, 200)
        self.assertEqual(menu.data[0]['produtos'][0]['nome'], 'Hambúrguer')
        self.assertEqual(self.client.get('/api/produtos/').status_code, 200)

        pedido = self.criar_pedido()
        pedido.status = Pedido.STATUS_ENTREGUE
        pedido.save(update_fields=['status'])
        ItemPedido.objects.create(
            pedido=pedido,
            produto=self.produto,
            quantidade=4,
            preco_unitario=self.produto.preco,
        )
        self.client.force_authenticate(self.admin)
        popular = self.client.get('/api/produtos/mais-pedidos/')
        self.assertEqual(popular.status_code, 200)
        self.assertEqual(popular.data[0]['quantidade_vendida'], 4)

    def test_catalog_filters_and_admin_write_permissions(self):
        vegetarian = Produto.objects.create(
            categoria=self.categoria,
            nome='Hambúrguer vegetariano',
            preco=Decimal('11.00'),
        )
        Produto.objects.create(
            categoria=self.categoria,
            nome='Hambúrguer indisponível',
            preco=Decimal('10.00'),
            disponivel=False,
        )
        self.assertEqual(self.client.get('/api/produtos/').status_code, 200)
        filtered = self.client.get(
            f'/api/produtos/?categoria={self.categoria.pk}&disponivel=true'
            '&preco_max=13&search=Hamb&ordering=-preco'
        )
        self.assertEqual([item['id'] for item in filtered.data['results']], [
            self.produto.pk,
            vegetarian.pk,
        ])
        self.assertEqual(
            self.client.post('/api/produtos/', {
                'categoria': self.categoria.pk,
                'nome': 'Suco',
                'preco': '5.00',
            }, format='json').status_code,
            401,
        )

        self.client.force_authenticate(self.cliente)
        self.assertEqual(
            self.client.patch(f'/api/produtos/{self.produto.pk}/', {
                'disponivel': False,
            }, format='json').status_code,
            403,
        )

        self.client.force_authenticate(self.admin)
        created = self.client.post('/api/produtos/', {
            'categoria': self.categoria.pk,
            'nome': 'Suco',
            'preco': '5.00',
        }, format='json')
        self.assertEqual(created.status_code, 201)
        toggled = self.client.patch(f'/api/produtos/{created.data["id"]}/', {
            'disponivel': False,
        }, format='json')
        self.assertEqual(toggled.status_code, 200)
        self.assertFalse(toggled.data['disponivel'])

    def test_customer_cancel_and_admin_advance_rules(self):
        pedido = self.criar_pedido()
        self.client.force_authenticate(self.admin)
        response = self.client.post(f'/api/pedidos/{pedido.pk}/avancar/')
        self.assertEqual(response.data['status'], Pedido.STATUS_EM_PREPARO)

        self.client.force_authenticate(self.cliente)
        response = self.client.post(f'/api/pedidos/{pedido.pk}/cancelar/')
        self.assertEqual(response.status_code, 400)

        self.client.force_authenticate(self.admin)
        response = self.client.post(f'/api/pedidos/{pedido.pk}/cancelar/')
        self.assertEqual(response.data['status'], Pedido.STATUS_CANCELADO)

    def test_status_actions_enforce_roles_and_terminal_states(self):
        pedido = self.criar_pedido()
        self.client.force_authenticate(self.cliente)
        self.assertEqual(
            self.client.post(f'/api/pedidos/{pedido.pk}/avancar/').status_code,
            403,
        )
        self.assertEqual(
            self.client.post(f'/api/pedidos/{pedido.pk}/cancelar/').status_code,
            200,
        )

        pedido = self.criar_pedido()
        self.client.force_authenticate(self.admin)
        expected = [
            Pedido.STATUS_EM_PREPARO,
            Pedido.STATUS_PRONTO,
            Pedido.STATUS_ENTREGUE,
        ]
        for expected_status in expected:
            response = self.client.post(f'/api/pedidos/{pedido.pk}/avancar/')
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.data['status'], expected_status)
        self.assertEqual(
            self.client.post(f'/api/pedidos/{pedido.pk}/avancar/').status_code,
            400,
        )
        self.assertEqual(
            self.client.post(f'/api/pedidos/{pedido.pk}/cancelar/').status_code,
            400,
        )

    def test_only_owner_can_review_delivered_order_once(self):
        pedido = self.criar_pedido()
        self.client.force_authenticate(self.cliente)
        payload = {'nota': 5, 'comentario': 'Muito bom'}
        self.assertEqual(
            self.client.post(f'/api/pedidos/{pedido.pk}/avaliar/', payload, format='json').status_code,
            400,
        )

        pedido.status = Pedido.STATUS_ENTREGUE
        pedido.save(update_fields=['status'])
        invalid_rating = self.client.post(
            f'/api/pedidos/{pedido.pk}/avaliar/',
            {'nota': 6, 'comentario': ''},
            format='json',
        )
        self.assertEqual(invalid_rating.status_code, 400)
        accepted = self.client.post(
            f'/api/pedidos/{pedido.pk}/avaliar/', payload, format='json'
        )
        self.assertEqual(accepted.status_code, 200)
        self.assertEqual(accepted.data['nota'], 5)
        self.assertEqual(
            self.client.post(f'/api/pedidos/{pedido.pk}/avaliar/', payload, format='json').status_code,
            400,
        )

        self.client.force_authenticate(self.outro_cliente)
        self.assertEqual(
            self.client.post(f'/api/pedidos/{pedido.pk}/avaliar/', payload, format='json').status_code,
            404,
        )

    def test_deleting_referenced_products_and_categories_is_rejected(self):
        pedido = self.criar_pedido()
        ItemPedido.objects.create(
            pedido=pedido,
            produto=self.produto,
            quantidade=1,
            preco_unitario=self.produto.preco,
        )
        self.client.force_authenticate(self.admin)
        self.assertEqual(
            self.client.delete(f'/api/produtos/{self.produto.pk}/').status_code,
            400,
        )
        self.assertEqual(
            self.client.delete(f'/api/categorias/{self.categoria.pk}/').status_code,
            400,
        )

    def test_order_filters_and_catalog_write_permissions(self):
        pedido = self.criar_pedido()
        self.client.force_authenticate(self.cliente)
        self.assertEqual(
            self.client.post('/api/categorias/', {'nome': 'Bebidas', 'ordem': 2}, format='json').status_code,
            403,
        )

        self.client.force_authenticate(self.admin)
        filtered = self.client.get(
            f'/api/pedidos/?status=recebido&data={timezone.localdate():%Y-%m-%d}&search=Cliente'
        )
        self.assertEqual(filtered.data['count'], 1)
        self.assertEqual(filtered.data['results'][0]['id'], pedido.pk)

    def test_daily_sales_counts_delivered_items_only(self):
        pedido = self.criar_pedido()
        pedido.status = Pedido.STATUS_ENTREGUE
        pedido.save(update_fields=['status'])
        ItemPedido.objects.create(
            pedido=pedido,
            produto=self.produto,
            quantidade=3,
            preco_unitario=Decimal('12.50'),
        )
        self.client.force_authenticate(self.admin)
        response = self.client.get(
            f'/api/pedidos/total-vendido/?data={timezone.localdate():%Y-%m-%d}'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['total_vendido'], Decimal('37.50'))
