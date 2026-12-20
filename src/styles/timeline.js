import { StyleSheet } from 'react-native';
import { colors } from './theme';

export const timeline = StyleSheet.create({
  canvas: { paddingVertical: 8 },
  axis: { height: 30, borderBottomWidth: 1, borderBottomColor: colors.ink },
  tick: { position: 'absolute', top: 0, width: 100 },
  row: { gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  caption: { width: 280, gap: 5 },
  track: { height: 32, backgroundColor: colors.paper },
  gridline: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: colors.line },
  bar: { position: 'absolute', top: 6, height: 20, borderWidth: 1, borderColor: colors.ink, backgroundColor: colors.mint, borderRadius: 4 },
});
