import { router } from 'expo-router';

import { sections, slug } from './menu';
export { groups, sections, slug } from './menu';

export function go(name, params = {}) {
  if (name === 'Home') return router.dismissTo('/');
  if (![...sections, 'Search'].includes(name)) return router.replace('/');
  // Push so Back returns to the previous section even though they share one pathname.
  router.push({ pathname: '/workspaceSection', params: { workspaceSection: slug(name), ...params } });
}
export const openItem = itemId => router.push({ pathname: '/item/workItemDetails', params: { itemId } });
export const openPage = pageId => router.push({ pathname: '/page/wikiPageDetails', params: { pageId } });
export const edit = (entityType, params = {}) => router.push({ pathname: '/edit/createOrEditRecord', params: { entityType, ...params } });
export const back = () => router.canGoBack() ? router.back() : router.replace('/');
