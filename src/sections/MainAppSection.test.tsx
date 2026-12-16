import { authContext } from '../Auth';
import apiFetch from '../utils/apiFetch';
import { ColorModeProvider } from '../utils/colorMode';
import MainAppSection from './MainAppSection';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../utils/apiFetch', () => ({ default: vi.fn(async () => ({})) }));
vi.mock('./PrivateSection', () => ({ default: () => <div>dashboard</div> }));

const renderHome = (loggedIn: boolean) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <authContext.Provider
          value={{ loggedIn, login: async () => {}, logout: () => {}, loginViaGoogleJWT: async () => {} }}
        >
          <MemoryRouter initialEntries={['/']}>
            <MainAppSection />
          </MemoryRouter>
        </authContext.Provider>
      </ColorModeProvider>
    </ChakraProvider>
  );

test('the home page shows sign in when logged out', async () => {
  renderHome(false);
  expect(await screen.findByText(/sign in/i)).toBeInTheDocument();
  expect(screen.queryByText('dashboard')).not.toBeInTheDocument();
});

test('the home page sends a logged-in user to the dashboard', async () => {
  renderHome(true);
  expect(await screen.findByText('dashboard')).toBeInTheDocument();
  expect(screen.queryByText(/create an account/i)).not.toBeInTheDocument();
});

test('loading the app no longer triggers auto-archive (the API runs it daily)', async () => {
  renderHome(false);
  await screen.findByText(/sign in/i);
  const calls = vi.mocked(apiFetch).mock.calls.map(([url]) => url);
  expect(calls).not.toContain('api/tasks/tasks/auto_archive/');
});
