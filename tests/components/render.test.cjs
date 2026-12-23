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
const sourceRoot = path.resolve(__dirname, '../../src') + path.sep;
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
  if (name === 'expo-linking') return native.Linking;
  if (/\/Workspace(?:\.js)?$/.test(name.replaceAll('\\', '/'))) return { useWorkspace: () => workspace };
  if (name === 'expo-router') return { useLocalSearchParams: () => params, router: { push() {}, navigate() {}, dismissTo() {}, canGoBack: () => true, back() {}, replace() {} }, Redirect: host('Redirect') };
  if (name === 'react-native-safe-area-context') return { SafeAreaView: host('SafeAreaView'), useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) };
  return originalLoader.call(this, name, parent, isMain);
};
Module._extensions['.js'] = function (module, filename) {
  if (!filename.startsWith(sourceRoot)) return originalExtension(module, filename);
  const { code } = transformSync(fs.readFileSync(filename, 'utf8'), {
    filename, babelrc: false, configFile: false, plugins: [[jsx, { runtime: 'automatic' }], commonjs],
  });
  module._compile(code, filename);
};

const { workspaceFixture } = require('../fixtures/workspace.js');
const { summarize } = require('../../src/workspace/model.js');
const { sections, slug } = require('../../src/navigation/menu.js');
const { forms } = require('../../src/utils/editor.js');
const Section = require('../../src/app/[workspaceSection].js').default;
const Home = require('../../src/app/index.js').default;
const Editor = require('../../src/app/edit/[entityType].js').default;
const Item = require('../../src/app/item/[itemId].js').default;
const Page = require('../../src/app/page/[pageId].js').default;
const { WorkspaceProvider } = originalLoader.call(Module, '../../src/workspace/Workspace.js', module, false);

test('missing services gate routes behind API setup and never render a demo account', () => {
  const html = renderToStaticMarkup(React.createElement(WorkspaceProvider, { service: null, accountService: null }, 'Private route'));
  assert.match(html, /EXPO_PUBLIC_API_ORIGIN/);
  assert.doesNotMatch(html, /Private route|Guildmaster|preview/i);
});

function reset() {
  const data = workspaceFixture();
  workspace = { canManage: true, user: { id: 'me', display_name: 'Guildmaster', email: 'guildmaster@example.com' }, authenticate: async () => {}, signOut: async () => {}, data, summary: summarize(data), save: async () => true, remove: async () => true, notify() {} };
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
    params = { workspaceSection: slug(name) };
    assert.doesNotThrow(() => render(name === 'Home' ? Home : Section), name);
  }
  params = { workspaceSection: 'search' }; render(Section);
  params = { itemId: workspace.data.items[0].id }; render(Item);
  params = { pageId: workspace.data.pages[0].id }; render(Page);
});

test('all shared editor kinds render new and existing forms', () => {
  reset();
  for (const kind of Object.keys(forms)) {
    params = { entityType: kind }; assert.doesNotThrow(() => render(Editor), 'new ' + kind);
    if (kind === 'pages') { params = { entityType: kind, id: workspace.data[kind][0]?.id }; render(Editor); }
  }
});

test('removed destinations redirect instead of exposing obsolete screens', () => {
  reset();
  for (const section of ['Releases', 'Roadmap', 'Time tracking', 'Integrations', 'Integration settings',
    'Imports & exports', 'Workflows', 'Automations', 'Saved views', 'Audit log', 'Onboarding',
    'Workspace', 'Roles & permissions', 'Custom fields', 'Recurring work', 'Publishing', 'AI lab',
    'Desk', 'Admin settings', 'UI states', 'Settings']) {
    params = { workspaceSection: slug(section) };
    assert.ok(renderToStaticMarkup(React.createElement(Section)).includes('data-native="Redirect"'), section);
  }
});

test('removed editors and unsupported update routes cannot expose a form', () => {
  reset();
  for (const kind of ['releases', 'roles', 'fields', 'recurring', 'automations', 'desk', 'teamspaces']) {
    params = { entityType: kind }; assert.ok(render(Editor).includes('Record unavailable'));
  }
  for (const kind of ['projects', 'modules', 'milestones', 'initiatives']) {
    params = { entityType: kind, id: workspace.data[kind][0].id };
    assert.ok(render(Editor).includes('Record unavailable'));
  }
});

test('signed-out session gates workspace routes behind the account form', () => {
  reset(); workspace.user = null;
  const html = render(Home);
  assert.ok(html.includes('Welcome to StoryOn'));
  assert.ok(html.includes('Google sign-in unavailable'));
  assert.ok(!html.includes('Immediate quests'));
});

test('item and page details do not expose removed publishing or attachment features', () => {
  reset(); params = { itemId: workspace.data.items[0].id };
  const item = render(Item);
  assert.ok(item.includes('Delete work item'));
  assert.ok(!item.includes('Attachments'));
  workspace.data.pages[0].published = true;
  workspace.data.pages[0].allowComments = true;
  params = { pageId: workspace.data.pages[0].id };
  const page = render(Page);
  assert.ok(!page.includes('Preview comments'));
  assert.ok(!page.includes('public URL'));
});

