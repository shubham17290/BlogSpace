import { AlertCircle } from 'lucide-react';

/** Inline form/server error banner. Renders nothing without a message. */
export default function ErrorMessage({ message }) {
  if (!message) return null;
  return (
    <p className="alert alert-error alert-with-icon" role="alert">
      <AlertCircle size={18} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
