import { File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { exportDocument } from '../transfers';

export async function shareExport(data, format, projectId = '') {
  if (!await isAvailableAsync()) throw Error('File sharing is not available on this device.');
  const document = exportDocument(data, format, projectId);
  const file = new File(Paths.cache, `storyon-${Date.now()}.${document.extension}`);
  file.create({ overwrite: true });
  await file.write(document.content);
  await shareAsync(file.uri, { mimeType: document.mime, dialogTitle: 'Export work items' });
  return document.count;
}
