import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { TaskRow as styles, QuestsPanel as quests } from '../../styles/dashboard';
import { colors, priorityBg } from '../../styles/theme';
import { validDate } from '../../utils/planningDates';

export function QuestRow({ task, today, onComplete, disabled, saving }) {
  const due = validDate(task.due) ? task.due : '';
  const overdue = due && due < today;
  const deadline = due ? (overdue ? 'Overdue · ' : 'Due ') + task.deadline : 'No deadline';
  const priority = task.priority || 'No priority';
  return (
    <Pressable onPress={onComplete} disabled={disabled} accessibilityRole="checkbox"
      accessibilityLabel={[task.title, task.projectName, priority, deadline].filter(Boolean).join(', ')}
      accessibilityHint="Marks this quest as completed"
      accessibilityState={{ checked: false, disabled, busy: saving }}
      style={({ pressed }) => [styles.row, quests.row, pressed && quests.pressed, disabled && !saving && quests.disabled]}>
      <View style={[quests.box, saving && quests.saving]}>
        {saving && <ActivityIndicator size="small" color={colors.ink} />}
      </View>
      <View style={styles.flex}>
        <Text style={quests.title}>{task.title}</Text>
        <View style={quests.details}>
          <View style={[quests.badge, { backgroundColor: priorityBg[task.tone] ?? colors.line }]}>
            <Text style={quests.priority}>{priority}</Text>
          </View>
          <Text style={quests.meta}>
            {task.projectName ? task.projectName + ' · ' : ''}
            <Text style={overdue ? quests.overdue : due === today && quests.today}>{deadline}</Text>
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function TaskRow({ task, onOpen, compact = false }) {
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" style={[styles.row, compact && styles.compact]}>
      <Text style={styles.type}>{task.type === 'Bug' ? '🐞' : task.type === 'Story' ? '✦' : '◆'}</Text>
      <View style={styles.flex}>
        <Text style={[styles.title, task.done && styles.done]}>{task.title}</Text>
        <Text style={styles.meta}>{[task.id, task.type, task.status, task.assignee].filter(Boolean).join(' · ')}</Text>
        {!compact && <Text style={styles.meta}>{[task.projectKey, task.meta].filter(Boolean).join(' · ')}</Text>}
        {!!task.labels?.length && <Text style={styles.meta}>{task.labels.join(' · ')}</Text>}
      </View>
      <View style={[styles.badge, { backgroundColor: priorityBg[task.tone] }]}>
        <Text style={styles.badgeText}>{task.priority}</Text>
      </View>
    </Pressable>
  );
}
