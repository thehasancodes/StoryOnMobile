import test from 'node:test';
import assert from 'node:assert/strict';
import { demoWorkspace } from '../src/data.js';
import { createWorkspaceStorage, migrateWorkspace } from '../src/services/workspaceStorage.js';
import { validateWorkspace } from '../src/services/workspaceSchema.js';
import { createRemoteWorkspaceService } from '../src/services/backend.js';
import { workspaceErrorMessage } from '../src/services/workspaceErrors.js';

test('malformed current snapshots are rejected without overwriting saved data', async () => {
  for (const field of ['transfers', 'itemEvents', 'timer', 'items']) {
    for (const value of [undefined, 'invalid']) {
      const data = { ...migrateWorkspace(demoWorkspace()), [field]: value };
      const raw = JSON.stringify(data);
      let writes = 0;
      const storage = { async getItem() { return raw; }, async setItem() { writes++; } };
      const service = createWorkspaceStorage(storage, demoWorkspace);
      await assert.rejects(service.loadWorkspace(), /Invalid workspace/);
      assert.equal(writes, 0, field);
    }
  }
});

test('shared schema accepts legacy migration and requires canonical remote revisions', async () => {
  const legacy = demoWorkspace();
  assert.equal(validateWorkspace(legacy), legacy);
  const data = migrateWorkspace(legacy);
  for (const revision of [undefined, null, '1', -1, 1.5]) {
    const service = createRemoteWorkspaceService({ async call() { return { data: { ...data, revision } }; } }, 'ws');
    await assert.rejects(service.loadWorkspace(), /Invalid workspace/);
  }
  assert.doesNotThrow(() => validateWorkspace({ ...data, revision: 0 }, { remote: true }));
  assert.throws(() => migrateWorkspace({ ...legacy, itemEvents: {} }), /Invalid workspace/);
});

test('save errors give actionable guidance without exposing server error details', () => {
  assert.match(workspaceErrorMessage({ status: 401 }), /Sign in again/);
  assert.match(workspaceErrorMessage({ status: 403 }), /permission/);
  assert.match(workspaceErrorMessage({ status: 409 }), /Reload/);
  assert.match(workspaceErrorMessage({ status: 422 }), /values/);
  assert.match(workspaceErrorMessage({ status: 429 }), /Wait/);
  assert.match(workspaceErrorMessage(Error('sensitive server detail'), true), /connection/);
  assert.match(workspaceErrorMessage(Error('disk full')), /device storage/);
  assert.ok(!workspaceErrorMessage({ status: 500, message: 'secret' }, true).includes('secret'));
});
