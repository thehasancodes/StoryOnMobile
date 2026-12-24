import { StyleSheet } from 'react-native';
import { colors, fonts } from './theme';

// CalendarPanel
export const CalendarPanel = StyleSheet.create({
  arrow: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 22, lineHeight: 24, color: colors.ink },
  container: { padding: 13 },
  controls: { flexDirection: 'row', gap: 7 },
  todayText: { color: colors.white, fontFamily: fonts.bold },
  heading: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 7 },
  month: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 22, color: colors.ink },
  gridContent: { flexGrow: 1 },
  grid: { flexGrow: 1, flexBasis: 0, flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, padding: 1.5, alignItems: 'center' },
  dow: { fontFamily: fonts.bold, fontSize: 10, color: colors.muted, paddingTop: 2, paddingBottom: 4 },
  marker: { position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 5, backgroundColor: colors.coral },
  day: { width: '100%', minHeight: 44, paddingVertical: 9, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1.5, borderColor: 'transparent' },
  dayText: { fontFamily: fonts.semi, fontSize: 13, color: '#332b3b' },
  today: { backgroundColor: '#292132', borderColor: '#292132' },
  selected: { borderColor: '#bb8cf5', borderWidth: 2 },
});

// MembersPanel
export const MembersPanel = StyleSheet.create({
  emoji: { fontSize: 30 },
  info: { flex: 1, minWidth: 0, gap: 3 },
  identity: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingVertical: 9, paddingHorizontal: 10 },
  buttonText: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  list: { gap: 12 },
  card: { gap: 15, padding: 18, borderWidth: 2, borderColor: colors.ink, borderRadius: 22, backgroundColor: colors.white },
  topRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  avatar: { width: 52, height: 52, borderRadius: 13, borderWidth: 1.5, borderColor: colors.ink, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  status: { position: 'absolute', bottom: -5, right: -5, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.green },
  name: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  workBadge: { maxWidth: '100%', borderWidth: 1, borderColor: '#ddcbb2', backgroundColor: '#fff3e2', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 10 },
  workText: { fontFamily: fonts.regular, fontSize: 13, color: '#715034' },
  roleSection: { gap: 6 },
  roleLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  removeButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', padding: 8 },
  removeText: { fontFamily: fonts.semi, fontSize: 15, color: colors.ink },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  role: { flexGrow: 1, flexShrink: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: '#ddcbb2', backgroundColor: colors.white },
  selectedRole: { backgroundColor: '#45dc9e', borderWidth: 2, borderColor: colors.ink },
  roleText: { fontFamily: fonts.semi, fontSize: 15, color: colors.ink },
});

// ProjectCard
export const ProjectCard = StyleSheet.create({
  emoji: { fontSize: 16 },
  avatars: { flexDirection: 'row' },
  miniEmoji: { fontSize: 12 },
  card: { padding: 12 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  icon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  count: { paddingVertical: 3, paddingHorizontal: 6, borderWidth: 1, borderColor: colors.ink, borderRadius: 99, backgroundColor: '#f1e9d9' },
  countText: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 9, marginBottom: 4 },
  desc: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginBottom: 13 },
  progressLabel: { flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  small: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  track: { height: 9, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 99, backgroundColor: '#eee7dc', overflow: 'hidden' },
  fill: { height: '100%', borderRightWidth: 1.5, borderColor: colors.ink, borderRadius: 99 },
  footer: { flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 9 },
  footText: { fontFamily: fonts.semi, fontSize: 11, color: colors.muted },
  mini: { width: 22, height: 22, borderRadius: 7, borderWidth: 1, borderColor: colors.ink, backgroundColor: '#ffe2a0', alignItems: 'center', justifyContent: 'center' },
});

// StatsRow
export const StatsRow = StyleSheet.create({
  flex: { flex: 1 },
  emoji: { fontSize: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { flexGrow: 1, flexBasis: 145, minWidth: 0 },
  card: { minHeight: 94, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  label: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.3, color: colors.ink, opacity: 0.78 },
  number: { fontFamily: fonts.bold, fontSize: 27, color: colors.ink, marginTop: 4 },
  note: { fontFamily: fonts.semi, fontSize: 10, color: colors.ink, opacity: 0.75 },
  icon: { width: 33, height: 33, alignItems: 'center', justifyContent: 'center' },
});

// TaskRow
export const TaskRow = StyleSheet.create({
  flex: { flex: 1 },
  row: { minHeight: 61, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 8, borderWidth: 1.5, borderColor: colors.line, borderRadius: 11, backgroundColor: colors.cream },
  compact: { minHeight: 46, paddingVertical: 5 },
  type: { fontSize: 18 },
  title: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 16, color: colors.ink },
  done: { color: colors.muted, textDecorationLine: 'line-through' },
  meta: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginTop: 3 },
  badge: { paddingVertical: 4, paddingHorizontal: 6, borderWidth: 1, borderColor: colors.ink, borderRadius: 6 },
  badgeText: { fontFamily: fonts.bold, fontSize: 9, color: colors.ink },
});

// Welcome
export const Welcome = StyleSheet.create({
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: colors.ink },
  h1: { fontFamily: fonts.title, fontSize: 27, lineHeight: 30, marginTop: 7, marginBottom: 6, color: colors.ink },
  p: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.muted },
});

// QuestsPanel
export const QuestsPanel = StyleSheet.create({
  list: { gap: 9 },
  row: { minHeight: 72, paddingHorizontal: 11, paddingVertical: 12, gap: 12, borderRadius: 13 },
  pressed: { borderColor: colors.ink, backgroundColor: colors.paper },
  disabled: { opacity: 0.6 },
  box: {
    width: 25, height: 25, borderRadius: 7, borderWidth: 2, borderColor: colors.ink,
    backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center',
  },
  saving: { backgroundColor: colors.mint },
  title: { fontFamily: fonts.semi, fontSize: 15, lineHeight: 19, color: colors.ink },
  details: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7, marginTop: 6 },
  badge: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 7, maxWidth: '100%' },
  priority: { fontFamily: fonts.semi, fontSize: 12, color: colors.ink },
  meta: { flexGrow: 1, flexBasis: 112, fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: colors.muted },
  today: { fontFamily: fonts.semi, color: colors.ink },
  overdue: { fontFamily: fonts.semi, color: '#a52131' },
  empty: {
    backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line, borderRadius: 13,
    padding: 18, textAlign: 'center', fontFamily: fonts.medium, fontSize: 14, color: colors.muted,
  },
});

// CampaignsPanel
export const CampaignsPanel = StyleSheet.create({
  list: { gap: 10, paddingRight: 8 },
});
