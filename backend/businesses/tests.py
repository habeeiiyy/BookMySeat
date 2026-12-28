from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from .models import Business, BusinessCategory

User = get_user_model()


class BusinessCategoryModelTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='cat_admin',
            email='cat_admin@example.com',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )

    def test_category_defaults_and_str(self):
        category = BusinessCategory.objects.create(name='Salon')

        self.assertEqual(str(category), 'Salon')
        self.assertTrue(category.is_active)
        self.assertFalse(category.is_launch)
        self.assertIsNone(category.approved_by)
        self.assertIsNone(category.approved_at)

    def test_category_approval_fields(self):
        now = timezone.now()
        category = BusinessCategory.objects.create(
            name='Barbershop',
            is_launch=True,
            approved_by=self.admin,
            approved_at=now,
        )

        self.assertTrue(category.is_launch)
        self.assertEqual(category.approved_by, self.admin)
        self.assertEqual(category.approved_at, now)
        self.assertIn(category, self.admin.approved_categories.all())


class BusinessModelTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username='biz_owner',
            email='biz_owner@example.com',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.category = BusinessCategory.objects.create(name='Spa & Wellness')

    def test_business_defaults_and_str(self):
        business = Business.objects.create(
            owner=self.owner,
            category=self.category,
            name='Studio One',
            description='Wellness and massage studio.',
            address='12 Main Street',
            city='Kochi',
        )

        self.assertEqual(business.status, Business.Status.DRAFT)
        self.assertIsNone(business.rejection_reason)
        self.assertFalse(business.supports_home_service)
        self.assertFalse(business.requires_deposit)
        self.assertTrue(business.is_active)
        self.assertIsNotNone(business.created_at)
        self.assertEqual(str(business), 'Studio One (Kochi)')

    def test_owner_can_own_multiple_businesses(self):
        Business.objects.create(
            owner=self.owner,
            category=self.category,
            name='Studio One',
            description='First studio.',
            address='12 Main Street',
            city='Kochi',
        )
        Business.objects.create(
            owner=self.owner,
            category=self.category,
            name='Studio Two',
            description='Second studio.',
            address='45 Park Road',
            city='Thrissur',
        )

        self.assertEqual(self.owner.businesses.count(), 2)
        self.assertEqual(self.category.businesses.count(), 2)

    def test_business_status_choices(self):
        expected_statuses = {'draft', 'pending', 'approved', 'rejected'}
        actual_statuses = {choice[0] for choice in Business.Status.choices}
        self.assertEqual(actual_statuses, expected_statuses)

        business = Business.objects.create(
            owner=self.owner,
            category=self.category,
            name='Studio Rejected',
            description='Studio pending review.',
            address='99 Lake View',
            city='Calicut',
            status=Business.Status.REJECTED,
            rejection_reason='Incomplete address details.',
        )
        self.assertEqual(business.status, Business.Status.REJECTED)
        self.assertEqual(business.rejection_reason, 'Incomplete address details.')

    def test_nullable_category_and_description_match_diagram(self):
        business = Business.objects.create(
            owner=self.owner,
            category=None,
            name='Pending Category Studio',
            description=None,
            address='77 Hill View',
            city='Palakkad',
        )
        self.assertIsNone(business.category)
        self.assertIsNone(business.description)


