import React from 'react';

interface ContactInputProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}

const CONTACT_AUTOCOMPLETE: Record<string, string> = {
  name: 'name',
  email: 'email',
  subject: 'off',
};

export function ContactInput({
  label,
  name,
  value,
  onChange,
  type = 'text',
  required = false,
  autoComplete,
}: ContactInputProps) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <input
        type={type}
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        autoComplete={autoComplete ?? CONTACT_AUTOCOMPLETE[name] ?? 'off'}
        className="theme-input w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
      />
    </div>
  );
}