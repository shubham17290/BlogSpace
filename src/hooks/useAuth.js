import { useContext } from 'react';
import { AuthContext } from '../context/authContext';

/** Read the Supabase auth state/actions provided by AuthProvider. */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
