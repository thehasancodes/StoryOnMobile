import { useState } from 'react';
import { Text } from 'react-native';
import { useWorkspace } from '../Workspace';
import Panel from '../components/Panel';
import { Button, Choices, Field, Tile } from '../components/Controls';
import { ui as s } from '../styles/ui';

// No credentials are persisted in the frontend preview. Inject accountService at integration.
export function Account() {
  const { user, authenticate, signOut, remote, googleAvailable, signInGoogle } = useWorkspace();
  const [mode, select] = useState('Sign in');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signup = mode === 'Create account';
  async function submit() {
    if (busy) return;
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (!password || (signup && (password.length < 12 || password.length > 128))) return setError('Use a password between 12 and 128 characters when creating an account.');
    if (signup && (!name.trim() || name.trim().length > 80)) return setError('Enter a display name of 1-80 characters.');
    setBusy(true);
    try { await authenticate(signup, { email: email.trim(), password, ...(signup && { display_name: name.trim() }) }); }
    catch (failure) { setError(failure.message || 'Unable to sign in. Try again.'); }
    finally { setPassword(''); setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError('');
    try { await signOut(); }
    catch (failure) { setError(failure.message || 'Unable to sign out.'); }
    finally { setBusy(false); }
  }
  return <>
    <Text style={s.title}>{user ? 'Your account' : 'Welcome to StoryOn'}</Text>
    {!remote && <Text style={s.muted}>Frontend preview. Use sample details; no account is created and no credentials are stored.</Text>}
    {user ? <Panel title="Profile">
      <Tile title={user.display_name} note={user.email} />
      <Button disabled={busy} onPress={logout}>Sign out</Button>
    </Panel> : <>
      <Choices value={mode} options={['Sign in', 'Create account']} onChange={value => { select(value); setPassword(''); setError(''); }} disabled={busy} />
      {signup && <Field label="Display name" value={name} onChange={setName} />}
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={email} onChange={setEmail} />
      <Field label="Password" secureTextEntry autoCapitalize="none" autoComplete="off" value={password} onChange={setPassword} />
      <Button disabled={busy} onPress={submit}>{busy ? 'Working...' : (remote ? mode : 'Preview ' + mode.toLowerCase())}</Button>
      {!signup && <Text style={s.muted}>Password reset is coming soon.</Text>}
      <Button disabled={!googleAvailable || busy} onPress={async () => {
        setBusy(true); setError('');
        try { await signInGoogle(); } catch (failure) { setError(failure.message); }
        finally { setBusy(false); }
      }}>{googleAvailable ? 'Sign in with Google' : 'Google sign-in unavailable'}</Button>
    </>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  </>;
}
