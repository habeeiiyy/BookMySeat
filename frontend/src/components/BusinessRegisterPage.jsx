import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Building2, CheckCircle2, MapPin, Send } from 'lucide-react';
import {
  fetchBusinessCategories,
  registerBusiness,
  submitBusinessForReview,
} from '../api/businesses';
import FieldError from './FieldError';

const OTHER_CATEGORY_VALUE = '__other__';

export default function BusinessRegisterPage({
  accessToken,
  existingDraft = null,
  onBusinessUpdated,
  onAuthExpired,
  onBackHome,
}) {
  const [form, setForm] = useState({
    category: '',
    requested_category_name: '',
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
  const [createdBusiness, setCreatedBusiness] = useState(existingDraft);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [submitReviewError, setSubmitReviewError] = useState('');

  useEffect(() => {
    if (existingDraft && !createdBusiness) {
      setCreatedBusiness(existingDraft);
    }
  }, [existingDraft, createdBusiness]);

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [categoryRetryCount, setCategoryRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setCategoriesLoading(true);
    setCategoriesError('');

    fetchBusinessCategories({ signal: controller.signal })
      .then((list) => {
        if (controller.signal.aborted) return;
        setCategories(list);
        setCategoriesLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setCategories([]);
        setCategoriesError(err.message || 'Unable to load categories.');
        setCategoriesLoading(false);
      });

    return () => controller.abort();
  }, [categoryRetryCount]);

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
    if (form.category === OTHER_CATEGORY_VALUE) {
      if (!form.requested_category_name.trim()) {
        errors.requested_category_name = ['Please enter the category name you want to request.'];
      }
    } else {
      const categoryId = Number(form.category);
      if (!form.category || !Number.isInteger(categoryId) || categoryId <= 0) {
        errors.category = ['Please select a business category.'];
      }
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
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        supports_home_service: form.supports_home_service,
        requires_deposit: form.requires_deposit,
      };
      if (form.category === OTHER_CATEGORY_VALUE) {
        payload.requested_category_name = form.requested_category_name.trim();
      } else {
        payload.category = Number(form.category);
      }

      const created = await registerBusiness(payload, accessToken);
      setCreatedBusiness(created);
      if (onBusinessUpdated) onBusinessUpdated();
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      const errors = err.fieldErrors || {};
      setFieldErrors(errors);
      if (
        err.status === 403 ||
        err.status === 0 ||
        err.status >= 500 ||
        !errors ||
        Object.keys(errors).length === 0
      ) {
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

  const handleSubmitForReview = async () => {
    if (!createdBusiness || isSubmittingReview) return;

    setIsSubmittingReview(true);
    setSubmitReviewError('');

    try {
      const updated = await submitBusinessForReview(createdBusiness.id, accessToken);
      setCreatedBusiness(updated);
      if (onBusinessUpdated) onBusinessUpdated();
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setSubmitReviewError(err.message || 'Unable to submit business for review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (createdBusiness) {
    const isPending = createdBusiness.status === 'pending';

    return (
      <section className="py-11 sm:py-14">
        <div className="mx-auto max-w-[560px] px-4 sm:px-6">
          <div className="bms-card">
            <div className="flex items-center gap-3">
              <span className="bms-status-icon bms-status-icon--success">
                <CheckCircle2 size={22} strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h1 className="bms-page-title">
                  {isPending ? 'Submitted for Review' : 'Business Saved as Draft'}
                </h1>
                <p className="bms-page-subtitle">
                  {createdBusiness.name} ({createdBusiness.city})
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2 rounded-[8px] border border-surface-border bg-app-bg p-4">
              <p className="text-[14px] text-text-main">
                {isPending ? 'Current business status: ' : 'Your business has been registered with status '}
                <span className={`bms-badge ${isPending ? 'bms-badge--purple' : 'bms-badge--warning'}`}>
                  {createdBusiness.status}
                </span>
                .
              </p>
              <p className="text-[13px] text-text-secondary">
                {isPending
                  ? 'Your business has been submitted for administrator approval. It will become publicly visible once approved.'
                  : 'Draft businesses are not publicly visible on the homepage until they are submitted and approved by an administrator.'}
              </p>
            </div>

            {submitReviewError && (
              <div role="alert" className="bms-alert bms-alert--error">
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{submitReviewError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3">
              {!isPending && (
                <button
                  type="button"
                  onClick={handleSubmitForReview}
                  disabled={isSubmittingReview}
                  className="bms-btn bms-btn--primary w-full"
                >
                  <Send size={16} aria-hidden="true" />
                  <span>{isSubmittingReview ? 'Submitting for Review...' : 'Submit for Review'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onBackHome}
                className={`bms-btn w-full ${isPending ? 'bms-btn--primary' : 'bms-btn--secondary'}`}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Return to Home</span>
              </button>
            </div>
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
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120 cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="bms-card">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-soft-purple text-brand-purple">
              <Building2 size={20} strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h1 className="bms-page-title">Register Your Business</h1>
              <p className="bms-page-subtitle">
                Create a draft business profile using your customer account.
              </p>
            </div>
          </div>

          {generalError && (
            <div role="alert" className="bms-alert bms-alert--error">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="biz-category" className="bms-label">
                Business Category *
              </label>
              <div className="bms-input-wrap">
                <select
                  id="biz-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  disabled={categoriesLoading || Boolean(categoriesError)}
                  className="bms-input"
                >
                  {categoriesLoading ? (
                    <option value="">Loading categories...</option>
                  ) : categoriesError ? (
                    <option value="">Unable to load categories</option>
                  ) : (
                    <>
                      <option value="">Select a category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </option>
                      ))}
                      <option value={OTHER_CATEGORY_VALUE}>
                        Other / Request new category
                      </option>
                    </>
                  )}
                </select>
              </div>
              {categoriesError && (
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="bms-field-error mt-0">{categoriesError}</p>
                  <button
                    type="button"
                    onClick={() => setCategoryRetryCount((c) => c + 1)}
                    className="bms-link-btn text-[12px]"
                  >
                    Retry
                  </button>
                </div>
              )}
              <FieldError messages={fieldErrors.category} />
            </div>

            {form.category === OTHER_CATEGORY_VALUE && (
              <div>
                <label htmlFor="biz-requested-category" className="bms-label">
                  Requested Category Name *
                </label>
                <div className="bms-input-wrap">
                  <input
                    id="biz-requested-category"
                    name="requested_category_name"
                    type="text"
                    maxLength={100}
                    value={form.requested_category_name}
                    onChange={handleChange}
                    placeholder="e.g. Pet Grooming, Aesthetic Clinic"
                    className="bms-input"
                  />
                </div>
                <p className="mt-1 text-[12px] text-text-secondary">
                  Your requested category will stay pending until reviewed by an administrator.
                </p>
                <FieldError messages={fieldErrors.requested_category_name} />
              </div>
            )}

            <div>
              <label htmlFor="biz-name" className="bms-label">
                Business Name *
              </label>
              <div className="bms-input-wrap">
                <input
                  id="biz-name"
                  name="name"
                  type="text"
                  maxLength={200}
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your business name"
                  className="bms-input"
                />
              </div>
              <FieldError messages={fieldErrors.name} />
            </div>

            <div>
              <label htmlFor="biz-description" className="bms-label">
                Description
              </label>
              <div className="bms-input-wrap">
                <textarea
                  id="biz-description"
                  name="description"
                  rows={3}
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe your business and services"
                  className="bms-input"
                />
              </div>
              <FieldError messages={fieldErrors.description} />
            </div>

            <div>
              <label htmlFor="biz-address" className="bms-label">
                Address *
              </label>
              <div className="bms-input-wrap">
                <textarea
                  id="biz-address"
                  name="address"
                  rows={2}
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Street address, building, or landmark"
                  className="bms-input"
                />
              </div>
              <FieldError messages={fieldErrors.address} />
            </div>

            <div>
              <label htmlFor="biz-city" className="bms-label">
                City *
              </label>
              <div className="bms-input-wrap">
                <MapPin className="bms-input-icon" aria-hidden="true" />
                <input
                  id="biz-city"
                  name="city"
                  type="text"
                  maxLength={100}
                  value={form.city}
                  onChange={handleChange}
                  placeholder="Enter city"
                  className="bms-input bms-input--with-icon"
                />
              </div>
              <FieldError messages={fieldErrors.city} />
            </div>

            <div className="space-y-2.5 rounded-[8px] border border-surface-border bg-app-bg p-3.5">
              <label className="flex items-center gap-2.5 text-[14px] text-text-main cursor-pointer">
                <input
                  type="checkbox"
                  name="supports_home_service"
                  checked={form.supports_home_service}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-surface-border accent-brand-purple"
                />
                <span>Supports home service</span>
              </label>

              <label className="flex items-center gap-2.5 text-[14px] text-text-main cursor-pointer">
                <input
                  type="checkbox"
                  name="requires_deposit"
                  checked={form.requires_deposit}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-surface-border accent-brand-purple"
                />
                <span>Requires deposit</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || categoriesLoading || !form.category}
              className="bms-btn bms-btn--primary w-full"
            >
              {isSubmitting ? 'Submitting...' : 'Save Business Draft'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
