from django.db.models import DecimalField, ExpressionWrapper, F, Sum
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from django.utils.dateparse import parse_date
from django_filters import rest_framework as filters
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.generics import GenericAPIView

from .models import Categoria, ItemPedido, Pedido, Produto
from .serializers import (
    CategoriaCardapioSerializer,
    CategoriaSerializer,
    PedidoAvaliacaoSerializer,
    PedidoSerializer,
    ProdutoMaisPedidosSerializer,
    ProdutoSerializer,
)


class SomenteAdminEscreve(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.method in permissions.SAFE_METHODS or (
            request.user.is_authenticated and request.user.is_staff
        )


class CategoriaViewSet(viewsets.ModelViewSet):
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer
    permission_classes = [SomenteAdminEscreve]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            raise ValidationError({'detail': 'Não é possível excluir uma categoria que possui produtos.'})


class ProdutoFilter(filters.FilterSet):
    preco_max = filters.NumberFilter(field_name='preco', lookup_expr='lte')

    class Meta:
        model = Produto
        fields = ['categoria', 'disponivel', 'preco_max']


class ProdutoViewSet(viewsets.ModelViewSet):
    queryset = Produto.objects.select_related('categoria').all()
    serializer_class = ProdutoSerializer
    permission_classes = [SomenteAdminEscreve]
    filter_backends = [filters.DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = ProdutoFilter
    search_fields = ['nome', 'descricao']
    ordering_fields = ['nome', 'preco']
    ordering = ['nome']

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            raise ValidationError({'detail': 'Não é possível excluir um produto que já foi pedido.'})

    @action(
        detail=False,
        methods=['get'],
        permission_classes=[permissions.IsAdminUser],
        url_path='mais-pedidos',
    )
    def mais_pedidos(self, request):
        produtos = Produto.objects.filter(
            itens_pedido__pedido__status=Pedido.STATUS_ENTREGUE
        ).annotate(
            quantidade_vendida=Sum('itens_pedido__quantidade')
        ).order_by('-quantidade_vendida', 'nome')[:5]
        return Response(ProdutoMaisPedidosSerializer(produtos, many=True).data)


class CardapioView(GenericAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CategoriaCardapioSerializer

    def get(self, request):
        categorias = Categoria.objects.prefetch_related('produtos').all()
        serializer = CategoriaCardapioSerializer(
            categorias, many=True, context={'request': request}
        )
        return Response(serializer.data)


class PedidoFilter(filters.FilterSet):
    data = filters.DateFilter(field_name='criado_em__date')

    class Meta:
        model = Pedido
        fields = ['status', 'tipo', 'data']


class PedidoViewSet(viewsets.ModelViewSet):
    serializer_class = PedidoSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = PedidoFilter
    search_fields = ['cliente__first_name', 'cliente__username', 'cliente__email']
    ordering_fields = ['criado_em']
    ordering = ['-criado_em']
    http_method_names = ['get', 'post', 'head', 'options']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Pedido.objects.none()
        pedidos = Pedido.objects.select_related('cliente').prefetch_related(
            'itens_pedido__produto'
        )
        if self.request.user.is_staff:
            return pedidos
        return pedidos.filter(cliente=self.request.user)

    @action(
        detail=False,
        methods=['get'],
        permission_classes=[permissions.IsAdminUser],
        url_path='total-vendido',
    )
    def total_vendido(self, request):
        raw_date = request.query_params.get('data')
        data = parse_date(raw_date) if raw_date else timezone.localdate()
        if raw_date and data is None:
            raise ValidationError({'data': 'Informe uma data válida no formato AAAA-MM-DD.'})
        total = ItemPedido.objects.filter(
            pedido__status=Pedido.STATUS_ENTREGUE,
            pedido__criado_em__date=data,
        ).aggregate(
            total=Sum(ExpressionWrapper(
                F('quantidade') * F('preco_unitario'),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            ))
        )['total']
        return Response({'data': data, 'total_vendido': total or 0})

    @action(detail=True, methods=['post'])
    def avancar(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Apenas administradores podem avançar pedidos.')
        pedido = self.get_object()
        proximo_status = {
            Pedido.STATUS_RECEBIDO: Pedido.STATUS_EM_PREPARO,
            Pedido.STATUS_EM_PREPARO: Pedido.STATUS_PRONTO,
            Pedido.STATUS_PRONTO: Pedido.STATUS_ENTREGUE,
        }.get(pedido.status)
        if proximo_status is None:
            raise ValidationError({'detail': 'Não é possível avançar este pedido.'})
        pedido.status = proximo_status
        pedido.save(update_fields=['status'])
        return Response(self.get_serializer(pedido).data)

    @action(detail=True, methods=['post'])
    def cancelar(self, request, pk=None):
        pedido = self.get_object()
        status_permitidos = [Pedido.STATUS_RECEBIDO]
        if request.user.is_staff:
            status_permitidos.append(Pedido.STATUS_EM_PREPARO)
        if pedido.status not in status_permitidos:
            raise ValidationError({'detail': 'Este pedido não pode mais ser cancelado.'})
        pedido.status = Pedido.STATUS_CANCELADO
        pedido.save(update_fields=['status'])
        return Response(self.get_serializer(pedido).data)

    @action(detail=True, methods=['post'])
    def avaliar(self, request, pk=None):
        if request.user.is_staff:
            raise PermissionDenied('A avaliação está disponível para clientes.')
        pedido = self.get_object()
        serializer = PedidoAvaliacaoSerializer(
            data=request.data, context={'pedido': pedido}
        )
        serializer.is_valid(raise_exception=True)
        pedido.nota = serializer.validated_data['nota']
        pedido.comentario = serializer.validated_data.get('comentario', '')
        pedido.save(update_fields=['nota', 'comentario'])
        return Response(self.get_serializer(pedido).data, status=status.HTTP_200_OK)
