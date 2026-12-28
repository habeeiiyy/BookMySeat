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
