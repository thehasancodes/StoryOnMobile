import { useRef, useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWorkspace } from '../../workspace/Workspace';
import NeoBox from '../../components/common/NeoBox';
import Panel from '../../components/common/Panel';
import { Button, Field, Tile } from '../../components/common/Controls';
import { accountErrorMessage } from '../../services/api/account';
import { colors, fonts, priorityBg } from '../../styles/theme';
import { ui as s } from '../../styles/ui';

export function Account() {
  const { user, signOut } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function logout() {
    setBusy(true);
    setError('');
    try { await signOut(); }
    catch (failure) { setError(failure.message || 'Unable to sign out.'); }
    finally { setBusy(false); }
  }
  return <>
    <Text style={s.title}>Your account</Text>
    <Panel title="Profile">
      <Tile title={user.display_name} note={user.email} />
      <Button disabled={busy} onPress={logout}>Sign out</Button>
    </Panel>
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  </>;
}

// One translucent ink dot on a 22px transparent tile, matching the web canvas.
const dotTile = { uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAAAJElEQVR4AWMYBaNgFAxmICWiLCYloizGQCRgYhgFo2AUDCMAAEcPANEx/edaAAAAAElFTkSuQmCC' };

function AuthField({ label, value, onChange, ...props }) {
  const [focused, setFocused] = useState(false);
  return <Field label={label} value={value} onChange={onChange}
    style={[s.input, styles.input, focused && styles.focused]}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} {...props} />;
}

