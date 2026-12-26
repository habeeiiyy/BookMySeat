from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class RegisterAPITests(APITestCase):
    def setUp(self):
        self.register_url = reverse('auth-register')
        self.valid_payload = {
            'username': 'testcustomer',
            'email': 'customer@example.com',
            'first_name': 'Amina',
            'last_name': 'Rahman',
            'password': 'StrongPassword!2026',
            'confirm_password': 'StrongPassword!2026',
        }

    def test_successful_registration(self):
        response = self.client.post(self.register_url, self.valid_payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['username'], 'testcustomer')
        self.assertEqual(response.data['email'], 'customer@example.com')
        self.assertEqual(response.data['first_name'], 'Amina')
        self.assertEqual(response.data['last_name'], 'Rahman')
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        self.assertNotIn('password', response.data)
        self.assertNotIn('confirm_password', response.data)

        user = User.objects.get(username='testcustomer')
        self.assertEqual(user.role, User.Role.CUSTOMER)
        self.assertTrue(user.check_password('StrongPassword!2026'))
        self.assertNotEqual(user.password, 'StrongPassword!2026')

    def test_registration_ignores_role_in_request(self):
        payload = {**self.valid_payload, 'role': 'admin'}
        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['role'], User.Role.CUSTOMER)
        user = User.objects.get(username='testcustomer')
        self.assertEqual(user.role, User.Role.CUSTOMER)

    def test_duplicate_username_fails(self):
        self.client.post(self.register_url, self.valid_payload, format='json')
        payload = {**self.valid_payload, 'email': 'other@example.com'}

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)

    def test_duplicate_email_fails(self):
        self.client.post(self.register_url, self.valid_payload, format='json')
        payload = {**self.valid_payload, 'username': 'anotheruser'}

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)

    def test_invalid_email_fails(self):
        payload = {**self.valid_payload, 'email': 'not-an-email'}

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)

    def test_password_mismatch_fails(self):
        payload = {**self.valid_payload, 'confirm_password': 'DifferentPassword!2026'}

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_password', response.data)

    def test_weak_password_fails(self):
        payload = {
            **self.valid_payload,
            'password': '123',
            'confirm_password': '123',
        }

        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.data)

    def test_missing_required_fields_fails(self):
        response = self.client.post(self.register_url, {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        for field in ('username', 'email', 'first_name', 'last_name', 'password', 'confirm_password'):
            self.assertIn(field, response.data)
