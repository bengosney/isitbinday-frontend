import { ColorModeProvider } from '../utils/colorMode';
import TaskModalSection from './TaskModalsSection';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';

// The API never answers, so anything on screen came from what the card passed
vi.mock('../utils/apiFetch', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/apiFetch')>()),
  default: vi.fn(() => new Promise(() => {})),
  useApiFetch: vi.fn(() => null),
}));

const task = { id: 7, title: 'Bins', details: 'Green and black', repeats: '1 week' };

const openAt = (path: string, state?: unknown) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <MemoryRouter initialEntries={[{ pathname: path, state }]}>
          <TaskModalSection refresh={() => {}} />
        </MemoryRouter>
      </ColorModeProvider>
    </ChakraProvider>
  );

test('the view popup opens with the task from the card, not a loading spinner', async () => {
  openAt('/view/7', { task });
  expect(await screen.findByText('Green and black')).toBeInTheDocument();
  expect(screen.queryByText('Loading')).toBeNull();
});

test('the edit popup opens with the form filled in, not a loading spinner', async () => {
  openAt('/edit/7', { task });
  expect(await screen.findByRole('textbox', { name: 'Details' })).toHaveValue('Green and black');
  expect(screen.queryByText('Loading')).toBeNull();
});

test('opened by URL with nothing from a card, it still shows the loader', async () => {
  openAt('/view/7');
  expect(await screen.findByText('Loading')).toBeInTheDocument();
});
