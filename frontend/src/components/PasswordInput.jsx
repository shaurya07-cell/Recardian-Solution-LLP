import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from './Icons';

/**
 * Floating-label password input with an accessible show/hide toggle button.
 */
export function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
  minLength,
  required = false
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field-float field-float--password">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        minLength={minLength}
        value={value}
        onChange={onChange}
        required={required}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        aria-pressed={visible}
        title={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
      </button>
    </div>
  );
}
