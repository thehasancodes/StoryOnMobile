import { router } from 'expo-router';

import { sections, slug } from './menu';
export { groups, sections, slug } from './menu';

export function go(name, params = {}) {
  if (name === 'Home') return router.dismissTo('/');
  if (![...sections, 'Search'].includes(name)) return router.replace('/');
  router.navigate({ pathname: '/[section]', params: { section: slug(name), ...params } });
}
export const openItem = id => router.push({ pathname: '/item/[id]', params: { id } });
export const openPage = id => router.push({ pathname: '/page/[id]', params: { id } });
export const edit = (kind, params = {}) => router.push({ pathname: '/edit/[kind]', params: { kind, ...params } });
export const back = () => router.canGoBack() ? router.back() : router.replace('/');