from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class BusinessRegistrationAPITests(APITestCase):
    def setUp(self):
        self.register_url = reverse('business-register')
        self.customer = User.objects.create_user(
            username='reg_customer',
            email='reg_customer@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.other_customer = User.objects.create_user(
            username='other_customer',
            email='other_customer@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.owner = User.objects.create_user(
            username='reg_owner',
            email='reg_owner@example.com',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.admin = User.objects.create_user(
            username='reg_admin',
            email='reg_admin@example.com',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )
        self.active_category = BusinessCategory.objects.create(name='Salon', is_active=True)
        self.inactive_category = BusinessCategory.objects.create(name='Archived', is_active=False)
        self.valid_payload = {
            'category': self.active_category.id,
            'name': 'Aura Studio',
            'description': 'Hair and grooming studio.',
            'address': '101 MG Road',
            'city': 'Kochi',
            'supports_home_service': False,
            'requires_deposit': True,
        }

    def _authenticate(self, user):
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_successful_business_registration(self):
        self._authenticate(self.customer)
        response = self.client.post(self.register_url, self.valid_payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['owner'], self.customer.id)
        self.assertEqual(response.data['category'], self.active_category.id)
        self.assertEqual(response.data['name'], 'Aura Studio')
        self.assertEqual(response.data['status'], Business.Status.DRAFT)
        self.assertTrue(response.data['is_active'])

        business = Business.objects.get(id=response.data['id'])
        self.assertEqual(business.owner, self.customer)
        self.assertEqual(business.status, Business.Status.DRAFT)

    def test_unauthenticated_registration_returns_401(self):
        response = self.client.post(self.register_url, self.valid_payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_business_owner_role_cannot_register_business(self):
        self._authenticate(self.owner)
        response = self.client.post(self.register_url, self.valid_payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_role_cannot_register_business(self):
        self._authenticate(self.admin)
        response = self.client.post(self.register_url, self.valid_payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_frontend_cannot_override_owner_or_status(self):
        self._authenticate(self.customer)
        payload = {
            **self.valid_payload,
            'owner': self.other_customer.id,
            'owner_id': self.other_customer.id,
            'status': Business.Status.APPROVED,
            'is_active': False,
        }
        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['owner'], self.customer.id)
        self.assertEqual(response.data['status'], Business.Status.DRAFT)
        self.assertTrue(response.data['is_active'])

    def test_inactive_category_is_rejected(self):
        self._authenticate(self.customer)
        payload = {**self.valid_payload, 'category': self.inactive_category.id}
        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('category', response.data)

    def test_invalid_category_is_rejected(self):
        self._authenticate(self.customer)
        payload = {**self.valid_payload, 'category': 99999}
        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('category', response.data)


class BusinessCategoryListAPITests(APITestCase):
    def setUp(self):
        self.categories_url = reverse('business-category-list')

    def test_no_categories_created_automatically(self):
        self.assertEqual(BusinessCategory.objects.count(), 0)

    def test_empty_category_list_returns_empty_response(self):
        response = self.client.get(self.categories_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_unauthenticated_access_returns_only_active_categories(self):
        salon = BusinessCategory.objects.create(name='Salon', is_active=True)
        barber = BusinessCategory.objects.create(name='Barbershop', is_active=True)
        BusinessCategory.objects.create(name='Inactive Category', is_active=False)

        response = self.client.get(self.categories_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data,
            [
                {'id': barber.id, 'name': 'Barbershop'},
                {'id': salon.id, 'name': 'Salon'},
            ],
        )
        for item in response.data:
            self.assertEqual(set(item.keys()), {'id', 'name'})


class BusinessSubmitAPITests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username='submit_customer',
            email='submit_customer@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.other_customer = User.objects.create_user(
            username='submit_other',
            email='submit_other@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.owner_role_user = User.objects.create_user(
            username='submit_owner_role',
            email='submit_owner_role@example.com',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.admin = User.objects.create_user(
            username='submit_admin',
            email='submit_admin@example.com',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )
        self.category = BusinessCategory.objects.create(name='Salon', is_active=True)

    def _create_business(self, owner, biz_status=Business.Status.DRAFT):
        return Business.objects.create(
            owner=owner,
            category=self.category,
            name='Submit Studio',
            description='Studio description',
            address='123 Main St',
            city='Kochi',
            status=biz_status,
        )

    def _authenticate(self, user):
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def _submit_url(self, business_id):
        return reverse('business-submit', kwargs={'pk': business_id})

    def test_successful_draft_submission(self):
        business = self._create_business(self.customer, Business.Status.DRAFT)
        self._authenticate(self.customer)

        response = self.client.post(self._submit_url(business.id), {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], Business.Status.PENDING)
        business.refresh_from_db()
        self.assertEqual(business.status, Business.Status.PENDING)

    def test_unauthenticated_submit_returns_401(self):
        business = self._create_business(self.customer, Business.Status.DRAFT)
        response = self.client.post(self._submit_url(business.id), {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_business_owner_role_cannot_submit(self):
        business = self._create_business(self.owner_role_user, Business.Status.DRAFT)
        self._authenticate(self.owner_role_user)

        response = self.client.post(self._submit_url(business.id), {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_role_cannot_submit(self):
        business = self._create_business(self.customer, Business.Status.DRAFT)
        self._authenticate(self.admin)

        response = self.client.post(self._submit_url(business.id), {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_cannot_submit_another_users_business(self):
        business = self._create_business(self.customer, Business.Status.DRAFT)
        self._authenticate(self.other_customer)

        response = self.client.post(self._submit_url(business.id), {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        business.refresh_from_db()
        self.assertEqual(business.status, Business.Status.DRAFT)

    def test_cannot_submit_pending_business(self):
        business = self._create_business(self.customer, Business.Status.PENDING)
        self._authenticate(self.customer)

        response = self.client.post(self._submit_url(business.id), {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_submit_approved_business(self):
        business = self._create_business(self.customer, Business.Status.APPROVED)
        self._authenticate(self.customer)

        response = self.client.post(self._submit_url(business.id), {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_submit_rejected_business(self):
        business = self._create_business(self.customer, Business.Status.REJECTED)
        self._authenticate(self.customer)

        response = self.client.post(self._submit_url(business.id), {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_protected_fields_cannot_be_changed_via_request(self):
        business = self._create_business(self.customer, Business.Status.DRAFT)
        self._authenticate(self.customer)

        payload = {
            'owner': self.other_customer.id,
            'status': Business.Status.APPROVED,
            'is_active': False,
            'name': 'Modified Name',
        }
        response = self.client.post(self._submit_url(business.id), payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        business.refresh_from_db()
        self.assertEqual(business.owner, self.customer)
        self.assertEqual(business.status, Business.Status.PENDING)
        self.assertTrue(business.is_active)
        self.assertEqual(business.name, 'Submit Studio')
