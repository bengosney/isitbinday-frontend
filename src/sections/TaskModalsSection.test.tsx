import { useApiFetch } from '../utils/apiFetch';
import { ColorModeProvider } from '../utils/colorMode';
import TaskCard from '../widgets/TaskCard';
import TaskModalSection from './TaskModalsSection';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';

// The API never answers unless a test says otherwise, so anything on screen came from what the card passed
vi.mock('../utils/apiFetch', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/apiFetch')>()),
  default: vi.fn(() => new Promise(() => {})),
  useApiFetch: vi.fn(() => null),
}));

const task = { id: 7, title: 'Bins', details: 'Green and black', repeats: '1 week' };

beforeEach(() => vi.mocked(useApiFetch).mockReturnValue(null));

const openAt = (path: string, withCard = false) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <MemoryRouter initialEntries={[path]}>
          {withCard && <TaskCard task={task} />}
          <TaskModalSection refresh={() => {}} />
        </MemoryRouter>
      </ColorModeProvider>
    </ChakraProvider>
  );

test("the card's View button opens the popup with the task, not a loading spinner", async () => {
  openAt('/', true);
  await userEvent.click(screen.getByRole('link', { name: 'View' }));
  expect(await screen.findByText('Green and black')).toBeInTheDocument();
  expect(screen.queryByText('Loading')).toBeNull();
});

test("the card's Edit button opens the form filled in, not a loading spinner", async () => {
  openAt('/', true);
  await userEvent.click(screen.getByRole('link', { name: 'Edit' }));
  expect(await screen.findByRole('textbox', { name: 'Details' })).toHaveValue('Green and black');
  expect(screen.queryByText('Loading')).toBeNull();
});

test('opened by URL with nothing from a card, it still shows the loader', async () => {
  openAt('/view/7');
  expect(await screen.findByText('Loading')).toBeInTheDocument();
});

test('editing from the view popup uses the latest copy it fetched, not the older one from the card', async () => {
  vi.mocked(useApiFetch).mockReturnValue({ ...task, details: 'Green, black and blue' });
  openAt('/', true);
  await userEvent.click(screen.getByRole('link', { name: 'View' }));
  expect(await screen.findByText('Green, black and blue')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('link', { name: 'Edit task' }));
  expect(await screen.findByRole('textbox', { name: 'Details' })).toHaveValue('Green, black and blue');
});

test('a fetched copy of a different task is ignored', async () => {
  vi.mocked(useApiFetch).mockReturnValue({ id: 3, title: 'Other', details: 'Not this one' });
  openAt('/', true);
  await userEvent.click(screen.getByRole('link', { name: 'View' }));
  expect(await screen.findByText('Green and black')).toBeInTheDocument();
  expect(screen.queryByText('Not this one')).toBeNull();
});
