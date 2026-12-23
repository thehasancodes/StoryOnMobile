import { Alert } from 'react-native';
import { useWorkspace } from '../../workspace/Workspace';
import { colors } from '../../styles/theme';
import { Button } from './Controls';

export default function DeleteButton({ resource, record, onDeleted = undefined }) {
  const { canManage, remove } = useWorkspace();
  if (!canManage) return null;
  const project = resource === 'projects';
  const label = project ? 'Delete project' : 'Delete work item';
  const name = project ? record.name : record.id;
  const warning = project
    ? 'Its work items, cycles, modules and milestones will also be deleted. This cannot be undone.'
    : 'This cannot be undone.';
  function confirm() {
    Alert.alert(label + '?', 'Delete ' + name + '? ' + warning, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        if (await remove(resource, record.id)) onDeleted?.();
      } },
    ]);
  }
  return <Button color={colors.peach} accessibilityLabel={label + ' ' + name} onPress={confirm}>{label}</Button>;
}
