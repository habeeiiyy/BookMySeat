import { useState } from 'react';
import { AlertCircle, ArrowLeft, Building2, CheckCircle2, MapPin } from 'lucide-react';
import { registerBusiness } from '../api/businesses';

export default function BusinessRegisterPage({
  accessToken,
  onAuthExpired,
  onBackHome,
}) {
  const [form, setForm] = useState({
    category: '',
    name: '',
    description: '',
    address: '',
    city: '',
    supports_home_service: false,
    requires_deposit: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [createdBusiness, setCreatedBusiness] = useState(null);

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGeneralError('');
  };

  const validateRequired = () => {
    const errors = {};
    const categoryId = Number(form.category);
    if (!form.category.trim() || !Number.isInteger(categoryId) || categoryId <= 0) {
      errors.category = ['Please enter a valid active category ID.'];
    }
    if (!form.name.trim()) {
      errors.name = ['Business name is required.'];
    }
    if (!form.address.trim()) {
      errors.address = ['Address is required.'];
    }
    if (!form.city.trim()) {
      errors.city = ['City is required.'];
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const clientErrors = validateRequired();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setIsSubmitting(true);
    setGeneralError('');
    setFieldErrors({});

    try {
      const created = await registerBusiness(
        {
          category: Number(form.category),
          name: form.name.trim(),
          description: form.description.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          supports_home_service: form.supports_home_service,
          requires_deposit: form.requires_deposit,
        },
        accessToken
      );
      setCreatedBusiness(created);
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      const errors = err.fieldErrors || {};
      setFieldErrors(errors);
      if (err.status === 403 || err.status === 0 || err.status >= 500 || !errors || Object.keys(errors).length === 0) {
        setGeneralError(err.message || 'Unable to register business.');
      } else if (errors.non_field_errors) {
        setGeneralError(
          Array.isArray(errors.non_field_errors)
            ? errors.non_field_errors[0]
            : errors.non_field_errors
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFieldError = (field) => {
    const messages = fieldErrors[field];
    if (!messages) return null;
    const list = Array.isArray(messages) ? messages : [messages];
    return (
      <div className="mt-1 space-y-0.5">
        {list.map((msg, idx) => (
          <p key={idx} className="text-[12px] font-medium text-[#B94646]">
            {msg}
          </p>
        ))}
      </div>
    );
  };

  if (createdBusiness) {
    return (
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-[560px] px-4 sm:px-6">
          <div className="rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E8F8F0] text-[#117F53]">
                <CheckCircle2 className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-[20px] leading-[28px] font-bold text-[#202033]">
                  Business Saved as Draft
                </h1>
                <p className="text-[13px] text-[#6E6E82]">
                  {createdBusiness.name} ({createdBusiness.city})
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-[8px] border border-[#E6E8F0] bg-[#F8F9FC] p-4 text-[14px] leading-[20px] text-[#202033]">
              <p>
                Your business has been registered with status{' '}
                <span className="inline-flex items-center rounded-full bg-[#FDF5E7] px-2.5 py-0.5 text-[12px] font-semibold text-[#956726]">
                  {createdBusiness.status}
                </span>
                .
              </p>
              <p className="mt-2 text-[13px] text-[#6E6E82]">
                Draft businesses are not publicly visible on the homepage until they are submitted
                and approved by an administrator.
              </p>
            </div>

            <button
              type="button"
              onClick={onBackHome}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#655CD0] px-4 py-2.5 text-[14px] font-semibold text-[#FFFFFF] transition-colors duration-120 hover:bg-[#554BC2] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Return to Home</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 sm:py-14">
      <div className="mx-auto max-w-[600px] px-4 sm:px-6">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6E6E82] hover:text-[#655CD0] transition-colors duration-120 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#EFEDFE] text-[#655CD0]">
              <Building2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-[22px] leading-[28px] sm:text-[24px] sm:leading-[32px] font-bold tracking-[-0.4px] text-[#202033]">
                Register Your Business
              </h1>
              <p className="text-[14px] leading-[20px] text-[#6E6E82]">
                Create a draft business profile using your customer account.
              </p>
            </div>
          </div>

          {generalError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-[8px] bg-[#FCECEC] px-3.5 py-2.5 text-[13px] font-medium text-[#B94646]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="biz-category"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                Business Category ID *
              </label>
              <input
                id="biz-category"
                name="category"
                type="number"
                min="1"
                step="1"
                value={form.category}
                onChange={handleChange}
                placeholder="Enter an active category ID (e.g. 1)"
                className="mt-1.5 w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
              />
              <p className="mt-1 text-[12px] text-[#6E6E82]">
                A public category-list API is not available yet; enter an active category ID from
                the backend.
              </p>
              {renderFieldError('category')}
            </div>

            <div>
              <label
                htmlFor="biz-name"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                Business Name *
              </label>
              <input
                id="biz-name"
                name="name"
                type="text"
                maxLength={200}
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your business name"
                className="mt-1.5 w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
              />
              {renderFieldError('name')}
            </div>

            <div>
              <label
                htmlFor="biz-description"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                Description
              </label>
              <textarea
                id="biz-description"
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                placeholder="Describe your business and services"
                className="mt-1.5 w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
              />
              {renderFieldError('description')}
            </div>

            <div>
              <label
                htmlFor="biz-address"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                Address *
              </label>
              <textarea
                id="biz-address"
                name="address"
                rows={2}
                value={form.address}
                onChange={handleChange}
                placeholder="Street address, building, or landmark"
                className="mt-1.5 w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
              />
              {renderFieldError('address')}
            </div>

            <div>
              <label
                htmlFor="biz-city"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                City *
              </label>
              <div className="relative mt-1.5 flex items-center">
                <MapPin
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[#6E6E82]"
                  aria-hidden="true"
                />
                <input
                  id="biz-city"
                  name="city"
                  type="text"
                  maxLength={100}
                  value={form.city}
                  onChange={handleChange}
                  placeholder="Enter city"
                  className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] py-2 pl-9 pr-3 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
                />
              </div>
              {renderFieldError('city')}
            </div>

            <div className="space-y-2.5 rounded-[8px] border border-[#E6E8F0] bg-[#F8F9FC] p-3.5">
              <label className="flex items-center gap-2.5 text-[14px] text-[#202033] cursor-pointer">
                <input
                  type="checkbox"
                  name="supports_home_service"
                  checked={form.supports_home_service}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-[#E6E8F0] text-[#655CD0] focus:ring-[#655CD0]"
                />
                <span>Supports home service</span>
              </label>

              <label className="flex items-center gap-2.5 text-[14px] text-[#202033] cursor-pointer">
                <input
                  type="checkbox"
                  name="requires_deposit"
                  checked={form.requires_deposit}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-[#E6E8F0] text-[#655CD0] focus:ring-[#655CD0]"
                />
                <span>Requires deposit</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-[8px] bg-[#655CD0] px-4 py-2.5 text-[14px] font-semibold text-[#FFFFFF] transition-colors duration-120 hover:bg-[#554BC2] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? 'Submitting...' : 'Save Business Draft'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
