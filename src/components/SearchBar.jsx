import { Search } from 'lucide-react';

/** Controlled search input with a visible icon and accessible label. */
export default function SearchBar({ value, onChange, placeholder = 'Search stories…' }) {
  return (
    <label className="search-box search-box-icon">
      <Search size={18} aria-hidden="true" className="search-icon" />
      <span className="sr-only">Search stories</span>
      <input type="search" placeholder={placeholder} value={value} onChange={onChange} />
    </label>
  );
}
