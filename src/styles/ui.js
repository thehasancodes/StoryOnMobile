import { StyleSheet } from 'react-native';
import { colors as c, fonts as f } from './theme';

// Shared page spacing, typography and controls. Dashboard cards live in dashboard.js.
// The outer wrapper leaves clearance for NeoBox's hard shadow on both platforms.
const border = { borderColor: c.ink, borderWidth: 1.8, borderRadius: 11 };
export const ui = StyleSheet.create({
  shell: { flex: 1, backgroundColor: c.canvas },
  flex: { flex: 1, minWidth: 0 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14, padding: 20 },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 15, paddingTop: 17, paddingBottom: 46, gap: 17 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  space: { gap: 10 },
  tight: { gap: 5 },
  between: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { fontFamily: f.title, fontSize: 27, color: c.ink, flexShrink: 1 },
  heading: { fontFamily: f.semi, fontSize: 17, color: c.ink },
  label: { fontFamily: f.semi, fontSize: 14, color: c.ink },
  body: { fontFamily: f.regular, fontSize: 15, lineHeight: 21, color: c.ink },
  muted: { fontFamily: f.medium, fontSize: 13, color: c.muted },
  tag: { fontFamily: f.bold, fontSize: 11, color: c.muted, letterSpacing: 0.6 },
  error: { fontFamily: f.medium, fontSize: 14, color: '#a52131' },
  // Forms, buttons and selectable chips
  button: { paddingVertical: 10, paddingHorizontal: 13, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  input: { ...border, paddingHorizontal: 11, paddingVertical: 10, minHeight: 46, fontFamily: f.regular, fontSize: 15, backgroundColor: c.white, color: c.ink },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  chip: { ...border, paddingVertical: 9, paddingHorizontal: 11, minHeight: 40, justifyContent: 'center', backgroundColor: c.cream, borderColor: c.line },
  selected: { borderColor: c.ink, backgroundColor: c.mint },
  pressed: { opacity: 0.62 },
  // Lists, board columns and charts
  tile: { ...border, padding: 12, backgroundColor: c.cream, borderColor: c.line, gap: 6 },
  lane: { width: 265, gap: 10, padding: 10, borderRadius: 15, borderWidth: 2, borderColor: c.ink, backgroundColor: c.paper },
  lanes: { gap: 12, alignItems: 'flex-start', paddingBottom: 8 },
  track: { borderRadius: 8, backgroundColor: c.line, height: 10, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 8 },
});
