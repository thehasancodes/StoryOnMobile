import { StyleSheet } from 'react-native';
import { colors, fonts } from './theme';

// AddMemberModal
export const AddMemberModal = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 0, maxHeight: '92%', backgroundColor: colors.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  backdrop: { flex: 1, backgroundColor: '#1a142377' },
  sheet: { backgroundColor: colors.paper, borderWidth: 2.5, borderColor: colors.ink, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 19, paddingBottom: 30 },
  h2: { fontFamily: fonts.title, fontSize: 21, color: colors.ink, marginBottom: 6 },
  p: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginBottom: 16 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 3 },
});

// Drawer
export const Drawer = StyleSheet.create({
  flex: { flex: 1 },
  inner: { flex: 1, padding: 15, gap: 19 },
  tilt: { transform: [{ rotate: '-4deg' }] },
  crest: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  dragon: { fontSize: 24 },
  shrink: { flexShrink: 1 },
  close: { fontSize: 23, lineHeight: 26, color: colors.ink },
  profile: { marginTop: 8 },
  emoji: { fontSize: 18 },
  more: { color: '#8c8290', fontSize: 12, letterSpacing: 1 },
  overlay: { backgroundColor: '#1a142366' },
  activeText: { color: colors.ink },
  symbol: { fontSize: 17, color: colors.ink },
  group: { marginBottom: 18 },
  drawer: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#fff8e9', borderRightWidth: 3, borderColor: colors.ink },
  head: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontFamily: fonts.title, fontSize: 20, color: colors.ink },
  brandSub: { fontFamily: fonts.semi, fontSize: 10, color: colors.muted, marginTop: 2 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.lavender, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 99, paddingVertical: 5, paddingHorizontal: 10 },
  statusDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.green, borderWidth: 1, borderColor: colors.ink },
  chipText: { flexShrink: 1, fontFamily: fonts.semi, fontSize: 12, letterSpacing: 0.5, color: colors.ink },
  navLabel: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.2, color: '#8a8090', marginLeft: 9, marginBottom: 7 },
  nav: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 11, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
  navActive: { backgroundColor: colors.gold, borderColor: colors.ink },
  navText: { flexShrink: 1, fontFamily: fonts.semi, fontSize: 14, color: '#4b4350' },
  user: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 10 },
  userAvatar: { width: 34, height: 34, borderRadius: 11, borderWidth: 2, borderColor: colors.ink, backgroundColor: '#ffe2a0', alignItems: 'center', justifyContent: 'center' },
  userName: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  userSub: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted, marginTop: 2 },
});

// Header
export const Header = StyleSheet.create({
  hamburger: { gap: 4, alignItems: 'center' },
  bar: { width: 18, height: 2, borderRadius: 2, backgroundColor: colors.ink },
  tilt: { transform: [{ rotate: '-4deg' }] },
  dragon: { fontSize: 20 },
  shrink: { flexShrink: 1 },
  avatar: { fontSize: 12, fontFamily: fonts.bold },
  header: { backgroundColor: '#fff8e9', borderBottomWidth: 2.5, borderColor: colors.ink, paddingHorizontal: 14, paddingBottom: 10, paddingTop: 12, zIndex: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0 },
  crest: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontFamily: fonts.title, fontSize: 20, color: colors.ink, lineHeight: 22 },
  smallBrand: { fontSize: 18 },
  brandSub: { fontFamily: fonts.semi, fontSize: 9, color: colors.muted },
  dot: { position: 'absolute', top: 5, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.coral, borderWidth: 1, borderColor: colors.ink },
  meta: { gap: 6, flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', marginTop: 9 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, maxWidth: '100%' },
  backButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  back: { fontSize: 25, color: colors.ink },
  breadcrumb: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center' },
  crumb: { flexShrink: 1, fontFamily: fonts.semi, fontSize: 15, color: colors.ink },
  people: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10 },
  stack: { flexDirection: 'row' },
  stackItem: { minWidth: 22, minHeight: 22, borderRadius: 8, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  peopleText: { fontFamily: fonts.semi, fontSize: 12, color: colors.ink },
});

// Panel
export const Panel = StyleSheet.create({
  flex: { flex: 1 },
  panel: { padding: 13 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  title: { fontFamily: fonts.title, fontSize: 19, lineHeight: 22, color: colors.ink },
  subtitle: { fontFamily: fonts.semi, fontSize: 11, color: colors.muted, marginTop: 4, lineHeight: 14 },
  link: { fontFamily: fonts.bold, fontSize: 12, color: '#665778', paddingVertical: 9 },
});

// Toast
export const Toast = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, bottom: 18, zIndex: 30 },
  toast: { backgroundColor: colors.ink, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 15 },
  text: { color: '#fff', fontFamily: fonts.semi, fontSize: 13, textAlign: 'center' },
});

// IconButton
export const IconButton = StyleSheet.create({
  emoji: { fontSize: 18 },
  frame: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});

// NeoBox geometry depends on the requested shadow offset and corner radius.
export function boxStyles(offset, radius, borderWidth, backgroundColor, shadowColor) {
  return {
    box: { backgroundColor, borderWidth, borderColor: colors.ink, borderRadius: radius },
    margin: { marginRight: offset, marginBottom: offset },
    shadow: { ...StyleSheet.absoluteFill, top: offset, left: offset, right: -offset, bottom: -offset,
      backgroundColor: shadowColor, borderRadius: radius },
    pressedStyle: { transform: [{ translateX: offset / 2 }, { translateY: offset / 2 }] },
  };
}
