from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from .models import Business, BusinessCategory

User = get_user_model()


class BusinessCategoryModelTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            full_name='Category Admin',
            email='cat_admin@example.com',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )

    def test_category_defaults_and_str(self):
        category = BusinessCategory.objects.create(name='Test Custom Category')

        self.assertEqual(str(category), 'Test Custom Category')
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
            full_name='Business Owner',
            email='biz_owner@example.com',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.category, _ = BusinessCategory.objects.get_or_create(
            name='Spa & Wellness',
            defaults={'is_active': True},
        )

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
            full_name='Reg Customer',
            email='reg_customer@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.other_customer = User.objects.create_user(
            full_name='Other Customer',
            email='other_customer@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.owner = User.objects.create_user(
            full_name='Reg Owner',
            email='reg_owner@example.com',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.admin = User.objects.create_user(
            full_name='Reg Admin',
            email='reg_admin@example.com',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )
        self.active_category, _ = BusinessCategory.objects.get_or_create(
            name='Salon',
            defaults={'is_active': True},
        )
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

    def test_customer_can_request_new_category_during_registration(self):
        self._authenticate(self.customer)
        payload = {
            'requested_category_name': 'Pet Grooming',
            'name': 'Paws & Claws',
            'description': 'Pet grooming studio.',
            'address': '45 Park Lane',
            'city': 'Kochi',
            'supports_home_service': False,
            'requires_deposit': False,
        }
        response = self.client.post(self.register_url, payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['category_name'], 'Pet Grooming')
        self.assertFalse(response.data['category_is_active'])
        created_cat = BusinessCategory.objects.get(name='Pet Grooming')
        self.assertFalse(created_cat.is_active)
        self.assertIsNone(created_cat.approved_by)


class BusinessCategoryListAPITests(APITestCase):
    def setUp(self):
        self.categories_url = reverse('business-category-list')

    def test_six_launch_categories_seeded(self):
        self.assertEqual(BusinessCategory.objects.filter(is_launch=True, is_active=True).count(), 6)

    def test_empty_category_list_returns_empty_response(self):
        BusinessCategory.objects.all().delete()
        response = self.client.get(self.categories_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_unauthenticated_access_returns_only_active_categories(self):
        BusinessCategory.objects.all().delete()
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
            full_name='Submit Customer',
            email='submit_customer@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.other_customer = User.objects.create_user(
            full_name='Submit Other',
            email='submit_other@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.owner_role_user = User.objects.create_user(
            full_name='Submit Owner Role',
            email='submit_owner_role@example.com',
            password='StrongPassword!2026',
            role=User.Role.BUSINESS_OWNER,
        )
        self.admin = User.objects.create_user(
            full_name='Submit Admin',
            email='submit_admin@example.com',
            password='StrongPassword!2026',
            role=User.Role.ADMIN,
        )
        self.category, _ = BusinessCategory.objects.get_or_create(
            name='Salon',
            defaults={'is_active': True},
        )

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


