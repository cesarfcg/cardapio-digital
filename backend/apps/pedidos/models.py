from django.db import models
from django.core.validators import MaxValueValidator, MinValueValidator

# Create your models here.
class Categoria(models.Model):
    nome = models.CharField(max_length=50, unique=True)
    ordem = models.IntegerField()
    class Meta:
        ordering = ['ordem']

class Produto(models.Model):
    categoria = models.ForeignKey(Categoria, on_delete=models.CASCADE)
    nome = models.CharField(max_length=100)
    descricao = models.TextField( blank=True)
    preco = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0.01)])
    imagem = models.ImageField(upload_to='produtos/', blank=True, null=True)
    disponivel = models.BooleanField(default=True)

class Pedido(models.Model):
    cliente = models.ForeignKey('usuarios.Usuario', on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=[('RECEBIDO', 'Recebido'), ('EM_PREPARO', 'Em preparo'), ('PRONTO', 'Pronto'), ('ENTREGUE', 'Entregue'), ('CANCELADO', 'Cancelado')], default='RECEBIDO')
    tipo = models.CharField(max_length=20, choices=[('MESA', 'Mesa'), ('RETIRADA', 'Retirada')], default='MESA')
    mesa = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(30)])
    observacoes = models.TextField(blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    itens = models.ManyToManyField(Produto, through='ItemPedido')
    @property
    def total(self):
        return sum(
            item.quantidade * item.preco_unitario
            for item in self.itens_pedido.all()
            )
    nota = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])
    comentario = models.TextField(blank=True)
    
class ItemPedido(models.Model):
    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name='itens_pedido')
    produto = models.ForeignKey(Produto, on_delete=models.CASCADE, related_name='produtos_pedido')
    quantidade = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(20)])
    preco_unitario = models.DecimalField(max_digits=10, decimal_places=2)


