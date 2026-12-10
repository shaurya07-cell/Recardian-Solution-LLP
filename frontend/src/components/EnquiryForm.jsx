import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { submitFormWithWeb3Forms } from '../utils/web3forms';

const SERVICE_OPTIONS = ['IT services', 'Banking services', 'Both', 'Not sure'];

export function EnquiryForm({ defaultService = '', sourcePage = '/contact' }) {
  const { content, services } = useSite();
  const { company } = content;
  const navigate = useNavigate();
  const loadedAtRef = useRef(Date.now());

  const [values, setValues] = useState({
    name: '',
    service_needed: defaultService || '',
    phone: '',
    email: '',
    message: '',
    _gotcha: ''
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [fallbackError, setFallbackError] = useState('');

  useEffect(() => {
    if (defaultService) {
      setValues((v) => ({ ...v, service_needed: defaultService }));
    }
  }, [defaultService]);

  const allOptions = [
    ...SERVICE_OPTIONS,
    ...services.map((s) => s.title).filter((t) => !SERVICE_OPTIONS.includes(t))
  ];

  function validateField(name, val) {
    const v = String(val || '').trim();
    if (name === 'name') {
      if (!v) return 'Please enter your name.';
      if (v.length < 2) return 'Name must be at least 2 characters.';
    }
    if (name === 'service_needed' && !v) {
      return 'Please select the service you need.';
    }
    if (name === 'phone' && v) {
      const digits = v.replace(/\D/g, '');
      if (!/^[+\d\s()-]{7,25}$/.test(v) || digits.length < 7) {
        return 'Please enter a valid phone number or leave blank.';
      }
    }
    if (name === 'email' && v) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        return 'Please enter a valid email address or leave blank.';
      }
    }
    if (name === 'message') {
      if (!v) return 'Please enter a brief message about your enquiry.';
      if (v.length < 10) return 'Please enter at least 10 characters.';
    }
    return '';
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  }

  function handleBlur(e) {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFallbackError('');

    const nextErrors = {
      name: validateField('name', values.name),
      service_needed: validateField('service_needed', values.service_needed),
      phone: validateField('phone', values.phone),
      email: validateField('email', values.email),
      message: validateField('message', values.message)
    };
    setErrors(nextErrors);

    const firstInvalidKey = Object.keys(nextErrors).find((k) => nextErrors[k]);
    if (firstInvalidKey) {
      document.getElementById(`enq-${firstInvalidKey}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const cleanName = values.name.trim();
      const cleanEmail = values.email.trim();
      await submitFormWithWeb3Forms({
        backendPath: '/api/enquiries',
        backendPayload: {
          ...values,
          source_page: sourcePage,
          formLoadedAt: loadedAtRef.current
        },
        web3formsKey: company?.web3formsAccessKey,
        web3formsPayload: {
          subject: `New Enquiry (${values.service_needed}) from ${cleanName} — Recardian Solutions LLP`,
          from_name: `${cleanName} (Website Enquiry)`,
          name: cleanName,
          ...(cleanEmail ? { email: cleanEmail, replyto: cleanEmail } : {}),
          phone: values.phone.trim() || 'Not provided',
          service_needed: values.service_needed,
          source_page: sourcePage,
          message: values.message.trim()
        }
      });
      navigate('/thank-you', {
        state: {
          kind: 'enquiry',
          name: cleanName,
          service: values.service_needed
        }
      });
    } catch (err) {
      if (err.status === 400 || err.isUserReadable) {
        setFallbackError(err.message);
      } else {
        setFallbackError(
          'Could not reach the online enquiry server right now. Please use the direct email or phone links below.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  const mailtoSubject = encodeURIComponent(
    `Enquiry from ${values.name || 'Website Visitor'} (${values.service_needed || 'General'})`
  );
  const mailtoBody = encodeURIComponent(
    `Name: ${values.name}\nService: ${values.service_needed}\nPhone: ${values.phone || 'Not provided'}\nEmail: ${values.email || 'Not provided'}\n\nMessage:\n${values.message}`
  );

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="enq-website">Leave empty</label>
        <input
          id="enq-website"
          name="_gotcha"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values._gotcha}
          onChange={handleChange}
        />
      </div>

      <div className="field-float">
        <label htmlFor="enq-name">Your Name *</label>
        <input
          id="enq-name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Full name"
          value={values.name}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(errors.name)}
          required
        />
        {errors.name && <span className="field-error" role="alert">{errors.name}</span>}
      </div>

      <div className="field-float">
        <label htmlFor="enq-service_needed">Service Needed *</label>
        <select
          id="enq-service_needed"
          name="service_needed"
          value={values.service_needed}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(errors.service_needed)}
          required
        >
          <option value="">Select a service...</option>
          {allOptions.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
        {errors.service_needed && <span className="field-error" role="alert">{errors.service_needed}</span>}
      </div>

      <div className="field-float">
        <label htmlFor="enq-phone">Phone Number (optional)</label>
        <input
          id="enq-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+91 ..."
          value={values.phone}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(errors.phone)}
        />
        {errors.phone && <span className="field-error" role="alert">{errors.phone}</span>}
      </div>

      <div className="field-float">
        <label htmlFor="enq-email">Email Address (optional)</label>
        <input
          id="enq-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(errors.email)}
        />
        {errors.email && <span className="field-error" role="alert">{errors.email}</span>}
      </div>

      <div className="field-float">
        <label htmlFor="enq-message">Message *</label>
        <textarea
          id="enq-message"
          name="message"
          placeholder="Tell us briefly what you need help with..."
          value={values.message}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(errors.message)}
          required
        />
        {errors.message && <span className="field-error" role="alert">{errors.message}</span>}
      </div>

      <div className="form-submit-sticky">
        <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
          {submitting ? 'Sending Enquiry...' : 'Send Enquiry'}
        </button>
      </div>

      {fallbackError && (
        <div className="form-status form-status--error" role="alert">
          <p style={{ margin: '0 0 8px' }}>{fallbackError}</p>
          <p style={{ margin: 0 }}>
            Send directly via{' '}
            <a href={`mailto:${company?.email}?subject=${mailtoSubject}&body=${mailtoBody}`}>
              {company?.email}
            </a>{' '}
            or call{' '}
            <a href={company?.phoneHref || 'tel:+919968776694'}>{company?.phoneDisplay}</a>.
          </p>
        </div>
      )}
    </form>
  );
}