class PublicBusinessListAPITests(APITestCase):
    def setUp(self):
        self.list_url = reverse('business-list')
        self.owner = User.objects.create_user(
            full_name='Pub Owner',
            email='pub_owner@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.salon_cat, _ = BusinessCategory.objects.get_or_create(
            name='Salon',
            defaults={'is_active': True},
        )
        self.spa_cat, _ = BusinessCategory.objects.get_or_create(
            name='Spa & Wellness',
            defaults={'is_active': True},
        )
        self.inactive_cat = BusinessCategory.objects.create(name='Hidden', is_active=False)

    def _create_business(
        self,
        name,
        category,
        city='Kochi',
        description='Quality service.',
        biz_status=Business.Status.APPROVED,
        is_active=True,
    ):
        return Business.objects.create(
            owner=self.owner,
            category=category,
            name=name,
            description=description,
            address='100 Main St',
            city=city,
            status=biz_status,
            is_active=is_active,
        )

    def test_excludes_unapproved_inactive_and_inactive_category_businesses(self):
        self._create_business('Draft Studio', self.salon_cat, biz_status=Business.Status.DRAFT)
        self._create_business('Pending Studio', self.salon_cat, biz_status=Business.Status.PENDING)
        self._create_business('Rejected Studio', self.salon_cat, biz_status=Business.Status.REJECTED)
        self._create_business('Inactive Approved', self.salon_cat, is_active=False)
        self._create_business('Hidden Cat Biz', self.inactive_cat)

        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 0)
        self.assertEqual(response.data['results'], [])

    def test_unauthenticated_returns_only_approved_active_businesses(self):
        b1 = self._create_business('First Salon', self.salon_cat, city='Kochi')
        b2 = self._create_business('Second Spa', self.spa_cat, city='Calicut')
        self._create_business('Draft Hidden', self.salon_cat, biz_status=Business.Status.DRAFT)

        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 2)
        self.assertEqual(response.data['page'], 1)
        self.assertEqual(response.data['total_pages'], 1)
        results = response.data['results']
        self.assertEqual(len(results), 2)
        self.assertEqual([item['id'] for item in results], [b2.id, b1.id])
        self.assertEqual(
            set(results[0].keys()),
            {
                'id',
                'name',
                'category',
                'category_name',
                'city',
                'description',
                'supports_home_service',
                'requires_deposit',
            },
        )
        self.assertEqual(results[0]['category_name'], 'Spa & Wellness')

    def test_search_category_city_and_combined_filters(self):
        kochi_salon = self._create_business(
            'Aura Hair',
            self.salon_cat,
            city='Kochi',
            description='Precision haircuts and coloring.',
        )
        self._create_business(
            'Calm Spa',
            self.spa_cat,
            city='Kochi',
            description='Relaxing massage therapy.',
        )
        self._create_business(
            'Aura Calicut',
            self.salon_cat,
            city='Calicut',
            description='Hair styling studio.',
        )

        # Search filter
        res_search = self.client.get(self.list_url, {'search': 'coloring'})
        self.assertEqual([b['id'] for b in res_search.data['results']], [kochi_salon.id])

        # Category filter by name
        res_cat = self.client.get(self.list_url, {'category': 'Salon'})
        self.assertEqual(len(res_cat.data['results']), 2)

        # Category filter by ID
        res_cat_id = self.client.get(self.list_url, {'category': str(self.spa_cat.id)})
        self.assertEqual(len(res_cat_id.data['results']), 1)

        # City filter
        res_city = self.client.get(self.list_url, {'city': 'kochi'})
        self.assertEqual(len(res_city.data['results']), 2)

        # Combined filters
        res_combo = self.client.get(
            self.list_url, {'search': 'Aura', 'category': 'Salon', 'city': 'Kochi'}
        )
        self.assertEqual([b['id'] for b in res_combo.data['results']], [kochi_salon.id])

        # No match
        res_empty = self.client.get(self.list_url, {'search': 'NonExistentStudio'})
        self.assertEqual(res_empty.status_code, status.HTTP_200_OK)
        self.assertEqual(res_empty.data['count'], 0)
        self.assertEqual(res_empty.data['results'], [])

    def test_public_business_list_pagination(self):
        for idx in range(1, 13):
            self._create_business(f'Approved Studio {idx}', self.salon_cat)

        page1 = self.client.get(self.list_url, {'page': 1})
        self.assertEqual(page1.status_code, status.HTTP_200_OK)
        self.assertEqual(page1.data['count'], 12)
        self.assertEqual(page1.data['page'], 1)
        self.assertEqual(page1.data['total_pages'], 2)
        self.assertEqual(len(page1.data['results']), 10)

        page2 = self.client.get(self.list_url, {'page': 2})
        self.assertEqual(page2.status_code, status.HTTP_200_OK)
        self.assertEqual(page2.data['page'], 2)
        self.assertEqual(len(page2.data['results']), 2)


