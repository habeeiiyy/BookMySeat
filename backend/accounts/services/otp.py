import hashlib
import hmac
import secrets

from django.conf import settings
from django.core.exceptions import ValidationError

from accounts.redis_client import redis_client


# Generate a six-digit OTP
def generate_otp():
    return f"{secrets.randbelow(1000000):06d}"


# Create a secure digest of the OTP
def hash_otp(otp, purpose, identifier):
    message = f"{purpose}:{identifier}:{otp}"

    return hmac.new(
        settings.SECRET_KEY.encode(),
        message.encode(),
        hashlib.sha256
    ).hexdigest()


# Create a safe identity value for Redis keys
def get_identity_hash(identifier):
    return hashlib.sha256(
        identifier.strip().lower().encode()
    ).hexdigest()


# Create the main Redis key
def get_otp_key(purpose, identifier):
    identity_hash = get_identity_hash(identifier)

    return f"otp:{purpose}:{identity_hash}"


# Create a new OTP and store its digest
def create_otp(purpose, identifier):

    if purpose not in ["signup", "password_reset", "email_change"]:
        raise ValueError("Invalid OTP purpose")

    otp_key = get_otp_key(purpose, identifier)

    cooldown_key = f"otp:cooldown:{purpose}:{get_identity_hash(identifier)}"

    rate_key = f"otp:rate:{purpose}:{get_identity_hash(identifier)}"

    # Check the resend cooldown
    cooldown_created = redis_client.set(
        cooldown_key,
        "1",
        nx=True,
        ex=settings.OTP_RESEND_COOLDOWN_SECONDS
    )

    if not cooldown_created:
        raise ValidationError("Please wait before requesting another OTP.")

    # Check the hourly send limit
    send_count = redis_client.incr(rate_key)

    if send_count == 1:
        redis_client.expire(rate_key, 3600)

    if send_count > settings.OTP_MAX_SENDS_PER_HOUR:
        redis_client.delete(cooldown_key)
        raise ValidationError("OTP sending limit reached. Try again later.")

    # Generate the OTP
    otp = generate_otp()

    # Hash it before storage
    otp_digest = hash_otp(otp, purpose, identifier)

    # Store digest and attempts in Redis
    redis_client.hset(
        otp_key,
        mapping={
            "digest": otp_digest,
            "attempts": settings.OTP_MAX_ATTEMPTS
        }
    )

    # Automatically expire the OTP
    redis_client.expire(
        otp_key,
        settings.OTP_EXPIRY_SECONDS
    )

    # Return original OTP to the calling Django view.
    # The view will send it through the email service.
    return otp


# Verify an OTP atomically
VERIFY_OTP_SCRIPT = """
local stored_digest = redis.call('HGET', KEYS[1], 'digest')

if not stored_digest then
    return -1
end

if stored_digest == ARGV[1] then
    redis.call('DEL', KEYS[1])
    return 1
end

local attempts = tonumber(
    redis.call('HGET', KEYS[1], 'attempts')
)

attempts = attempts - 1

if attempts <= 0 then
    redis.call('DEL', KEYS[1])
    return -2
end

redis.call('HSET', KEYS[1], 'attempts', attempts)

return 0
"""


def verify_otp(purpose, identifier, submitted_otp):

    otp_key = get_otp_key(purpose, identifier)

    submitted_digest = hash_otp(
        submitted_otp,
        purpose,
        identifier
    )

    result = redis_client.eval(
        VERIFY_OTP_SCRIPT,
        1,
        otp_key,
        submitted_digest
    )

    if result == 1:
        return True

    if result == -1:
        raise ValidationError("OTP is expired or does not exist.")

    if result == -2:
        raise ValidationError("Maximum OTP attempts reached.")

    raise ValidationError("Incorrect OTP.")
