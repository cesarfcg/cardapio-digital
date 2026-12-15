from django.contrib import admin
from .models import Categoria, ItemPedido, Pedido, Produto


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ['nome', 'ordem']
    ordering = ['ordem']


@admin.register(Produto)
class ProdutoAdmin(admin.ModelAdmin):
    list_display = ['nome', 'categoria', 'preco', 'disponivel']
    list_filter = ['categoria', 'disponivel']
    search_fields = ['nome']


class ItemPedidoInline(admin.TabularInline):
    model = ItemPedido
    extra = 0


@admin.register(Pedido)
class PedidoAdmin(admin.ModelAdmin):
    list_display = ['id', 'cliente', 'status', 'tipo', 'criado_em']
    list_filter = ['status', 'tipo', 'criado_em']
    inlines = [ItemPedidoInline]


admin.site.register(ItemPedido)
