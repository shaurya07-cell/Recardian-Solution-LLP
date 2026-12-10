import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { submitFormWithWeb3Forms } from '../utils/web3forms';

const TIME_SLOTS = [
  'Morning (10:00 AM - 12:30 PM)',
  'Afternoon (12:30 PM - 3:30 PM)',
  'Late Afternoon (3:30 PM - 6:00 PM)'
];

export function ConsultationForm({ defaultService = '' }) {
  const { content, services } = useSite();
  const { company } = content;
  const navigate = useNavigate();
  const loadedAtRef = useRef(Date.now());

  const [values, setValues] = useState({
    name: '',
    phone: '',
    email: '',
    service_needed: defaultService || '',
    preferred_date: '',
    preferred_time: '',
    preferred_mode: 'Phone call',
    message: '',
    _gotcha: ''
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [fallbackError, setFallbackError] = useState('');

  const options = [
    'IT services',
    'Banking services',
    'Both',
    'Not sure',
    ...services.map((s) => s.title)
  ];

  function validateField(name, val) {
    const v = String(val || '').trim();
    if (name === 'name' && v.length < 2) return 'Please enter your full name.';
    if (name === 'phone') {
      const digits = v.replace(/\D/g, '');
      if (!/^[+\d\s()-]{7,25}$/.test(v) || digits.length < 7) {
        return 'Please enter a valid phone number so we can confirm your slot.';
      }
    }
    if (name === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      return 'Please enter a valid email address or leave blank.';
    }
    if (name === 'service_needed' && !v) return 'Please choose a service.';
    if (name === 'preferred_date' && !v) return 'Please select a preferred date.';
    if (name === 'preferred_time' && !v) return 'Please select a preferred time slot.';
    return '';
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFallbackError('');

    const nextErrors = {
      name: validateField('name', values.name),
      phone: validateField('phone', values.phone),
      email: validateField('email', values.email),
      service_needed: validateField('service_needed', values.service_needed),
      preferred_date: validateField('preferred_date', values.preferred_date),
      preferred_time: validateField('preferred_time', values.preferred_time)
    };
    setErrors(nextErrors);

    const firstBad = Object.keys(nextErrors).find((k) => nextErrors[k]);
    if (firstBad) {
      document.getElementById(`con-${firstBad}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const cleanName = values.name.trim();
      const cleanEmail = values.email.trim();
      await submitFormWithWeb3Forms({
        backendPath: '/api/consultations',
        backendPayload: {
          ...values,
          formLoadedAt: loadedAtRef.current
        },
        web3formsKey: company?.web3formsAccessKey,
        web3formsPayload: {
          subject: `Consultation Request (${values.service_needed}) from ${cleanName} — Recardian Solutions LLP`,
          from_name: `${cleanName} (Consultation Request)`,
          name: cleanName,
          phone: values.phone.trim(),
          ...(cleanEmail ? { email: cleanEmail, replyto: cleanEmail } : {}),
          service_needed: values.service_needed,
          preferred_date: values.preferred_date,
          preferred_time: values.preferred_time,
          preferred_mode: values.preferred_mode,
          message: values.message.trim() || 'None provided'
        }
      });
      navigate('/thank-you', {
        state: {
          kind: 'consultation',
          name: cleanName,
          service: values.service_needed,
          preferredDate: values.preferred_date,
          preferredTime: values.preferred_time,
          preferredMode: values.preferred_mode
        }
      });
    } catch (err) {
      if (err.status === 400 || err.isUserReadable) {
        setFallbackError(err.message);
      } else {
        setFallbackError(
          'Could not reach the online booking server right now. Please send your consultation request by email or phone below.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  const mailtoSubject = encodeURIComponent(`Consultation Request — ${values.name || 'Visitor'}`);
  const mailtoBody = encodeURIComponent(
    `Name: ${values.name}\nPhone: ${values.phone}\nEmail: ${values.email || 'Not provided'}\nService: ${values.service_needed}\nPreferred Date: ${values.preferred_date}\nPreferred Time: ${values.preferred_time}\nMode: ${values.preferred_mode}\n\nNotes:\n${values.message}`
  );

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="con-website">Leave empty</label>
        <input id="con-website" name="_gotcha" type="text" tabIndex={-1} autoComplete="off" value={values._gotcha} onChange={handleChange} />
      </div>

      <div className="field-float">
        <label htmlFor="con-name">Your Name *</label>
        <input id="con-name" name="name" type="text" autoComplete="name" placeholder="Full name" value={values.name} onChange={handleChange} aria-invalid={Boolean(errors.name)} required />
        {errors.name && <span className="field-error" role="alert">{errors.name}</span>}
      </div>

      <div className="field-float">
        <label htmlFor="con-phone">Phone Number *</label>
        <input id="con-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 ..." value={values.phone} onChange={handleChange} aria-invalid={Boolean(errors.phone)} required />
        {errors.phone && <span className="field-error" role="alert">{errors.phone}</span>}
      </div>

      <div className="field-float">
        <label htmlFor="con-email">Email Address (optional)</label>
        <input id="con-email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={handleChange} aria-invalid={Boolean(errors.email)} />
        {errors.email && <span className="field-error" role="alert">{errors.email}</span>}
      </div>

      <div className="field-float">
        <label htmlFor="con-service_needed">Service Needed *</label>
        <select id="con-service_needed" name="service_needed" value={values.service_needed} onChange={handleChange} aria-invalid={Boolean(errors.service_needed)} required>
          <option value="">Select a service...</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
        {errors.service_needed && <span className="field-error" role="alert">{errors.service_needed}</span>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
        <div className="field-float">
          <label htmlFor="con-preferred_date">Preferred Date *</label>
          <input id="con-preferred_date" name="preferred_date" type="date" value={values.preferred_date} onChange={handleChange} aria-invalid={Boolean(errors.preferred_date)} required />
          {errors.preferred_date && <span className="field-error" role="alert">{errors.preferred_date}</span>}
        </div>

        <div className="field-float">
          <label htmlFor="con-preferred_time">Preferred Time Slot *</label>
          <select id="con-preferred_time" name="preferred_time" value={values.preferred_time} onChange={handleChange} aria-invalid={Boolean(errors.preferred_time)} required>
            <option value="">Choose a slot...</option>
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </select>
          {errors.preferred_time && <span className="field-error" role="alert">{errors.preferred_time}</span>}
        </div>
      </div>

      <div className="field-float">
        <label htmlFor="con-preferred_mode">Preferred Mode *</label>
        <select id="con-preferred_mode" name="preferred_mode" value={values.preferred_mode} onChange={handleChange}>
          <option value="Phone call">Phone call</option>
          <option value="Visit office">Visit office (Rohini, Delhi)</option>
        </select>
      </div>

      <div className="field-float">
        <label htmlFor="con-message">Brief Notes (optional)</label>
        <textarea id="con-message" name="message" placeholder="Share any context or questions ahead of the call..." value={values.message} onChange={handleChange} />
      </div>

      <div className="form-submit-sticky">
        <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
          {submitting ? 'Submitting Request...' : 'Submit Consultation Request'}
        </button>
      </div>

      {fallbackError && (
        <div className="form-status form-status--error" role="alert">
          <p style={{ margin: '0 0 8px' }}>{fallbackError}</p>
          <p style={{ margin: 0 }}>
            Request directly via{' '}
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
