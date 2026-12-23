import { router } from 'expo-router';

import { sections, slug } from './menu';
export { groups, sections, slug } from './menu';

export function go(name, params = {}) {
  if (name === 'Home') return router.dismissTo('/');
  if (![...sections, 'Search'].includes(name)) return router.replace('/');
  router.navigate({ pathname: '/[workspaceSection]', params: { workspaceSection: slug(name), ...params } });
}
export const openItem = itemId => router.push({ pathname: '/item/[itemId]', params: { itemId } });
export const openPage = pageId => router.push({ pathname: '/page/[pageId]', params: { pageId } });
export const edit = (entityType, params = {}) => router.push({ pathname: '/edit/[entityType]', params: { entityType, ...params } });
export const back = () => router.canGoBack() ? router.back() : router.replace('/');
