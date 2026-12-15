from django.contrib.auth import get_user_model, password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers


Usuario = get_user_model()


class UsuarioSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(source='first_name')

    class Meta:
        model = Usuario
        fields = ['id', 'nome', 'email', 'is_staff']
        read_only_fields = ['id', 'email', 'is_staff']


class CadastroSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(source='first_name')
    senha = serializers.CharField(write_only=True, style={'input_type': 'password'})

    class Meta:
        model = Usuario
        fields = ['nome', 'email', 'senha']

    def validate_email(self, value):
        if len(value) > Usuario._meta.get_field('username').max_length:
            raise serializers.ValidationError(
                'O e-mail deve ter no máximo 150 caracteres para ser usado como usuário.'
            )
        if Usuario.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('Este e-mail já está cadastrado.')
        return value

    def validate(self, attrs):
        candidato = Usuario(
            username=attrs['email'],
            email=attrs['email'],
            first_name=attrs['first_name'],
        )
        try:
            password_validation.validate_password(attrs['senha'], user=candidato)
        except DjangoValidationError as error:
            raise serializers.ValidationError({'senha': error.messages}) from error
        return attrs

    def create(self, validated_data):
        senha = validated_data.pop('senha')
        email = validated_data['email']
        return Usuario.objects.create_user(
            username=email,
            password=senha,
            **validated_data,
        )
