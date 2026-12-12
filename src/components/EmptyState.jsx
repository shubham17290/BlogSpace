/** Centered placeholder for empty lists and missing records. */
export default function EmptyState({ title, message, children }) {
  return (
    <div className="empty-state">
      {title && <h2>{title}</h2>}
      {message && <p>{message}</p>}
      {children}
    </div>
  );
}
