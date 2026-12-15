from django.db import transaction
from rest_framework import serializers

from .models import Categoria, ItemPedido, Pedido, Produto


class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = ['id', 'nome', 'ordem']


class ProdutoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Produto
        fields = ['id', 'categoria', 'nome', 'descricao', 'preco', 'imagem', 'disponivel']

    def validate_preco(self, value):
        if value <= 0:
            raise serializers.ValidationError('O preço deve ser maior que zero.')
        return value


class ProdutoMaisPedidosSerializer(serializers.ModelSerializer):
    quantidade_vendida = serializers.IntegerField(read_only=True)

    class Meta:
        model = Produto
        fields = ['id', 'nome', 'preco', 'quantidade_vendida']


class CategoriaCardapioSerializer(serializers.ModelSerializer):
    produtos = ProdutoSerializer(many=True, read_only=True)

    class Meta:
        model = Categoria
        fields = ['id', 'nome', 'ordem', 'produtos']


class ItemPedidoSerializer(serializers.ModelSerializer):
    produto_nome = serializers.CharField(source='produto.nome', read_only=True)

    class Meta:
        model = ItemPedido
        fields = ['id', 'produto', 'produto_nome', 'quantidade', 'preco_unitario']
        read_only_fields = ['id', 'produto_nome', 'preco_unitario']

    def validate_produto(self, produto):
        if not produto.disponivel:
            raise serializers.ValidationError('Este produto está indisponível.')
        return produto


class PedidoSerializer(serializers.ModelSerializer):
    cliente = serializers.PrimaryKeyRelatedField(read_only=True)
    cliente_nome = serializers.SerializerMethodField()
    status = serializers.CharField(read_only=True)
    itens = ItemPedidoSerializer(many=True, source='itens_pedido')
    total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = Pedido
        fields = [
            'id', 'cliente', 'cliente_nome', 'status', 'tipo', 'mesa',
            'observacoes', 'criado_em', 'itens', 'total', 'nota', 'comentario',
        ]
        read_only_fields = ['id', 'cliente', 'cliente_nome', 'status', 'criado_em', 'total', 'nota', 'comentario']

    def get_cliente_nome(self, pedido) -> str:
        return pedido.cliente.first_name or pedido.cliente.username

    def validate(self, attrs):
        itens = attrs.get('itens_pedido', [])
        if not itens:
            raise serializers.ValidationError({'itens': 'O pedido precisa ter pelo menos um item.'})

        tipo = attrs.get('tipo')
        mesa = attrs.get('mesa')
        if tipo == 'mesa' and (mesa is None or not 1 <= mesa <= 30):
            raise serializers.ValidationError({'mesa': 'Informe uma mesa entre 1 e 30.'})
        if tipo == 'retirada':
            attrs['mesa'] = None

        usuario = self.context['request'].user
        if usuario.is_staff:
            raise serializers.ValidationError({'detail': 'Administradores não podem criar pedidos pelo cardápio.'})
        pedidos_abertos = Pedido.objects.filter(cliente=usuario).exclude(
            status__in=[Pedido.STATUS_ENTREGUE, Pedido.STATUS_CANCELADO]
        ).count()
        if pedidos_abertos >= 2:
            raise serializers.ValidationError({'detail': 'Você já possui dois pedidos em aberto.'})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        itens = validated_data.pop('itens_pedido')
        validated_data.pop('cliente', None)
        pedido = Pedido.objects.create(
            cliente=self.context['request'].user, **validated_data
        )
        ItemPedido.objects.bulk_create([
            ItemPedido(
                pedido=pedido,
                produto=item['produto'],
                quantidade=item['quantidade'],
                preco_unitario=item['produto'].preco,
            )
            for item in itens
        ])
        return pedido


class PedidoAvaliacaoSerializer(serializers.Serializer):
    nota = serializers.IntegerField(min_value=1, max_value=5)
    comentario = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        pedido = self.context['pedido']
        if pedido.status != Pedido.STATUS_ENTREGUE:
            raise serializers.ValidationError('Só é possível avaliar pedidos entregues.')
        if pedido.nota is not None:
            raise serializers.ValidationError('Este pedido já foi avaliado.')
        return attrs
