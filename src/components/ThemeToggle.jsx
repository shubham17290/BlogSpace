import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const OPTIONS = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

/**
 * Segmented light / dark / system toggle shown in the navbar (present on
 * every page via MainLayout). The active preference is highlighted; choosing
 * "System" follows the OS color scheme and updates live when it changes.
 */
export default function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <div className="theme-toggle" role="group" aria-label="Theme">
      {OPTIONS.map(({ value, label, Icon }) => {
        const isActive = theme === value;
        const title =
          value === 'system' && isActive
            ? `System theme (currently ${resolvedTheme})`
            : `${label} theme`;
        return (
          <button
            key={value}
            type="button"
            className={isActive ? 'theme-toggle-btn active' : 'theme-toggle-btn'}
            aria-pressed={isActive}
            aria-label={title}
            title={title}
            onClick={() => setTheme(value)}
          >
            <Icon size={16} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
