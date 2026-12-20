import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { ui as s } from '../styles/ui';
import { colors } from '../styles/theme';
import { useWorkspace } from '../Workspace';
import { edit, go } from '../navigation';
import Panel from '../components/Panel';
import { Button, Choices, Field, Tile, Toggle } from '../components/Controls';

export function Settings({ title }) {
  const { data, save } = useWorkspace();
  const [tab, select] = useState('Workspace');
  const [fields, setFields] = useState(() => {
    const { name, slug, description, lead, duration } = data.settings;
    return { name, slug, description, lead, duration: duration || '2 weeks' };
  });
  const update = patch => setFields({ ...fields, ...patch });
  return <>
    {title === 'Workspace' && <Choices value={tab} options={['Workspace', 'Teamspaces', 'Templates']} onChange={select} />}
    {tab === 'Teamspaces' && <>
      <Button onPress={() => edit('teamspaces')}>＋ Create teamspace</Button>
      {data.teamspaces.map(t => <Tile key={t.id} title={t.name} note="Private to members"
        onPress={() => edit('teamspaces', { id: t.id })} />)}
    </>}
    {tab === 'Templates' && ['Product launch', 'Bug triage', 'Marketing campaign', 'IT service desk'].map(name =>
      <Tile key={name} title={name} note="Start a project →" onPress={() => edit('projects', { template: name })} />)}
    {tab === 'Workspace' && <>
      <Panel title="Workspace settings">
        <View style={s.space}>
          <Field label="Workspace name" value={fields.name} onChange={name => update({ name })} />
          <Field label="Workspace slug" value={fields.slug} onChange={slug => update({ slug })} autoCapitalize="none" />
          <Field label="Description" value={fields.description} onChange={description => update({ description })} />
          <Choices label="Default lead" value={fields.lead} options={['Guildmaster', ...data.members.map(m => m.name)]}
            onChange={lead => update({ lead })} />
          <Choices label="Cycle length" value={fields.duration} options={['1 week', '2 weeks', '4 weeks']}
            onChange={duration => update({ duration })} />
          <Button disabled={!fields.name.trim() || !fields.slug.trim()}
            onPress={() => save('settings', fields, null, 'Workspace saved.')}>Save changes</Button>
        </View>
      </Panel>
      <Panel title="Preferences">
        {[['updates', 'Show dashboard activity'], ['email', 'Weekly digest (demo)'], ['compact', 'Compact work item rows']].map(([key, label]) =>
          <Toggle key={key} label={label} value={data.settings[key]} onChange={v => save('settings', { [key]: v })} />)}
      </Panel>
      {['Account', 'Roles & permissions', 'Integrations', 'Notifications', 'Admin settings'].map(name =>
        <Tile title={name + ' →'} key={name} onPress={() => go(name)} />)}
    </>}
  </>;
}

export function Admin() {
  const { data: { settings }, save } = useWorkspace();
  const [tab, select] = useState('Security');
  const [domain, setDomain] = useState('');
  const set = values => save('settings', values);
  return <>
    <Choices value={tab} onChange={select} options={['Security', 'Billing', 'Data retention', 'Domains']} />
    <Text style={s.muted}>Demo settings only. No security, billing or retention policies are enforced.</Text>
    {tab === 'Security' && <>
      <Panel title="Security recommendations" subtitle="Configuration review, not a verified security score">
        <View style={s.space}>
          <Text style={s.body}>Review workspace roles and guest access.</Text>
          <Text style={s.body}>{settings.sso ? 'SSO enforcement is configured locally; connect an identity provider to enforce it.' : 'Configure an identity provider and SSO before team rollout.'}</Text>
          <Text style={s.body}>Review session timeout and verified domains before enabling shared access.</Text>
          <Button onPress={() => go('Roles & permissions')}>Review access roles</Button>
          <Button onPress={() => select('Domains')}>Review domains</Button>
        </View>
      </Panel>
      <Toggle label="Enforce SSO" value={settings.sso} onChange={sso => set({ sso })} />
      <Choices label="Session timeout" value={settings.timeout || '30 days'} options={['30 days', '7 days', '1 day']}
        onChange={timeout => set({ timeout })} />
    </>}
    {tab === 'Billing' && <Tile title="Business · $48/month" note="Sample subscription · Monthly billing" />}
    {tab === 'Data retention' && <>
      <Choices label="Trash retention" options={['60 days', '30 days', 'Forever']} value={settings.trash || '60 days'}
        onChange={trash => set({ trash })} />
      <Choices label="Audit log retention" options={['1 year', '3 years', 'Forever']} value={settings.retention || '1 year'}
        onChange={retention => set({ retention })} />
    </>}
    {tab === 'Domains' && <>
      {(settings.domains || ['guildboard.dev']).map(d => <Tile key={d} title={d} note="Demo domain" />)}
      <Field label="Domain" value={domain} onChange={setDomain} autoCapitalize="none" />
      <Button disabled={!domain.trim()} onPress={async () => {
        const domains = new Set(settings.domains || ['guildboard.dev']);
        if (await set({ domains: [...domains.add(domain.trim())] })) setDomain('');
      }}>＋ Add domain</Button>
    </>}
  </>;
}

export function Account() {
  const { notify } = useWorkspace();
  const [mode, select] = useState('Sign in');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const signup = mode === 'Create account';
  const reset = mode === 'Reset password';
  const change = m => { setSent(false); setPassword(''); select(m); };
  return <>
    <Text style={s.title}>🐉 Guildboard</Text>
    <Text style={s.muted}>Demo only. Use sample details. Nothing is sent or saved.</Text>
    <Choices value={mode} onChange={change} options={['Sign in', 'Create account', 'Reset password']} />
    {sent ? <Tile title="Preview complete" note="Authentication and email require a connected server." /> : <>
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={email} onChange={setEmail} />
      {signup && <Field label="Workspace name" value={name} onChange={setName} />}
      {!reset && <Field label="Demo password" value={password} secureTextEntry onChange={setPassword} autoComplete="off" />}
      <Button disabled={!email.includes('@') || (!reset && !password) || (signup && !name.trim())}
        onPress={() => { setPassword(''); setSent(true); }}>Preview · {mode}</Button>
      {!reset && <Button color={colors.cream} onPress={() => notify('Google sign-in preview. OAuth is not connected; no account was signed in.')}>Continue with Google (preview)</Button>}
    </>}
    <Button color={colors.cream} onPress={() => go('Onboarding')}>Workspace setup →</Button>
  </>;
}

export function Onboarding() {
  return <>
    <Text style={s.title}>Build your guild headquarters</Text>
    {['Workspace', 'Team', 'Projects', 'Integrations'].map((name, i) => <Tile key={name}
      title={(i + 1) + ' · ' + ['Set up your workspace', 'Invite your party', 'Create a project', 'Connect your tools'][i]}
      note={name + ' →'} onPress={() => go(name)} />)}
    <Button onPress={() => go('Home')}>Enter the guildhall →</Button>
  </>;
}

export function States() {
  const [state, select] = useState('Loading');
  return <>
    <Choices options={['Loading', 'Empty', 'Error', 'No access']} value={state} onChange={select} />
    {state === 'Loading' && <ActivityIndicator accessibilityLabel="Loading your guild" />}
    {state === 'Empty' && <Tile title="Nothing here yet" note="Create your first item →" onPress={() => edit('items')} />}
    {state === 'Error' && <Tile title="Could not load workspace" note="Try again →" onPress={() => select('Loading')} />}
    {state === 'No access' && <Tile title="You need an invitation" note="Ask a workspace admin to update your permissions." />}
  </>;
}
