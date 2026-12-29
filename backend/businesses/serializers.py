from rest_framework import serializers

from .models import Business, BusinessCategory


class BusinessRegistrationSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(
        queryset=BusinessCategory.objects.filter(is_active=True),
        required=True,
        allow_null=False,
    )

    class Meta:
        model = Business
        fields = (
            'id',
            'owner',
            'category',
            'name',
            'description',
            'address',
            'city',
            'status',
            'supports_home_service',
            'requires_deposit',
            'is_active',
            'created_at',
        )
        read_only_fields = (
            'id',
            'owner',
            'status',
            'is_active',
            'created_at',
        )


class BusinessCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessCategory
        fields = ('id', 'name')
        read_only_fields = ('id', 'name')


class PublicBusinessSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True, default='')

    class Meta:
        model = Business
        fields = (
            'id',
            'name',
            'category',
            'category_name',
            'city',
            'description',
            'supports_home_service',
            'requires_deposit',
        )
        read_only_fields = fields


class OwnerBusinessDetailSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True, default='')

    class Meta:
        model = Business
        fields = (
            'id',
            'name',
            'category',
            'category_name',
            'description',
            'address',
            'city',
            'status',
            'supports_home_service',
            'requires_deposit',
            'is_active',
            'created_at',
        )
        read_only_fields = fields


class AdminBusinessSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True, default='')
    owner_name = serializers.CharField(source='owner.full_name', read_only=True, default='')
    owner_email = serializers.EmailField(source='owner.email', read_only=True, default='')

    class Meta:
        model = Business
        fields = (
            'id',
            'owner',
            'owner_name',
            'owner_email',
            'category',
            'category_name',
            'name',
            'description',
            'address',
            'city',
            'status',
            'rejection_reason',
            'supports_home_service',
            'requires_deposit',
            'is_active',
            'created_at',
        )
        read_only_fields = fields


class AdminCategorySerializer(serializers.ModelSerializer):
    approved_by_email = serializers.EmailField(
        source='approved_by.email',
        read_only=True,
        default=None,
    )

    class Meta:
        model = BusinessCategory
        fields = (
            'id',
            'name',
            'is_active',
            'is_launch',
            'approved_by',
            'approved_by_email',
            'approved_at',
        )
        read_only_fields = fields