export function AuthScreen() {
  const { authenticate, authNotice, googleAvailable, signInGoogle } = useWorkspace();
  const [mode, select] = useState('Sign in');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [error, setError] = useState(authNotice || '');
  const submitting = useRef(false);
  const scroll = useRef(null);
  const emailInput = useRef(null);
  const passwordInput = useRef(null);
  const signup = mode === 'Create account';
  function switchMode(next) {
    if (busy || next === mode) return;
    select(next);
    setRegistered(false);
    setPassword('');
    setError('');
  }
  async function submit() {
    if (busy || submitting.current) return;
    setRegistered(false);
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    if (signup && ([...password].length < 12 || [...password].length > 128)) return setError('Use a password between 12 and 128 characters when creating an account.');
    if (signup && (!name.trim() || [...name.trim()].length > 80)) return setError('Enter a display name of 1-80 characters.');
    submitting.current = true;
    setBusy(true);
    try {
      const success = await authenticate(signup, {
        email: email.trim(), password, ...(signup && { display_name: name.trim() }),
      });
      if (signup && success) {
        Keyboard.dismiss();
        select('Sign in');
        setEmail(email.trim());
        setName('');
        setRegistered(true);
        scroll.current?.scrollTo({ y: 0, animated: false });
      }
    } catch (failure) {
      setError(accountErrorMessage(failure, signup));
    } finally {
      submitting.current = false;
      setPassword('');
      setBusy(false);
    }
  }
  async function openGoogle() {
    setBusy(true);
    setError('');
    try { await signInGoogle(); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <SafeAreaView style={s.shell}>
    <Image source={dotTile} resizeMode="repeat" style={StyleSheet.absoluteFill} accessible={false} pointerEvents="none" />
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={styles.shell}>
        <View style={styles.brand}>
          <NeoBox radius={12} borderWidth={2} offset={2} backgroundColor={colors.purple} contentStyle={styles.crest}>
            <Text accessible={false} style={styles.dragon}>🐉</Text>
          </NeoBox>
          <Text style={styles.wordmark}>Guildboard</Text>
          <Text style={styles.sanctuary}>Guild Sanctuary</Text>
        </View>

        <NeoBox contentStyle={styles.card}>
          <View accessibilityRole="tablist" style={styles.tabs}>
            {['Sign in', 'Create account'].map(tab => (
              <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected: mode === tab, disabled: busy }}
                disabled={busy} onPress={() => switchMode(tab)}
                style={({ pressed }) => [styles.tab, mode === tab && styles.activeTab, pressed && s.pressed]}>
                <Text style={[styles.tabText, mode === tab && styles.activeText]}>{tab}</Text>
              </Pressable>
            ))}
          </View>
          <View style={s.tight} accessibilityLiveRegion="polite">
            <Text accessibilityRole="header" style={styles.heading}>
              {registered ? 'Account created' : signup ? 'Start your guild' : 'Welcome back, adventurer'}
            </Text>
            <Text style={styles.description}>{registered
              ? 'Sign in with your new password to continue.'
              : signup ? 'Create your Guildboard account and bring your party together.'
                : 'Enter your details to return to the guildhall.'}</Text>
          </View>

          {signup && <AuthField label="Display name" placeholder="Your name" editable={!busy} autoComplete="name"
            maxLength={80} value={name} onChange={setName} returnKeyType="next" submitBehavior="submit"
            onSubmitEditing={() => emailInput.current?.focus()} />}
          <AuthField ref={emailInput} label="Email" placeholder="you@guildboard.dev" editable={!busy} autoComplete="email"
            autoCorrect={false} keyboardType="email-address" autoCapitalize="none" value={email} onChange={setEmail}
            returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordInput.current?.focus()} />
          <View style={s.tight}>
            <AuthField ref={passwordInput} label="Password" placeholder={signup ? 'Choose a password' : 'Enter your password'} secureTextEntry editable={!busy}
              autoCorrect={false} autoCapitalize="none" autoComplete={signup ? 'new-password' : 'current-password'}
              returnKeyType="go" onSubmitEditing={submit} value={password} onChange={setPassword} />
            {signup && <Text style={s.muted}>Use 12 to 128 characters for your password.</Text>}
          </View>
          {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.error, styles.error]}>{error}</Text>}
          <NeoBox radius={11} borderWidth={2} offset={3} backgroundColor={colors.ink} shadowColor={colors.gold}
            style={busy && styles.disabled} contentStyle={styles.action} disabled={busy} onPress={submit}>
            <Text style={styles.actionText}>{busy ? 'Working...' : signup ? 'Create account →' : 'Enter the guildhall →'}</Text>
          </NeoBox>
          {googleAvailable && <Button color={colors.white} disabled={busy} onPress={openGoogle}>Continue with Google</Button>}
        </NeoBox>
        <Text style={styles.footer}>By continuing, you agree to the guild rules and privacy policy.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  shell: {
    flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 556, alignSelf: 'center',
    paddingHorizontal: 18, paddingVertical: 28, gap: 18,
  },
  brand: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 9 },
  crest: { minWidth: 42, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  dragon: { fontSize: 23 },
  wordmark: { color: colors.ink, fontFamily: fonts.title, fontSize: 25, flexShrink: 1 },
  sanctuary: { color: colors.muted, fontFamily: fonts.medium, fontSize: 12 },
  card: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22, gap: 17 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line },
  tab: {
    flex: 1, minWidth: 0, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2,
    paddingVertical: 8, borderBottomWidth: 3, borderColor: 'transparent', marginBottom: -1,
  },
  activeTab: { borderColor: colors.ink },
  tabText: { fontFamily: fonts.semi, fontSize: 16, textAlign: 'center', color: colors.muted },
  activeText: { color: colors.ink },
  heading: { fontFamily: fonts.title, color: colors.ink, fontSize: 25, textAlign: 'center' },
  description: { fontFamily: fonts.regular, color: colors.muted, fontSize: 15, lineHeight: 20, textAlign: 'center' },
  input: { minHeight: 48, borderRadius: 9, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.cream, fontSize: 16 },
  focused: { borderColor: colors.ink, outlineWidth: 3, outlineColor: colors.peach },
  error: { padding: 11, borderRadius: 9, borderWidth: 1, borderColor: colors.coral, backgroundColor: priorityBg.high },
  action: { minHeight: 50, padding: 11, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: colors.white, fontFamily: fonts.semi, fontSize: 16, textAlign: 'center' },
  disabled: { opacity: 0.6 },
  footer: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, textAlign: 'center', paddingHorizontal: 10 },
});