class OwnerStatusAndDashboardAPITests(APITestCase):
    def setUp(self):
        self.status_url = reverse('business-my-status')
        self.dashboard_url = reverse('business-owner-dashboard')
        self.user = User.objects.create_user(
            full_name='Entry User',
            email='entry_user@example.com',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.category, _ = BusinessCategory.objects.get_or_create(
            name='Salon',
            defaults={'is_active': True},
        )

    def _authenticate(self):
        token = str(RefreshToken.for_user(self.user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def _create_business(self, biz_status, is_active=True):
        return Business.objects.create(
            owner=self.user,
            category=self.category,
            name='Entry Studio',
            description='Studio description.',
            address='12 Main Rd',
            city='Kochi',
            status=biz_status,
            is_active=is_active,
        )

    def test_unauthenticated_requests_rejected(self):
        self.assertEqual(self.client.get(self.status_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(self.dashboard_url).status_code, status.HTTP_401_UNAUTHORIZED)

    def test_state_none_and_dashboard_forbidden(self):
        self._authenticate()
        status_res = self.client.get(self.status_url)
        self.assertEqual(status_res.status_code, status.HTTP_200_OK)
        self.assertEqual(status_res.data, {'state': 'none', 'business': None})

        dash_res = self.client.get(self.dashboard_url)
        self.assertEqual(dash_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_state_pending_and_dashboard_forbidden(self):
        self._create_business(Business.Status.PENDING)
        self._authenticate()

        status_res = self.client.get(self.status_url)
        self.assertEqual(status_res.status_code, status.HTTP_200_OK)
        self.assertEqual(status_res.data['state'], 'pending')
        self.assertEqual(status_res.data['business']['name'], 'Entry Studio')

        dash_res = self.client.get(self.dashboard_url)
        self.assertEqual(dash_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_draft_and_rejected_cannot_access_owner_dashboard(self):
        self._create_business(Business.Status.DRAFT)
        self._create_business(Business.Status.REJECTED)
        self._authenticate()

        self.assertEqual(self.client.get(self.dashboard_url).status_code, status.HTTP_403_FORBIDDEN)

    def test_state_approved_allows_owner_dashboard(self):
        self._create_business(Business.Status.APPROVED)
        self._authenticate()

        status_res = self.client.get(self.status_url)
        self.assertEqual(status_res.status_code, status.HTTP_200_OK)
        self.assertEqual(status_res.data['state'], 'approved')

        dash_res = self.client.get(self.dashboard_url)
        self.assertEqual(dash_res.status_code, status.HTTP_200_OK)
        self.assertEqual(dash_res.data['name'], 'Entry Studio')
        self.assertEqual(dash_res.data['status'], Business.Status.APPROVED)


class AdminBusinessModerationAndCategoryTests(APITestCase):
    def setUp(self):
        self.biz_list_url = reverse('admin-business-list')
        self.cat_list_url = reverse('admin-category-list')
        self.admin = User.objects.create_superuser(
            email='mod_admin@example.com',
            full_name='Mod Admin',
            password='StrongPassword!2026',
        )
        self.customer = User.objects.create_user(
            email='mod_customer@example.com',
            full_name='Mod Customer',
            password='StrongPassword!2026',
            role=User.Role.CUSTOMER,
        )
        self.active_cat, _ = BusinessCategory.objects.get_or_create(
            name='Salon',
            defaults={'is_active': True},
        )
        self.pending_cat = BusinessCategory.objects.create(
            name='Head Spa & Hydrotherapy',
            is_active=False,
            approved_by=None,
        )
        self.pending_biz = Business.objects.create(
            owner=self.customer,
            category=self.active_cat,
            name='Saffron Studio',
            description='Hair & beauty.',
            address='120 Main St',
            city='Kochi',
            status=Business.Status.PENDING,
            is_active=True,
        )

    def _authenticate(self, user):
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_non_admin_cannot_access_admin_moderation_or_categories(self):
        self._authenticate(self.customer)
        self.assertEqual(self.client.get(self.biz_list_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.post(
                reverse('admin-business-approve', kwargs={'pk': self.pending_biz.id})
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.get(self.cat_list_url).status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_list_and_approve_pending_business(self):
        self._authenticate(self.admin)
        list_res = self.client.get(self.biz_list_url, {'status': 'pending'})
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data['count'], 1)
        self.assertEqual(list_res.data['results'][0]['name'], 'Saffron Studio')

        approve_res = self.client.post(
            reverse('admin-business-approve', kwargs={'pk': self.pending_biz.id})
        )
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)
        self.assertEqual(approve_res.data['status'], Business.Status.APPROVED)
        self.pending_biz.refresh_from_db()
        self.assertEqual(self.pending_biz.status, Business.Status.APPROVED)

    def test_admin_reject_requires_reason_and_updates_status(self):
        self._authenticate(self.admin)
        reject_url = reverse('admin-business-reject', kwargs={'pk': self.pending_biz.id})

        bad_res = self.client.post(reject_url, {'rejection_reason': '   '}, format='json')
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        ok_res = self.client.post(
            reject_url,
            {'rejection_reason': 'Incomplete address details.'},
            format='json',
        )
        self.assertEqual(ok_res.status_code, status.HTTP_200_OK)
        self.assertEqual(ok_res.data['status'], Business.Status.REJECTED)
        self.assertEqual(ok_res.data['rejection_reason'], 'Incomplete address details.')

    def test_admin_can_approve_and_reject_custom_category_requests(self):
        self._authenticate(self.admin)
        list_res = self.client.get(self.cat_list_url, {'status': 'pending'})
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data['count'], 1)
        self.assertEqual(list_res.data['results'][0]['name'], 'Head Spa & Hydrotherapy')

        approve_res = self.client.post(
            reverse('admin-category-approve', kwargs={'pk': self.pending_cat.id})
        )
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)
        self.pending_cat.refresh_from_db()
        self.assertTrue(self.pending_cat.is_active)
        self.assertEqual(self.pending_cat.approved_by, self.admin)
        self.assertIsNotNone(self.pending_cat.approved_at)

        another_cat = BusinessCategory.objects.create(name='Pet Grooming Spa', is_active=False)
        reject_res = self.client.post(
            reverse('admin-category-reject', kwargs={'pk': another_cat.id})
        )
        self.assertEqual(reject_res.status_code, status.HTTP_200_OK)
        self.assertFalse(BusinessCategory.objects.filter(pk=another_cat.id).exists())

    def test_approving_business_also_activates_pending_custom_category(self):
        biz_with_pending_cat = Business.objects.create(
            owner=self.customer,
            category=self.pending_cat,
            name='Hydro Studio',
            description='Hydrotherapy.',
            address='22 River Rd',
            city='Kochi',
            status=Business.Status.PENDING,
            is_active=True,
        )
        self._authenticate(self.admin)
        approve_res = self.client.post(
            reverse('admin-business-approve', kwargs={'pk': biz_with_pending_cat.id})
        )
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)
        self.pending_cat.refresh_from_db()
        self.assertTrue(self.pending_cat.is_active)
        self.assertEqual(self.pending_cat.approved_by, self.admin)
