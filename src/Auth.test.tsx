import Auth, { authContext } from './Auth';
import apiFetch from './utils/apiFetch';
import { act, render } from '@testing-library/react';
import React, { useContext } from 'react';

vi.mock('./utils/apiFetch', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./utils/apiFetch')>()),
  default: vi.fn(async () => ({})),
  checkLogin: vi.fn(() => false),
  login: vi.fn(async () => true),
}));

test('signing in no longer triggers auto-archive (the API runs it daily)', async () => {
  let auth: React.ContextType<typeof authContext> | undefined;
  const Probe = () => {
    auth = useContext(authContext);
    return null;
  };
  render(
    <Auth>
      <Probe />
    </Auth>
  );
  await act(async () => {
    await auth!.login('ben', 'pw');
  });
  const calls = vi.mocked(apiFetch).mock.calls.map(([url]) => url);
  expect(calls).not.toContain('api/tasks/tasks/auto_archive/');
});
