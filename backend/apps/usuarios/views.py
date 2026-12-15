from django.contrib.auth import update_session_auth_hash
from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.generics import GenericAPIView

from .serializers import CadastroSerializer, UsuarioSerializer


class CadastroView(GenericAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CadastroSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MeuPerfilView(GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UsuarioSerializer

    def get(self, request):
        return Response(self.get_serializer(request.user).data)

    def patch(self, request):
        serializer = self.get_serializer(
            request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AlterarSenhaSerializer(serializers.Serializer):
    senha_atual = serializers.CharField(write_only=True)
    nova_senha = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = self.context['request'].user
        if not user.check_password(attrs['senha_atual']):
            raise serializers.ValidationError({'senha_atual': 'A senha atual está incorreta.'})
        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError

        try:
            validate_password(attrs['nova_senha'], user)
        except ValidationError as error:
            raise serializers.ValidationError({'nova_senha': error.messages}) from error
        return attrs


class AlterarSenhaView(GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AlterarSenhaSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['nova_senha'])
        request.user.save(update_fields=['password'])
        update_session_auth_hash(request, request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)
