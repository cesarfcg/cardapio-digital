from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Categoria(models.Model):
    nome = models.CharField(max_length=50, unique=True)
    ordem = models.IntegerField()

    class Meta:
        ordering = ['ordem']

    def __str__(self):
        return self.nome


class Produto(models.Model):
    categoria = models.ForeignKey(Categoria, on_delete=models.PROTECT, related_name='produtos')
    nome = models.CharField(max_length=100)
    descricao = models.TextField(blank=True)
    preco = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
    )
    imagem = models.ImageField(upload_to='produtos/', blank=True, null=True)
    disponivel = models.BooleanField(default=True)

    def __str__(self):
        return self.nome


class Pedido(models.Model):
    STATUS_RECEBIDO = 'recebido'
    STATUS_EM_PREPARO = 'em_preparo'
    STATUS_PRONTO = 'pronto'
    STATUS_ENTREGUE = 'entregue'
    STATUS_CANCELADO = 'cancelado'
    STATUS_CHOICES = [
        (STATUS_RECEBIDO, 'Recebido'),
        (STATUS_EM_PREPARO, 'Em preparo'),
        (STATUS_PRONTO, 'Pronto'),
        (STATUS_ENTREGUE, 'Entregue'),
        (STATUS_CANCELADO, 'Cancelado'),
    ]
    TIPO_CHOICES = [('retirada', 'Retirada'), ('mesa', 'Mesa')]

    cliente = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='pedidos')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_RECEBIDO)
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES)
    mesa = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(30)])
    observacoes = models.TextField(blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    itens = models.ManyToManyField(Produto, through='ItemPedido', related_name='pedidos')
    nota = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])
    comentario = models.TextField(blank=True)

    @property
    def total(self):
        return sum(
            (item.quantidade * item.preco_unitario for item in self.itens_pedido.all()),
            Decimal('0.00'),
        )

    def __str__(self):
        return f'Pedido #{self.pk} ({self.get_status_display()})'


class ItemPedido(models.Model):
    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name='itens_pedido')
    produto = models.ForeignKey(Produto, on_delete=models.PROTECT, related_name='itens_pedido')
    quantidade = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(20)])
    preco_unitario = models.DecimalField(max_digits=8, decimal_places=2)

    def __str__(self):
        return f'{self.quantidade} x {self.produto.nome}'
