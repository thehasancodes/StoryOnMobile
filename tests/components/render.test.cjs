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
const router = { push() {}, dismissTo() {}, canGoBack: () => true, back() {}, replace() {} };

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
  if (name === 'expo-router') return { useFocusEffect() {}, useLocalSearchParams: () => params, router, Redirect: host('Redirect') };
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
const { edit, go, openItem, openPage } = require('../../src/navigation/navigation.js');
const { forms } = require('../../src/utils/editor.js');
const Section = require('../../src/app/workspaceSection.js').default;
const Home = require('../../src/app/index.js').default;
const Editor = require('../../src/app/edit/createOrEditRecord.js').default;
const Item = require('../../src/app/item/workItemDetails.js').default;
const Page = require('../../src/app/page/wikiPageDetails.js').default;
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

test('named routes pass the selected section, record and filters as search parameters', t => {
  reset();
  const push = t.mock.method(router, 'push');
  const item = workspace.data.items[1];
  const page = workspace.data.pages[0];
  go('Work items', { project: item.project });
  openItem(item.id);
  openPage(page.id);
  edit('pages', { id: page.id });
  const routes = push.mock.calls.map(call => call.arguments[0]);
  assert.deepEqual(routes, [
    { pathname: '/workspaceSection', params: { workspaceSection: 'work-items', project: item.project } },
    { pathname: '/item/workItemDetails', params: { itemId: item.id } },
    { pathname: '/page/wikiPageDetails', params: { pageId: page.id } },
    { pathname: '/edit/createOrEditRecord', params: { entityType: 'pages', id: page.id } },
  ]);
  params = routes[1].params;
  assert.ok(render(Item).includes(item.title));
  params = routes[2].params;
  assert.ok(render(Page).includes(page.title));
  params = routes[3].params;
  assert.match(render(Editor), /Edit page/);
});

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
  assert.match(html, /Guildboard/);
  assert.match(html, /Guild Sanctuary/);
  assert.match(html, /Welcome back, adventurer/);
  assert.match(html, /Enter the guildhall →/);
  assert.match(html, /guild rules and privacy policy/);
  assert.doesNotMatch(html, /Google|Password reset|Display name/);
  assert.ok(!html.includes('Immediate quests'));
});

test('registration includes a display name and password guidance before submission', () => {
  reset();
  workspace.user = null;
  stateOverrides.set('Sign in', 'Create account');
  const html = render(Home);
  assert.match(html, /Start your guild/);
  assert.match(html, /Display name/);
  assert.match(html, /12 to 128 characters/);
  assert.match(html, /Create account →/);
  assert.doesNotMatch(html, /Enter the guildhall|Open preview/);
});

test('auth notices appear above submit and Google is shown only when available', () => {
  reset();
  workspace.user = null;
  workspace.authNotice = 'Please sign in again.';
  workspace.googleAvailable = true;
  const html = render(Home);
  assert.match(html, /Please sign in again\..*Enter the guildhall →.*Continue with Google/);
});

