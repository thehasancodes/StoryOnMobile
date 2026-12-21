// Render smoke checks use lightweight native mocks. Device gestures/animations remain device checks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { transformSync } = require('@babel/core');
const jsx = require('@babel/plugin-transform-react-jsx');
const commonjs = require('@babel/plugin-transform-modules-commonjs');
const sourceRoot = path.resolve(__dirname, '../src') + path.sep;
const originalLoader = Module._load;
const originalExtension = Module._extensions['.js'];
let params = {};
let workspace;
let stateOverrides = new Map();

function host(name) {
  return function NativeMock({ children }) { return React.createElement('div', { 'data-native': name }, children); };
}
class AnimatedValue {
  setValue() {}
  interpolate() { return 0; }
}
const animation = () => ({ start() {}, stop() {} });
const native = {
  View: host('View'), Text: host('Text'), Pressable: host('Pressable'), ScrollView: host('ScrollView'),
  KeyboardAvoidingView: host('KeyboardAvoidingView'), ActivityIndicator: host('ActivityIndicator'),
  TextInput: host('TextInput'), Switch: host('Switch'), Image: host('Image'),
  Modal: ({ visible = true, children }) => visible ? children : null,
  FlatList: ({ data, renderItem, ListHeaderComponent, ListEmptyComponent }) => React.createElement(React.Fragment, null,
    ListHeaderComponent, data.length ? data.map((item, index) => React.createElement(React.Fragment, { key: index }, renderItem({ item, index }))) : ListEmptyComponent),
  Animated: { Value: AnimatedValue, View: host('AnimatedView'), parallel: animation, timing: animation, sequence: animation, delay: animation, spring: animation },
  StyleSheet: { create: value => value, absoluteFill: {}, absoluteFillObject: {} },
  useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1, scale: 1 }),
  Dimensions: { get: () => ({ width: 390, height: 844 }) }, Platform: { OS: 'android', select: options => options.android || options.default },
  Share: { share: async () => ({ action: 'sharedAction' }) }, Linking: { openURL: async () => {} }, Alert: { alert() {} },
};
const react = { ...React, useState: initial => {
  const value = typeof initial === 'function' ? initial() : initial;
  return React.useState(stateOverrides.has(value) ? stateOverrides.get(value) : value);
} };
Module._load = function (name, parent, isMain) {
  if (name === 'react') return react;
  if (name === 'react-native') return native;
  if (/\/Workspace(?:\.js)?$/.test(name.replaceAll('\\', '/'))) return { useWorkspace: () => workspace };
  if (name === 'expo-router') return { useLocalSearchParams: () => params, router: { push() {}, navigate() {}, dismissTo() {}, canGoBack: () => true, back() {}, replace() {} }, Redirect: host('Redirect') };
  if (name === 'react-native-safe-area-context') return { SafeAreaView: host('SafeAreaView'), useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) };
  if (name === 'expo-clipboard') return { setStringAsync: async () => true };
  if (name === 'expo-sharing') return { isAvailableAsync: async () => true, shareAsync: async () => {} };
  if (name === 'expo-file-system') return { File: class {}, Paths: { cache: '' } };
  if (name === 'expo-document-picker') return { getDocumentAsync: async () => ({ canceled: true }) };
  return originalLoader.call(this, name, parent, isMain);
};
Module._extensions['.js'] = function (module, filename) {
  if (!filename.startsWith(sourceRoot)) return originalExtension(module, filename);
  const { code } = transformSync(fs.readFileSync(filename, 'utf8'), {
    filename, babelrc: false, configFile: false, plugins: [[jsx, { runtime: 'automatic' }], commonjs],
  });
  module._compile(code, filename);
};

const { demoWorkspace } = require('../src/data.js');
const { migrateWorkspace } = require('../src/services/workspaceStorage.js');
const { summarize } = require('../src/model.js');
const { sections, slug } = require('../src/menu.js');
const { forms } = require('../src/editor.js');
const Section = require('../src/app/[section].js').default;
const Home = require('../src/app/index.js').default;
const Editor = require('../src/app/edit/[kind].js').default;
const Item = require('../src/app/item/[id].js').default;
const Page = require('../src/app/page/[id].js').default;

