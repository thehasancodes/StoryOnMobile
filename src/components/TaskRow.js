import { TaskRow as styles } from '../styles/dashboard';
import React from 'react';
import { View, Text, Pressable } from 'react-native';

import { priorityBg } from '../styles/theme';

export default function TaskRow({ task, onToggle = undefined, onOpen = undefined, compact = false }) {
  return (
    <Pressable onPress={onOpen || onToggle} accessibilityRole={onOpen ? "button" : "checkbox"}
      accessibilityState={onOpen ? undefined : { checked: task.done }} style={[styles.row, compact && styles.compact]}>
      {onOpen ? <Text style={styles.type}>{task.type === "Bug" ? "🐞" : task.type === "Story" ? "✦" : "◆"}</Text> :
        <View style={[styles.box, task.done && styles.checked]}>
          {task.done && <Text style={styles.check}>✓</Text>}
        </View>}
      <View style={styles.flex}>
        <Text style={[styles.title, task.done && styles.done]}>{task.title}</Text>
        <Text style={styles.meta}>{onOpen ? [task.id, task.status, task.assignee].join(" · ") : task.meta}</Text>
        {onOpen && !compact && <Text style={styles.meta}>{task.meta}</Text>}
      </View>
      <View style={[styles.badge, { backgroundColor: priorityBg[task.tone] }]}>
        <Text style={styles.badgeText}>{task.priority}</Text>
      </View>
    </Pressable>
  );
}
