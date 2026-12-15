from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import CardapioView, CategoriaViewSet, PedidoViewSet, ProdutoViewSet

router = DefaultRouter()
router.register('categorias', CategoriaViewSet, basename='categoria')
router.register('produtos', ProdutoViewSet, basename='produto')
router.register('pedidos', PedidoViewSet, basename='pedido')

urlpatterns = [
    path('cardapio/', CardapioView.as_view(), name='cardapio'),
    *router.urls,
]