function reset() {
  const data = migrateWorkspace(demoWorkspace());
  workspace = { user: { display_name: 'Guildmaster', email: 'guildmaster@example.com' }, authenticate: async () => {}, signOut: async () => {}, data, summary: summarize(data), save: async () => true, remove: async () => true, notify() {} };
  params = {}; stateOverrides = new Map();
}
function render(Component) {
  const html = renderToStaticMarkup(React.createElement(Component));
  assert.ok(html.length > 0);
  assert.ok(!html.includes('data-native="Redirect"'), 'Known destination must not fall back to a redirect');
  return html;
}

test('all 14 destinations and additional item/page/search routes render', () => {
  reset();
  for (const name of sections) {
    params = { section: slug(name) };
    assert.doesNotThrow(() => render(name === 'Home' ? Home : Section), name);
  }
  params = { section: 'search' }; render(Section);
  params = { id: workspace.data.items[0].id }; render(Item);
  params = { id: workspace.data.pages[0].id }; render(Page);
});

test('all shared editor kinds render new and existing forms', () => {
  reset();
  for (const kind of Object.keys(forms)) {
    params = { kind }; assert.doesNotThrow(() => render(Editor), 'new ' + kind);
    if (kind === 'pages') { params = { kind, id: workspace.data[kind][0]?.id }; render(Editor); }
  }
});

test('removed destinations redirect instead of exposing obsolete screens', () => {
  reset();
  for (const section of ['Releases', 'Roadmap', 'Time tracking', 'Integrations', 'Integration settings',
    'Imports & exports', 'Workflows', 'Automations', 'Saved views', 'Audit log', 'Onboarding',
    'Workspace', 'Roles & permissions', 'Custom fields', 'Recurring work', 'Publishing', 'AI lab',
    'Desk', 'Admin settings', 'UI states', 'Settings']) {
    params = { section: slug(section) };
    assert.ok(renderToStaticMarkup(React.createElement(Section)).includes('data-native="Redirect"'), section);
  }
});

test('removed editors and unsupported update routes cannot expose a form', () => {
  reset();
  for (const kind of ['releases', 'roles', 'fields', 'recurring', 'automations', 'desk', 'teamspaces']) {
    params = { kind }; assert.ok(render(Editor).includes('Record unavailable'));
  }
  for (const kind of ['projects', 'modules', 'milestones', 'initiatives']) {
    params = { kind, id: workspace.data[kind][0].id };
    assert.ok(render(Editor).includes('Record unavailable'));
  }
});

test('signed-out preview gates workspace routes behind the account form', () => {
  reset(); workspace.user = null;
  const html = render(Home);
  assert.ok(html.includes('Welcome to StoryOn'));
  assert.ok(html.includes('Google sign-in unavailable'));
  assert.ok(!html.includes('Immediate quests'));
});

test('item and page details do not expose removed publishing or attachment features', () => {
  reset(); params = { id: workspace.data.items[0].id };
  const item = render(Item);
  assert.ok(item.includes('Delete work item'));
  assert.ok(!item.includes('Attachments'));
  workspace.data.pages[0].published = true;
  workspace.data.pages[0].allowComments = true;
  params = { id: workspace.data.pages[0].id };
  const page = render(Page);
  assert.ok(!page.includes('Preview comments'));
  assert.ok(!page.includes('public URL'));
});

test('empty collections render on every destination', () => {
  reset();
  for (const [key, value] of Object.entries(workspace.data)) if (Array.isArray(value)) workspace.data[key] = [];
  workspace.summary = summarize(workspace.data);
  for (const name of sections) {
    params = { section: slug(name) };
    assert.doesNotThrow(() => render(name === 'Home' ? Home : Section), name);
  }
});
