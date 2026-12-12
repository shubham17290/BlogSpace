// Phase 01 demo authentication ONLY.
// Accounts live in localStorage with plaintext passwords — this is NOT
// secure and must never be treated as real auth. Supabase Auth replaces
// this module entirely in Phase 05; the pages below only depend on the
// { id, name, email } user shape returned here.

const USERS_KEY = 'blogspace:users';
const LEGACY_USERS_KEY = 'inkwell:users';

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY) ?? localStorage.getItem(LEGACY_USERS_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function demoUserId(email) {
  return `demo:${email}`;
}

function toUser(account) {
  return { id: demoUserId(account.email), name: account.name, email: account.email };
}

/** Returns { user } on success or { error } on failure. */
export function registerDemoUser({ name, email, password }) {
  const users = readUsers();
  if (users.some((account) => account.email === email)) {
    return { error: 'An account with this email already exists. Please log in instead.' };
  }
  const account = { name, email, password };
  writeUsers([...users, account]);
  return { user: toUser(account) };
}

/** Returns { user } on success or { error } on failure. */
export function authenticateDemoUser(email, password) {
  const account = readUsers().find((item) => item.email === email);
  if (!account) {
    return { error: 'No account found for this email. Please sign up first.' };
  }
  if (account.password !== password) {
    return { error: 'Incorrect password for this account.' };
  }
  return { user: toUser(account) };
}