test('empty collections render on every destination', () => {
  reset();
  for (const [key, value] of Object.entries(workspace.data)) if (Array.isArray(value)) workspace.data[key] = [];
  workspace.summary = summarize(workspace.data);
  for (const name of sections) {
    params = { workspaceSection: slug(name) };
    assert.doesNotThrow(() => render(name === 'Home' ? Home : Section), name);
  }
});

test('project, board, item and member controls follow the current workspace role', () => {
  reset();
  for (const authorized of [false, true]) {
    workspace.canManage = authorized;
    params = { workspaceSection: 'projects' };
    assert.equal(render(Section).includes('Delete project'), authorized);
    params = { workspaceSection: 'board' };
    const board = render(Section);
    assert.equal(board.includes('Delete work item'), authorized);
    assert.ok(board.includes('Drag') && board.includes('Move'));
    params = { itemId: workspace.data.items[0].id };
    assert.equal(render(Item).includes('Delete work item'), authorized);
    params = { workspaceSection: 'team' };
    const team = render(Section);
    for (const control of ['Add member', 'Remove', 'Role']) assert.equal(team.includes(control), authorized);
  }
});

test('dashboard and planning use server metrics without item-level links', () => {
  reset();
  workspace.data.cycles = [{ id: 'c', name: 'Sprint', status: 'Current', progress: 75, completed: 9, total: 12, dates: 'Dec 01 - Dec 15' }];
  workspace.data.members[0].active_quests = 6;
  const home = render(Home);
  for (const value of ['Latest activity', '75%', '9 completed', '3 remaining', 'Create work item', 'Manage']) assert.ok(home.includes(value), value);
  assert.ok(!home.includes('Remove') && !home.includes('Add member'));
  params = { workspaceSection: 'team' };
  assert.match(render(Section), /6 active work items/);
  params = { workspaceSection: 'cycles' };
  const cycles = render(Section);
  assert.match(cycles, /Dec 01 - Dec 15/);
  assert.doesNotMatch(cycles, /Confirm dates|Set dates|Current cycle scope/);
  params = { workspaceSection: 'initiatives' };
  assert.match(render(Section), /3 projects/);
  params = { workspaceSection: 'calendar' };
  assert.match(render(Section), /Upcoming work/);
  workspace.data.cycles = [];
  assert.match(render(Home), /No active cycle/);
});

test('only development builds without an API origin open an interactive preview', async t => {
  const filename = require.resolve('../../src/workspace/Workspace.js');
  const original = require.cache[filename];
  const origin = process.env.EXPO_PUBLIC_API_ORIGIN;
  const dev = globalThis.__DEV__;
  t.after(() => {
    require.cache[filename] = original;
    if (origin === undefined) delete process.env.EXPO_PUBLIC_API_ORIGIN;
    else process.env.EXPO_PUBLIC_API_ORIGIN = origin;
    if (dev === undefined) delete globalThis.__DEV__;
    else globalThis.__DEV__ = dev;
  });
  function load(development, url) {
    globalThis.__DEV__ = development;
    process.env.EXPO_PUBLIC_API_ORIGIN = url;
    delete require.cache[filename];
    return originalLoader.call(Module, '../../src/workspace/Workspace.js', module, false).WorkspaceProvider;
  }
  const previewFiles = () => Object.keys(require.cache).filter(pathname =>
    pathname.startsWith(path.join(sourceRoot, 'services', 'preview') + path.sep));
  assert.match(render(load(false, '')), /Connect to StoryOn/);
  assert.match(render(load(true, 'bad-url')), /Connect to StoryOn/);
  assert.equal(load(true, 'https://example.invalid')({}).props.service.remote, true);
  assert.deepEqual(previewFiles(), [], 'Live and unconfigured release builds must not import the preview');
  const { service, accountService } = load(true, '')({}).props;
  assert.ok(previewFiles().length);
  assert.equal(service.remote, false);
  const user = await accountService.getCurrentUser();
  const data = await service.loadWorkspace();
  reset();
  workspace = { ...workspace, user, data, summary: summarize(data), remote: false, preview: service.preview };
  assert.match(render(Home), /LOCAL PREVIEW/);
  params = { workspaceSection: 'team' };
  assert.match(render(Section), /Add a sample member/);
  params = { workspaceSection: 'account' };
  assert.match(render(Section), /Sample changes reset/);
  const item = data.items.find(row => row.status !== 'Done');
  const changed = await service.commit(data, { resource: 'items', id: item.id, values: { status: 'Done' } });
  assert.equal(changed.analytics.completed, data.analytics.completed + 1);
  assert.equal(await service.loadWorkspace(), changed);
  assert.equal((await load(true, '')({}).props.service.loadWorkspace()).analytics.completed, data.analytics.completed);
  await accountService.signOut();
  workspace.user = null;
  assert.match(render(Home), /Open preview/);
  assert.doesNotMatch(render(Home), /Password/);
});
