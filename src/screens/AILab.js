import { useState } from 'react';
import { Text, View } from 'react-native';
import { useWorkspace } from '../Workspace';
import { Button, Choices, Field, Tile, Toggle } from '../components/Controls';
import Panel from '../components/Panel';
import { ui as s } from '../styles/ui';

const features = [
  ['aiEnabled', 'AI assistance', 'Summarize work, draft descriptions and ask workspace questions.'],
  ['aiMemory', 'Workspace memory', 'Configure retained decisions, vocabulary and project context.'],
  ['aiAgents', 'Agents', 'Configure agents that propose changes for review.'],
  ['aiApplets', 'Applets', 'Configure reports and small workflows using workspace context.'],
];

export default function AILab() {
  const { data: { settings }, save } = useWorkspace();
  const [action, setAction] = useState('Summarize work');
  const [prompt, setPrompt] = useState('');
  const [preview, setPreview] = useState('');
  return <>
    <Text style={s.title}>AI, agents & memory</Text>
    <Text style={s.muted}>Configuration preview only. No workspace content is sent to an AI provider and no AI actions execute.</Text>
    {features.map(([key, title, description]) => <Panel key={key} title={title}>
      <View style={s.space}><Text style={s.body}>{description}</Text>
        <Toggle label={'Enable ' + title} value={settings[key]} onChange={value => save('settings', { [key]: value })} />
      </View>
    </Panel>)}
    <Panel title="Approval and context policy">
      <View style={s.space}>
        <Toggle label="Require human approval for changes" value={settings.aiApproval !== false} onChange={aiApproval => save('settings', { aiApproval })} />
        <Toggle label="Include permitted private pages" value={settings.aiPrivatePages} onChange={aiPrivatePages => save('settings', { aiPrivatePages })} />
        <Choices label="Memory retention" value={settings.aiRetention || 'Session only'} options={['Session only', '30 days', '90 days']}
          onChange={aiRetention => save('settings', { aiRetention })} />
        <Choices label="Agent access" value={settings.aiAgentAccess || 'Suggest only'} options={['Suggest only', 'Approved changes']}
          onChange={aiAgentAccess => save('settings', { aiAgentAccess })} />
        <Choices label="Applet template" value={settings.aiApplet || 'Weekly report'} options={['Weekly report', 'Release summary', 'Triage queue']}
          onChange={aiApplet => save('settings', { aiApplet })} />
      </View>
    </Panel>
    <Choices label="Assistance preview" value={action} options={['Summarize work', 'Draft description', 'Ask workspace']} onChange={setAction} />
    <Field label="Sample prompt" value={prompt} onChange={setPrompt} multiline />
    <Button disabled={!settings.aiEnabled || !prompt.trim()} onPress={() => setPreview(action + ' is ready for a future provider connection. No response was generated.')}>Preview request</Button>
    {!!preview && <Tile title="Not executed" note={preview} />}
  </>;
}
