/** Row of category chips; `value` is the active category. */
export default function CategoryFilter({ categories, value, onChange }) {
  return (
    <div className="chips" role="group" aria-label="Filter by category">
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          aria-pressed={value === category}
          className={value === category ? 'chip active' : 'chip'}
          onClick={() => onChange(category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
