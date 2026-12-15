from django.test import TestCase
from rest_framework.test import APIClient


class AutenticacaoTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_registration_login_profile_and_password_change(self):
        registration = self.client.post('/api/auth/cadastro/', {
            'nome': 'Ana',
            'email': 'ana@example.com',
            'senha': 'SenhaForte123!',
        }, format='json')
        self.assertEqual(registration.status_code, 201)
        self.assertEqual(registration.data['email'], 'ana@example.com')

        login = self.client.post('/api/auth/login/', {
            'username': 'ana@example.com',
            'password': 'SenhaForte123!',
        }, format='json')
        self.assertEqual(login.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        profile = self.client.get('/api/auth/eu/')
        self.assertEqual(profile.data['nome'], 'Ana')
        changed = self.client.patch('/api/auth/eu/', {'nome': 'Ana Maria'}, format='json')
        self.assertEqual(changed.data['nome'], 'Ana Maria')

        password = self.client.post('/api/auth/alterar-senha/', {
            'senha_atual': 'SenhaForte123!',
            'nova_senha': 'OutraSenhaForte123!',
        }, format='json')
        self.assertEqual(password.status_code, 204)

        new_login = self.client.post('/api/auth/login/', {
            'username': 'ana@example.com',
            'password': 'OutraSenhaForte123!',
        }, format='json')
        self.assertEqual(new_login.status_code, 200)

    def test_registration_rejects_repeated_email(self):
        payload = {'nome': 'Ana', 'email': 'ana@example.com', 'senha': 'SenhaForte123!'}
        self.client.post('/api/auth/cadastro/', payload, format='json')
        response = self.client.post('/api/auth/cadastro/', payload, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('email', response.data)