test('signed-in profile keeps the account and logout action separate from registration', () => {
  reset();
  params = { workspaceSection: 'account' };
  const html = render(Section);
  assert.match(html, /Your account/);
  assert.match(html, /guildmaster@example.com/);
  assert.match(html, /Sign out/);
  assert.doesNotMatch(html, /Create account|Enter the guildhall/);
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

test('team distinguishes active membership from presence and supports role changes at large text sizes', t => {
  reset();
  t.mock.method(native, 'useWindowDimensions', () => ({ width: 320, height: 640, fontScale: 1.5 }));
  const presses = t.mock.method(native, 'Pressable');
  const save = t.mock.method(workspace, 'save');
  const member = workspace.data.members[0];
  member.active_quests = 1;
  params = { workspaceSection: 'team' };
  const html = render(Section);
  assert.match(html, /1 hero in your party/);
  assert.match(html, /1 active work item</);
  assert.match(html, /member · Active/);
  assert.match(html, /1 member</);
  assert.doesNotMatch(html, /online/i);
  const radios = presses.mock.calls.map(c => c.arguments[0]).filter(p => p.accessibilityRole === 'radio');
  assert.deepEqual(radios.map(r => r.accessibilityState.checked), [false, true, false]);
  radios[2].onPress();
  assert.deepEqual(save.mock.calls[0].arguments.slice(0, 3), ['members', { role: 'viewer' }, member.id]);
  workspace.data.members.push({ ...member, id: 'other', status: 'invited' });
  const multiple = render(Section);
  assert.match(multiple, /2 heroes in your party/);
  assert.match(multiple, /2 members</);
  assert.match(multiple, /member · invited/);
});

test('compact header keeps navigation controls and the drawer shows the workspace without a level', t => {
  reset();
  const Drawer = require('../../src/components/layout/Drawer.js').default;
  t.mock.method(native, 'useWindowDimensions', () => ({ width: 320, height: 640, fontScale: 2 }));
  const presses = t.mock.method(native, 'Pressable');
  const push = t.mock.method(router, 'push');
  params = { workspaceSection: 'notifications' };
  const html = render(Section);
  assert.match(html, /Guildboard/);
  assert.match(html, /Notifications/);
  const buttons = presses.mock.calls.map(c => c.arguments[0]);
  for (const label of ['Search workspace', 'New work item', 'Profile', 'View guild members, 1 member']) {
    buttons.find(button => button.accessibilityLabel === label).onPress();
  }
  assert.deepEqual(push.mock.calls.map(call => call.arguments[0].params.workspaceSection || call.arguments[0].params.entityType),
    ['search', 'items', 'account', 'team']);
  const drawer = render(() => React.createElement(Drawer, { open: true, name: 'My workspace', onClose() {} }));
  assert.match(drawer, /MY WORKSPACE/);
  assert.doesNotMatch(drawer, /LEVEL 2/);
});

test('calendar keeps the full month and date selections accessible on a narrow display', t => {
  const Calendar = require('../../src/components/planning/CalendarPanel.js').default;
  t.mock.method(native, 'useWindowDimensions', () => ({ width: 320, height: 640, fontScale: 2 }));
  const presses = t.mock.method(native, 'Pressable');
  const onSelect = t.mock.fn();
  render(() => React.createElement(Calendar, { initialDay: '2028-02-01', items: [{ due: '2028-02-29' }], onSelect }));
  const controls = presses.mock.calls.map(c => c.arguments[0]);
  const days = controls.filter(p => p.accessibilityLabel?.includes('2028'));
  assert.equal(days.length, 29);
  assert.equal(days[0].accessibilityState.selected, true);
  assert.match(days[28].accessibilityLabel, /has scheduled work/);
  days[28].onPress();
  assert.equal(onSelect.mock.calls[0].arguments[0], '2028-02-29');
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

test('Immediate quests keeps the first four open rows, completes once per tap sequence and opens View all', async t => {
  reset();
  const item = workspace.data.items[0];
  workspace.data.items.push({ ...item, id: 'WEB-9', title: 'Fifth open quest' });
  workspace.summary = summarize(workspace.data);
  const presses = t.mock.method(native, 'Pressable');
  const save = t.mock.method(workspace, 'save');
  const push = t.mock.method(router, 'push');
  render(Home);
  const controls = presses.mock.calls.map(call => call.arguments[0]);
  const rows = controls.filter(control => control.accessibilityRole === 'checkbox');
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map(row => row.accessibilityLabel.split(',')[0]), ['Fix menu 1', 'Fix menu 2', 'Fix menu 1', 'Fix menu 2']);
  await Promise.all([rows[0].onPress(), rows[0].onPress()]);
  assert.equal(save.mock.callCount(), 1);
  assert.deepEqual(save.mock.calls[0].arguments.slice(0, 3), ['items', { status: 'Done', previous: 'In Progress' }, item.id]);
  assert.equal(push.mock.callCount(), 0);
  controls.find(control => control.children?.props?.children === 'View all').onPress();
  assert.deepEqual(push.mock.calls[0].arguments[0], { pathname: '/workspaceSection', params: { workspaceSection: 'work-items' } });
});

test('Immediate quests distinguishes deadlines, blocks completion during refresh and handles a cleared list', t => {
  reset();
  const { dateKey } = require('../../src/workspace/model.js');
  const [first, second, , third, fourth] = workspace.data.items;
  first.due = dateKey(new Date());
  second.due = '2000-01-01';
  third.due = '';
  fourth.due = 'not a date';
  workspace.refreshing = true;
  workspace.summary = summarize(workspace.data);
  const presses = t.mock.method(native, 'Pressable');
  render(Home);
  const rows = presses.mock.calls.map(call => call.arguments[0]).filter(control => control.accessibilityRole === 'checkbox');
  assert.match(rows[0].accessibilityLabel, /Website Redesign, High, Due Today/);
  assert.match(rows[1].accessibilityLabel, /Overdue/);
  assert.match(rows[2].accessibilityLabel, /No deadline/);
  assert.match(rows[3].accessibilityLabel, /No deadline/);
  assert.ok(rows.every(row => row.disabled && row.accessibilityState.disabled));
  for (const item of workspace.data.items) item.status = 'Done';
  workspace.summary = summarize(workspace.data);
  const html = render(Home);
  assert.match(html, /No open quests to show/);
  assert.doesNotMatch(html, /Tap a quest to complete it/);
});

test('dashboard and planning use server metrics without item-level links', () => {
  reset();
  workspace.data.cycles = [{ id: 'c', name: 'Sprint', status: 'Current', progress: 75, completed: 9, total: 12, dates: 'Dec 01 - Dec 15' }];
  workspace.data.members[0].active_quests = 6;
  const home = render(Home);
  for (const value of ['Recently created work', '75%', '9 completed', '3 remaining', 'Create work item', 'Manage']) assert.ok(home.includes(value), value);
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

test('all builds require a valid API origin', async t => {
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
  assert.match(render(load(false, '')), /Connect to StoryOn/);
  assert.match(render(load(false, 'https://your-storyon-api.example')), /Connect to StoryOn/);
  assert.match(render(load(false, 'http://api.storyon.net')), /Connect to StoryOn/);
  assert.match(render(load(true, 'bad-url')), /Connect to StoryOn/);
  assert.equal(load(true, 'https://example.invalid')({}).props.service.remote, true);
  assert.match(render(load(true, '')), /Connect to StoryOn/);
});

test('installed Router resolves all four historical route patterns to named screens on both native platforms', () => {
  const { getRoutes } = require('expo-router/build/getRoutes');
  const { plugins } = require('../../app.json').expo;
  const { rewrites } = plugins.find(plugin => plugin[0] === 'expo-router')[1];
  const root = path.join(sourceRoot, 'app');
  const keys = fs.readdirSync(root, { recursive: true }).filter(file => file.endsWith('.js'))
    .map(file => './' + file.split(path.sep).join('/'));
  const context = Object.assign(file => ({ default: file }), { keys: () => keys.slice() });
  for (const platform of ['android', 'ios']) {
    const { children } = getRoutes(context, { platform, rewrites, preserveRedirectAndRewrites: true,
      ignoreEntryPoints: true, skipGenerated: true });
    for (const [route, destination] of [['[workspaceSection]', 'workspaceSection'], ['edit/[entityType]', 'edit/createOrEditRecord'],
      ['item/[itemId]', 'item/workItemDetails'], ['page/[pageId]', 'page/wikiPageDetails']]) {
      assert.ok(children.some(node => node.route === destination && node.type === 'route'));
      const legacy = children.find(node => node.route === route);
      assert.equal(legacy.type, 'rewrite');
      assert.equal(legacy.dynamic[0].name, route.match(/\[(\w+)\]/)[1]);
      assert.equal(legacy.loadRoute().default, './' + destination + '.js');
    }
  }
});

test('large Team and Pages own pull refresh, campaigns scroll horizontally', t => {
  reset();
  const lists = t.mock.method(native, 'FlatList');
  workspace.data.members = Array.from({ length: 20 }, (_, i) => ({ ...workspace.data.members[0], id: String(i) }));
  for (const section of ['team', 'pages']) {
    params = { workspaceSection: section };
    render(Section);
    assert.equal(typeof lists.mock.calls.at(-1).arguments[0].onRefresh, 'function');
  }
  render(Home);
  assert.equal(lists.mock.calls.at(-1).arguments[0].horizontal, true);
});

test('failed Markdown links report a generic message without the URL', async t => {
  reset();
  const links = t.mock.method(native, 'Text');
  const alert = t.mock.method(native.Alert, 'alert');
  t.mock.method(native.Linking, 'openURL', async () => { throw Error('denied'); });
  const page = workspace.data.pages[0];
  page.preview = '[Visit](https://example.invalid/private)';
  params = { pageId: page.id };
  render(Page);
  await links.mock.calls.map(c => c.arguments[0]).find(p => p.accessibilityRole === 'link').onPress();
  assert.deepEqual(alert.mock.calls[0].arguments, ['Could not open link']);
});
