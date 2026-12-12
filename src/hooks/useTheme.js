import { useContext } from 'react';
import { ThemeContext } from '../context/themeContext';

/** Read the theme preference/resolved theme provided by ThemeProvider. */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
