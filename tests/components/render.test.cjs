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
const focus = { useFocusEffect() {} };
const router = { push() {}, dismissTo() {}, canGoBack: () => true, back() {}, replace() {} };

function host(name) {
  return function NativeMock({ children }) { return React.createElement('div', { 'data-native': name }, children); };
}
class AnimatedValue {
  setValue() {}
  stopAnimation() {}
  interpolate() { return 0; }
}
const animation = () => ({ start() {}, stop() {} });
const native = {
  AppState: { addEventListener: () => ({ remove() {} }) }, Keyboard: { dismiss() {} },
  View: host('View'), Text: host('Text'), Pressable: host('Pressable'), ScrollView: host('ScrollView'),
  KeyboardAvoidingView: host('KeyboardAvoidingView'), ActivityIndicator: host('ActivityIndicator'),
  TextInput: host('TextInput'), Switch: host('Switch'), Image: host('Image'),
  Modal: ({ visible = true, children }) => visible ? children : null,
  FlatList: ({ data, renderItem, ListHeaderComponent, ListEmptyComponent, ListFooterComponent }) => React.createElement(React.Fragment, null,
    ListHeaderComponent, data.length ? data.map((item, index) => React.createElement(React.Fragment, { key: index }, renderItem({ item, index }))) : ListEmptyComponent, ListFooterComponent),
  Animated: { Value: AnimatedValue, View: host('AnimatedView'), parallel: animation, timing: animation, sequence: animation, delay: animation, spring: animation },
  StyleSheet: { create: value => value, absoluteFill: {}, absoluteFillObject: {} },
  useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1, scale: 1 }),
  Dimensions: { get: () => ({ width: 390, height: 844 }) }, Platform: { OS: 'android', select: options => options.android || options.default },
  Share: { share: async () => ({ action: 'sharedAction' }) }, Linking: { openURL: async () => {} }, Alert: { alert() {} },
};
const react = { ...React, __esModule: true, default: React, useState: initial => {
  const value = typeof initial === 'function' ? initial() : initial;
  return React.useState(stateOverrides.has(value) ? stateOverrides.get(value) : value);
} };
Module._load = function (name, parent, isMain) {
  if (name === 'react') return react;
  if (name === 'react-native') return native;
  if (name === 'expo-linking') return native.Linking;
  if (/\/Workspace(?:\.js)?$/.test(name.replaceAll('\\', '/'))) return { useWorkspace: () => workspace };
  if (name === 'expo-router') return { useFocusEffect: callback => focus.useFocusEffect(callback), useLocalSearchParams: () => params, router, Redirect: host('Redirect') };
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
  for (const label of ['Search workspace', 'New work item', 'Profile', 'View guild members, 1 member, 1 active']) {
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
  const html = render(() => React.createElement(Calendar, { initialDay: '2028-02-01', items: [{ due: '2028-02-29' }], onSelect }));
  assert.doesNotMatch(html, /data-native="ScrollView"/);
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

test('wiki cards edit on tap, keep reading separate and offer both create actions', t => {
  reset();
  params = { workspaceSection: 'pages' };
  const page = workspace.data.pages[0];
  Object.assign(page, { icon: '📖', author: 'Alex', preview: 'a'.repeat(500) });
  const presses = t.mock.method(native, 'Pressable');
  const push = t.mock.method(router, 'push');
  const html = render(Section);
  assert.match(html, /📖.*By Alex.*shared memory/);
  assert.ok(!html.includes(page.preview));
  for (const action of ['Edit page ', 'Read page ']) {
    propsOf(presses).find(p => p.accessibilityLabel === action + page.title).onPress();
  }
  button(presses, '＋ New page').onPress();
  button(presses, 'Create your first note →').onPress();
  assert.deepEqual(propsOf(push).map(route => route.params), [
    { entityType: 'pages', id: page.id }, { pageId: page.id }, { entityType: 'pages' }, { entityType: 'pages' },
  ]);
});

test('calendar agenda keeps the first five dated tasks in web order including closed and past work', () => {
  reset();
  params = { workspaceSection: 'calendar', day: '2028-01-01' };
  workspace.summary.tasks = ['', '2029-01-01', '2000-01-01', '2027-01-01', '2026-01-01', '2025-01-01', '2024-01-01']
    .map((due, i) => ({ id: String(i), title: 'Agenda' + i, due, done: i === 1 }));
  const agenda = render(Section).split('Upcoming work').at(-1);
  assert.match(agenda, /Agenda1.*Agenda2.*Agenda3.*Agenda4.*Agenda5/);
  assert.doesNotMatch(agenda, /Agenda0|Agenda6/);
});

test('Home shows extra members and counts active accounts independently', () => {
  reset();
  workspace.data.members = Array.from({ length: 6 }, (_, i) => ({
    id: String(i), name: 'Member ' + i, status: i < 4 ? 'active' : 'invited', avatar: '🧝',
  }));
  workspace.summary = summarize(workspace.data);
  assert.match(render(Home), /\+3.*6 members.*4 Active/);
});

test('wiki inline Markdown preview expands only the selected page', () => {
  reset();
  params = { workspaceSection: 'pages' };
  const page = workspace.data.pages[0];
  stateOverrides.set(null, page.id);
  page.preview = 'a'.repeat(200) + ' expanded content';
  workspace.data.pages.push({ ...page, id: 'other', preview: 'b'.repeat(200) + ' other content' });
  const html = render(Section);
  assert.match(html, /expanded content.*Hide preview/);
  assert.doesNotMatch(html, /other content/);
});

test('calendar open deadlines retain the nearest five in stable order', () => {
  reset();
  workspace.today = '2028-01-01';
  params = { workspaceSection: 'calendar' };
  stateOverrides.set('Items with dates', 'Next five open deadlines');
  workspace.summary.tasks = [9, 8, 7, 6, 5, 4, 3, 3, 2, 1].map((day, i) => ({
    due: '2028-01-0' + day, done: day === 2, title: 'Entry' + i, id: String(i),
  }));
  const agenda = render(Section).split('Upcoming work').at(-1);
  assert.match(agenda, /Entry9.*Entry6.*Entry7.*Entry5.*Entry4/);
  assert.doesNotMatch(agenda, /Entry[01238]/);
});

test('web drawer branding and quick actions retain all mobile destinations', t => {
  reset();
  const Drawer = require('../../src/components/layout/Drawer.js').default;
  const drawer = render(() => React.createElement(Drawer, { open: true, user: workspace.user, name: 'StoryOn' }));
  assert.match(drawer, /GUILD SANCTUARY · LEVEL 2/);
  for (const name of sections) assert.ok(drawer.includes(name));
  params = { workspaceSection: 'search' };
  const presses = t.mock.method(native, 'Pressable');
  const push = t.mock.method(router, 'push');
  assert.match(render(Section), /Create work item.*Open Projects.*Open Work items.*Open Board.*Open Team/);
  button(presses, 'Open Team').onPress();
  assert.equal(propsOf(push)[0].params.workspaceSection, 'team');
});

test('project tabs filter the loaded records and the footer opens project creation', t => {
  reset();
  params = { workspaceSection: 'projects' };
  workspace.summary.campaigns[1].archived = true;
  stateOverrides.set('All projects', 'Archived');
  const lists = t.mock.method(native, 'FlatList');
  const presses = t.mock.method(native, 'Pressable');
  const push = t.mock.method(router, 'push');
  render(Section);
  assert.deepEqual(propsOf(lists)[0].data.map(p => p.id), ['mobile']);
  const footer = propsOf(presses).find(p => p.children?.[0]?.props?.children === '＋ Create a project');
  footer.onPress();
  assert.equal(propsOf(push)[0].params.entityType, 'projects');
});

test('an unread notification card marks its own record and a read card is inert', async t => {
  reset();
  params = { workspaceSection: 'notifications' };
  const presses = t.mock.method(native, 'Pressable');
  workspace.save = t.mock.fn(async () => true);
  render(Section);
  const unread = presses.mock.callCount();
  const card = propsOf(presses).find(p => p.children?.[2]?.props?.children === 'Fix menu');
  await card.onPress();
  assert.deepEqual(workspace.save.mock.calls[0].arguments, ['notifications', { read: true }, 'n']);
  workspace.data.notifications[0].read = true;
  render(Section);
  assert.equal(presses.mock.callCount(), 2 * unread - 1);
});

test('Board shortcuts send one transition without opening Move', async t => {
  reset();
  params = { workspaceSection: 'board' };
  workspace.save = t.mock.fn(async () => true);
  const presses = t.mock.method(native, 'Pressable');
  render(Section);
  const quick = propsOf(presses).filter(p => p.accessibilityLabel?.startsWith('Move WEB-1 to '));
  assert.equal(quick.length, 2);
  await quick[0].onPress();
  assert.equal(workspace.save.mock.callCount(), 1);
  assert.equal(workspace.save.mock.calls[0].arguments[2], 'WEB-1');
  assert.equal(workspace.save.mock.calls[0].arguments[1].status, 'Backlog');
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

const propsOf = mock => mock.mock.calls.map(call => call.arguments[0]);
const button = (presses, text) => propsOf(presses).find(p => p.children?.props?.children === text);

// Exercise real handlers with controlled state. Static rendering has no mounted React lifecycle.
function controlledState(t, matches, value) {
  const original = react.useState;
  t.mock.method(react, 'useState', initial => matches(initial) ? [value, next => {
    value = typeof next === 'function' ? next(value) : next;
  }] : original(initial));
  return () => value;
}

test('delayed description save rebases a second draft including an intentional clear', async t => {
  reset();
  params = { itemId: workspace.data.items[0].id };
  const current = controlledState(t, v => v === null, { base: '', text: 'first' });
  const inputs = t.mock.method(native, 'TextInput');
  const presses = t.mock.method(native, 'Pressable');
  let finish;
  workspace.save = t.mock.fn(() => new Promise(resolve => { finish = resolve; }));
  render(Item);
  const submit = button(presses, 'Save description').onPress;
  const pending = submit();
  await submit();
  propsOf(inputs).find(p => p.accessibilityLabel === 'Description').onChangeText('');
  finish(true);
  await pending;
  assert.equal(workspace.save.mock.callCount(), 1);
  assert.deepEqual(current(), { text: '', base: 'first' });
});

test('a new comment typed while sending survives a late success and duplicate taps', async t => {
  reset();
  params = { itemId: workspace.data.items[0].id };
  stateOverrides.set('Overview', 'Discussion');
  const drafts = controlledState(t, v => v?.Discussion === '', { Discussion: 'first', Overview: 'subtask' });
  const inputs = t.mock.method(native, 'TextInput');
  const presses = t.mock.method(native, 'Pressable');
  let finish;
  workspace.save = t.mock.fn(() => new Promise(resolve => { finish = resolve; }));
  render(Item);
  const submit = button(presses, 'Comment').onPress;
  const pending = submit();
  await submit();
  propsOf(inputs).find(p => p.accessibilityLabel === 'Write a comment').onChangeText('next');
  finish(true);
  await pending;
  assert.equal(workspace.save.mock.callCount(), 1);
  assert.deepEqual(drafts(), { Discussion: 'next', Overview: 'subtask' });
});

test('a saved editor cannot pop another route or issue a second create on return', async t => {
  reset();
  params = { entityType: 'projects', template: 'New project' };
  const effects = t.mock.method(focus, 'useFocusEffect');
  const presses = t.mock.method(native, 'Pressable');
  const back = t.mock.method(router, 'back');
  let finish;
  workspace.save = t.mock.fn(() => new Promise(resolve => { finish = resolve; }));
  render(Editor);
  const enter = propsOf(effects)[0];
  const leave = enter();
  const submit = button(presses, 'Save project').onPress;
  const pending = submit();
  leave();
  finish(true);
  await pending;
  assert.equal(back.mock.callCount(), 0);
  await submit();
  assert.equal(workspace.save.mock.callCount(), 1);
  enter();
  assert.equal(back.mock.callCount(), 1);
});

test('registration clears credentials and returns to explicit sign-in once', async t => {
  reset();
  const { AuthScreen } = require('../../src/screens/management/Settings.js');
  const values = ['Create account', 'user@example.invalid', 'Name', 'sample-only-password', false, false, ''];
  let index = 0;
  const original = react.useState;
  t.mock.method(react, 'useState', initial => {
    const i = index++;
    return i < values.length ? [values[i], value => { values[i] = value; }] : original(initial);
  });
  const inputs = t.mock.method(native, 'TextInput');
  workspace.authenticate = t.mock.fn(async () => true);
  render(AuthScreen);
  const submit = propsOf(inputs).find(p => p.secureTextEntry).onSubmitEditing;
  await Promise.all([submit(), submit()]);
  assert.equal(workspace.authenticate.mock.callCount(), 1);
  assert.equal(workspace.authenticate.mock.calls[0].arguments[0], true);
  assert.deepEqual(values.slice(0, 6), ['Sign in', 'user@example.invalid', '', '', false, true]);
});

test('Home and Back from a standalone link return to the root', t => {
  const { back } = require('../../src/navigation/navigation.js');
  const replace = t.mock.method(router, 'replace');
  const dismiss = t.mock.method(router, 'dismissTo');
  t.mock.method(router, 'canGoBack', () => false);
  back();
  go('Home');
  assert.deepEqual(propsOf(replace), ['/']);
  assert.deepEqual(propsOf(dismiss), ['/']);
});

test('large variable-height lists use unique IDs, bounded starts and independent refresh', t => {
  reset();
  const lists = t.mock.method(native, 'FlatList', ({ ListHeaderComponent, ListFooterComponent }) =>
    React.createElement(React.Fragment, null, ListHeaderComponent, ListFooterComponent));
  const data = workspace.data;
  const rows = sample => Array.from({ length: 500 }, (_, i) => ({ ...sample, id: 'id' + i }));
  for (const key of ['projects', 'members', 'pages', 'items', 'notifications']) data[key] = rows(data[key][0]);
  workspace.summary = summarize(data);
  workspace.refresh = t.mock.fn();
  for (const section of ['team', 'projects', 'pages', 'notifications', 'work-items']) {
    params = { workspaceSection: section };
    render(Section);
    const list = propsOf(lists).at(-1);
    assert.equal(list.data.length, 500);
    assert.equal(new Set(list.data.map(list.keyExtractor)).size, 500);
    assert.ok(list.initialNumToRender <= 10);
    list.onRefresh();
  }
  assert.deepEqual(propsOf(workspace.refresh), ['Team', 'Projects', 'Pages', 'Notifications', 'Work items']);
  params = { itemId: data.items[0].id };
  data.items[0].comments = rows({ text: 'a long comment' });
  data.items[0].subtasks = rows({ title: 'step', done: false });
  for (const tab of ['Overview', 'Discussion']) {
    stateOverrides.set('Overview', tab);
    render(Item);
    const list = propsOf(lists).at(-1);
    assert.equal(list.data.length, 500);
    assert.equal(list.keyExtractor(list.data[499]), tab + ':id499');
    assert.ok(list.initialNumToRender < 10 && list.ListFooterComponent);
  }
});

test('Board lanes preserve order and accessible Move sends only a new status', async t => {
  reset();
  params = { workspaceSection: 'board' };
  const { statuses } = require('../../src/workspace/model.js');
  const lists = t.mock.method(native, 'FlatList');
  const presses = t.mock.method(native, 'Pressable');
  workspace.save = t.mock.fn(async () => true);
  render(Section);
  const lanes = propsOf(lists);
  assert.equal(lanes.length, statuses.length);
  statuses.forEach((status, i) => assert.deepEqual(lanes[i].data, workspace.summary.tasks.filter(t => t.status === status)));
  const item = workspace.summary.tasks[0];
  const control = propsOf(presses).find(p => p.accessibilityLabel === 'Move ' + item.id);
  assert.equal(control.accessibilityRole, 'button');
  const card = lanes[statuses.indexOf(item.status)].renderItem({ item });
  const expanded = controlledState(t, v => v === false, true);
  renderToStaticMarkup(card);
  await button(presses, item.status).onPress();
  assert.equal(workspace.save.mock.callCount(), 0);
  await button(presses, 'Done').onPress();
  assert.equal(workspace.save.mock.calls[0].arguments[1].status, 'Done');
  assert.equal(expanded(), false);
});

test('Board edge scroll starts only at the edge and background cancellation prevents a drop', t => {
  reset();
  const Board = require('../../src/screens/work/Board.js').default;
  const effects = t.mock.method(focus, 'useFocusEffect');
  const views = t.mock.method(native, 'View');
  const scrolls = t.mock.method(native, 'ScrollView');
  const remove = t.mock.fn();
  const listener = t.mock.method(native.AppState, 'addEventListener', () => ({ remove }));
  const start = t.mock.method(global, 'setInterval', () => 42);
  const stop = t.mock.method(global, 'clearInterval', () => {});
  workspace.save = t.mock.fn();
  render(Board);
  const cleanup = propsOf(effects)[0]();
  const frame = propsOf(views).find(p => p.collapsable === false);
  frame.ref.current = { measure: fn => fn(0, 0, 360, 560, 0, 0) };
  const scrollTo = t.mock.fn();
  propsOf(scrolls)[0].ref.current = { scrollTo };
  const handle = propsOf(views).find(p => p.onResponderGrant);
  const touch = pageX => ({ nativeEvent: { pageX, pageY: 80 } });
  handle.onResponderGrant(touch(150));
  assert.equal(start.mock.callCount(), 0);
  handle.onResponderMove(touch(350));
  handle.onResponderMove(touch(349));
  assert.equal(start.mock.callCount(), 1);
  propsOf(start)[0]();
  assert.deepEqual(propsOf(scrollTo), [{ x: 14, animated: false }]);
  listener.mock.calls[0].arguments[1]('background');
  assert.equal(propsOf(stop).at(-1), 42);
  handle.onResponderRelease(touch(50));
  assert.equal(workspace.save.mock.callCount(), 0);
  cleanup();
  assert.equal(remove.mock.callCount(), 1);
});

test('local day listener pauses in background, resumes once and cleans up', t => {
  const { useToday } = require('../../src/workspace/hooks.js');
  const effects = t.mock.method(react, 'useEffect');
  const remove = t.mock.fn();
  const listener = t.mock.method(native.AppState, 'addEventListener', () => ({ remove }));
  render(() => React.createElement('span', null, useToday()));
  const start = t.mock.method(global, 'setTimeout', () => 55);
  const stop = t.mock.method(global, 'clearTimeout', () => {});
  const cleanup = propsOf(effects)[0]();
  const change = listener.mock.calls[0].arguments[1];
  change('background');
  assert.equal(propsOf(stop).at(-1), 55);
  change('active');
  assert.equal(start.mock.callCount(), 2);
  cleanup();
  assert.equal(propsOf(stop).at(-1), 55);
  assert.equal(remove.mock.callCount(), 1);
});

test('duplicate toast messages restart their tick and cleanup stops timeout and animation', t => {
  const Toast = require('../../src/components/common/Toast.js').default;
  const effects = t.mock.method(react, 'useEffect');
  const imperative = t.mock.method(react, 'useImperativeHandle');
  const current = controlledState(t, v => v?.tick === 0, { message: 'Saved', tick: 1 });
  const stop = t.mock.method(AnimatedValue.prototype, 'stopAnimation');
  render(Toast);
  const notify = imperative.mock.calls[0].arguments[1]();
  notify('Saved');
  assert.deepEqual(current(), { message: 'Saved', tick: 2 });
  const timer = t.mock.method(global, 'setTimeout', () => 77);
  const clear = t.mock.method(global, 'clearTimeout', () => {});
  const cleanup = propsOf(effects)[0]();
  assert.equal(timer.mock.calls[0].arguments[1], 2200);
  cleanup();
  assert.equal(propsOf(clear)[0], 77);
  assert.equal(stop.mock.callCount(), 1);
});

test('hidden Drawer skips initial animation and open Drawer stops on cleanup', t => {
  reset();
  const Drawer = require('../../src/components/layout/Drawer.js').default;
  const effects = t.mock.method(react, 'useEffect');
  const stop = t.mock.fn();
  const parallel = t.mock.method(native.Animated, 'parallel', () => ({ start() {}, stop }));
  for (const open of [false, true]) {
    renderToStaticMarkup(React.createElement(Drawer, { open, user: workspace.user, name: 'Guild' }));
    const cleanup = propsOf(effects).at(-1)();
    assert.equal(parallel.mock.callCount(), Number(open));
    cleanup?.();
  }
  assert.equal(stop.mock.callCount(), 1);
});

test('calendar navigates across a year and Today restores the local selection', t => {
  const Calendar = require('../../src/components/planning/CalendarPanel.js').default;
  const presses = t.mock.method(native, 'Pressable');
  const dates = [];
  const original = react.useState;
  t.mock.method(react, 'useState', initial => {
    const value = typeof initial === 'function' ? initial() : initial;
    return value instanceof Date ? [value, date => dates.push(date)] : original(value);
  });
  const onSelect = t.mock.fn();
  render(() => React.createElement(Calendar, { initialDay: '2027-12-31', todayKey: '2028-02-29', onSelect }));
  const press = label => propsOf(presses).find(p => p.accessibilityLabel === label).onPress();
  press('Next month');
  press('Today');
  const { dateKey } = require('../../src/workspace/model.js');
  assert.deepEqual(dates.map(dateKey), ['2028-01-01', '2028-02-29', '2028-02-29']);
  assert.deepEqual(propsOf(onSelect), ['2028-02-29']);
});

test('shared text contrast, touch sizes and subtask switch semantics', t => {
  const { colors } = require('../../src/styles/theme.js');
  const { ui } = require('../../src/styles/ui.js');
  function luminance(hex) {
    const rgb = hex.length === 4 ? hex.slice(1).replace(/./g, digit => digit + digit) : hex.slice(1);
    return rgb.match(/../g).reduce((total, pair, index) => {
      const c = parseInt(pair, 16) / 255;
      const linear = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      return total + linear * [0.2126, 0.7152, 0.0722][index];
    }, 0);
  }
  for (const bg of ['white', 'paper', 'canvas', 'cream', 'lavender', 'peach']) {
    assert.ok((luminance(colors[bg]) + 0.05) / (luminance(colors.muted) + 0.05) >= 4.5, bg);
  }
  assert.ok(ui.button.minHeight >= 44 && ui.chip.minHeight >= 44);
  reset();
  params = { itemId: workspace.data.items[0].id };
  workspace.data.items[0].subtasks = [{ id: 's', title: 'Step', done: true }];
  const switches = t.mock.method(native, 'Switch');
  render(Item);
  const toggle = propsOf(switches)[0];
  assert.equal(toggle.accessibilityLabel, 'Step');
  assert.equal(toggle.accessibilityState.checked, true);
});

test('provider releases reads on final close and clears protected data on denied logout', async t => {
  reset();
  const signals = [];
  const service = {
    loadWorkspace: async () => workspaceFixture(),
    itemDetails: (id, signal) => new Promise(resolve => {
      signals.push(signal);
      signal.addEventListener('abort', () => resolve({ comments: ['late'], subtasks: [] }));
    }),
  };
  const accountService = {
    getCurrentUser: async () => workspace.user,
    signOut: async () => { throw Object.assign(Error('Denied'), { status: 403 }); },
  };
  // Drive the provider's handlers and mount effects without a native renderer.
  const connected = WorkspaceProvider({ service, accountService });
  const slots = [];
  let index;
  t.mock.method(react, 'useState', initial => {
    const i = index++;
    if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial;
    return [slots[i], next => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
  });
  t.mock.method(react, 'useRef', current => slots[index++] ??= { current });
  t.mock.method(react, 'useMemo', fn => fn());
  t.mock.method(react, 'useCallback', fn => fn);
  const effects = t.mock.method(react, 'useEffect', () => {});
  function context() {
    index = 0;
    return connected.type(connected.props).props.value;
  }
  assert.equal(context(), undefined);
  const cleanup = propsOf(effects).map(setup => setup()).filter(Boolean);
  t.after(() => cleanup.forEach(stop => stop()));
  await new Promise(resolve => setImmediate(resolve));
  const signedIn = context();
  const id = signedIn.data.items[0].id;
  const first = signedIn.retainDetails(id);
  const second = signedIn.retainDetails(id);
  const pending = signedIn.loadItemDetails(id);
  first();
  assert.equal(signals[0].aborted, false);
  second();
  assert.equal(signals[0].aborted, true);
  await pending;
  signedIn.retainDetails(id);
  const late = signedIn.loadItemDetails(id);
  await signedIn.signOut();
  await late;
  assert.equal(signals[1].aborted, true);
  const signedOut = context();
  assert.equal(signedOut.user, null);
  assert.deepEqual(signedOut.data.items, []);
  assert.match(signedOut.authNotice, /could not be confirmed/);
  await signedIn.loadItemDetails(id);
  assert.equal(signals.length, 2);
});

if (process.env.STORYON_BENCHMARK) {
  test('host benchmark', () => benchmark(process.env.STORYON_BENCHMARK));
}

async function benchmark(mode) {
  const { performance, PerformanceObserver } = require('node:perf_hooks');
  const { groupedWork } = require('../../src/utils/workFeatures.js');
  const { prepareEditorValues } = require('../../src/utils/editor.js');
  const samples = [];
  const gc = [];
  const observer = new PerformanceObserver(list => gc.push(...list.getEntries()));
  observer.observe({ entryTypes: ['gc'] });
  if (mode === 'direct') {
    // Diagnostic control. Preserve every row and stable key, bypass the mock fragment wrapper.
    native.FlatList = ({ data, renderItem, ListHeaderComponent, ListEmptyComponent }) =>
      React.createElement(React.Fragment, null, ListHeaderComponent, data.length
        ? data.map((item, index) => React.cloneElement(renderItem({ item, index }), { key: item.id }))
        : ListEmptyComponent);
  }
  // Diagnostic only. Rebuild the same mock DOM without any app components.
  function treeOnly(Component) {
    if (mode !== 'tree' && mode !== 'hosts') return () => render(Component);
    const html = render(Component);
    const stack = [[]];
    for (const token of html.match(/<[^>]*>|[^<]+/g)) {
      if (token.startsWith('<div')) stack.push([token.split('"')[1]]);
      else if (token === '</div>') {
        const [name, ...children] = stack.pop();
        const Tag = mode === 'hosts' ? host(name) : 'div';
        stack.at(-1).push(() => React.createElement(Tag, { 'data-native': name }, ...children.map(fn => fn())));
      } else {
        const text = token.replaceAll('&amp;', '&').replaceAll('&gt;', '>').replaceAll('&lt;', '<')
          .replaceAll('&#x27;', "'").replaceAll('&quot;', '"');
        stack.at(-1).push(() => text);
      }
    }
    const run = () => renderToStaticMarkup(React.createElement(React.Fragment, null, ...stack[0].map(fn => fn())));
    assert.equal(run(), html);
    return run;
  }
  function measure(name, fn) {
    for (let i = 0; i < 5; i++) fn();
    global.gc();
    const times = [];
    for (let i = 0; i < 30; i++) {
      const cpu = process.cpuUsage();
      const start = performance.now();
      const output = fn();
      const end = performance.now();
      const { user, system } = process.cpuUsage(cpu);
      times.push({ start, end, ms: end - start, cpu: (user + system) / 1000, chars: output.length });
    }
    samples.push({ name, times });
  }
  for (const [n, p, m] of [[100, 10, 20], [1000, 500, 500]]) {
    reset();
    const d = workspace.data;
    d.projects = Array.from({ length: p }, (_, i) => ({ ...d.projects[0], id: 'p' + i, key: 'A' + (i || ''), name: 'Project ' + i }));
    d.members = Array.from({ length: m }, (_, i) => ({ ...d.members[0], id: 'm' + i, name: 'Person ' + i }));
    d.items = Array.from({ length: n }, (_, i) => ({ ...d.items[i % 6], id: 'item' + i, project: 'p' + (i % p), assignee: 'Person ' + (i % m) }));
    workspace.summary = summarize(d);
    const tasks = workspace.summary.tasks;
    const noDates = d.items.map(item => ({ ...item, due: '' }));
    measure('summary' + n, () => summarize(d));
    measure('undated' + n, () => summarize({ ...d, items: noDates }));
    measure('group' + n, () => groupedWork(tasks, 'Project', d.projects));
    measure('key' + n, () => prepareEditorValues('projects', { name: 'A' }, null, d));
    measure('Home' + n, treeOnly(Home));
    params = { workspaceSection: 'team' };
    measure('Team' + n, treeOnly(Section));
  }
  const memory = process.memoryUsage();
  await new Promise(resolve => setImmediate(() => setImmediate(resolve)));
  observer.disconnect();
  const rows = samples.map(({ name, times }) => {
    times.sort((a, b) => a.ms - b.ms);
    const tail = times[28];
    const gcMs = gc.reduce((sum, e) => sum + Math.max(0, Math.min(tail.end, e.startTime + e.duration) - Math.max(tail.start, e.startTime)), 0);
    return [name, (times[14].ms + times[15].ms) / 2, tail.ms, tail.cpu, gcMs, tail.chars];
  });
  console.log(JSON.stringify({ mode, rows, memory, gcEvents: gc.length }, (k, v) => typeof v === 'number' ? +v.toFixed(4) : v));
}
