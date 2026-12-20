export function publicPageUrl(data, page) {
  return 'https://storyon.example/p/' + encodeURIComponent(data.settings.slug || 'workspace') + '/' + encodeURIComponent(page.id);
}
