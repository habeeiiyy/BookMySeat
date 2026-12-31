from rest_framework import serializers

from .models import Business, BusinessCategory


class BusinessRegistrationSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(
        queryset=BusinessCategory.objects.filter(is_active=True),
        required=False,
        allow_null=True,
    )
    requested_category_name = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        max_length=100,
    )
    category_name = serializers.CharField(source='category.name', read_only=True, default='')
    category_is_active = serializers.BooleanField(
        source='category.is_active',
        read_only=True,
        default=True,
    )

    class Meta:
        model = Business
        fields = (
            'id',
            'owner',
            'category',
            'category_name',
            'category_is_active',
            'requested_category_name',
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
            'category_name',
            'category_is_active',
            'status',
            'is_active',
            'created_at',
        )

    def validate(self, attrs):
        category = attrs.get('category')
        requested_name = (attrs.get('requested_category_name') or '').strip()

        if category is None and not requested_name:
            raise serializers.ValidationError(
                {'category': ['Please select a category or request a new one.']}
            )

        if category is None and requested_name:
            existing = BusinessCategory.objects.filter(name__iexact=requested_name).first()
            if existing is not None:
                attrs['category'] = existing
                attrs['requested_category_name'] = ''
            else:
                attrs['requested_category_name'] = requested_name

        return attrs

    def create(self, validated_data):
        requested_name = validated_data.pop('requested_category_name', '').strip()
        if validated_data.get('category') is None and requested_name:
            validated_data['category'] = BusinessCategory.objects.create(
                name=requested_name,
                is_active=False,
                is_launch=False,
            )
        return super().create(validated_data)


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
    category_is_active = serializers.BooleanField(
        source='category.is_active',
        read_only=True,
        default=True,
    )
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
            'category_is_active',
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
