from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import AlterarSenhaView, CadastroView, MeuPerfilView

urlpatterns = [
    path('cadastro/', CadastroView.as_view(), name='cadastro'),
    path('login/', TokenObtainPairView.as_view(), name='login'),
    path('renovar/', TokenRefreshView.as_view(), name='renovar-token'),
    path('eu/', MeuPerfilView.as_view(), name='meu-perfil'),
    path('alterar-senha/', AlterarSenhaView.as_view(), name='alterar-senha'),
]
