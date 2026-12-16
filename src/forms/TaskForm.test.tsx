import apiFetch from '../utils/apiFetch';
import { ColorModeProvider } from '../utils/colorMode';
import Modal from '../widgets/Modal';
import NewTask from '../widgets/NewTask';
import TaskForm from './TaskForm';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('../utils/apiFetch', () => ({ default: vi.fn(async () => ({})) }));

test('the new task dialog focuses the title', async () => {
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <Modal open={true} onClose={() => {}} title="New task">
          <NewTask onCancel={() => {}} />
        </Modal>
      </ColorModeProvider>
    </ChakraProvider>
  );
  const title = await screen.findByLabelText(/title/i);
  await waitFor(() => expect(document.activeElement).toBe(title));
});

test('the task form has a details field', async () => {
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <NewTask onCancel={() => {}} />
      </ColorModeProvider>
    </ChakraProvider>
  );
  const details = await screen.findByLabelText(/details/i);
  expect(details.tagName).toBe('TEXTAREA');
});

const renderForm = (details?: Record<string, unknown>) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <TaskForm details={details} />
      </ColorModeProvider>
    </ChakraProvider>
  );

test('saving a new task sends its details', async () => {
  renderForm();
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/title/i), 'Look at oxyde');
  await user.type(screen.getByLabelText(/details/i), 'Async ORM\nhttps://github.com/mr-fatalyst/oxyde');
  await user.click(screen.getByRole('button', { name: /save task/i }));

  await waitFor(() => expect(apiFetch).toHaveBeenCalled());
  const calls = vi.mocked(apiFetch).mock.calls;
  const [url, body] = calls[calls.length - 1];
  expect(url).toBe('api/tasks/tasks/');
  expect(body).toMatchObject({ title: 'Look at oxyde', details: 'Async ORM\nhttps://github.com/mr-fatalyst/oxyde' });
});

test('editing a task shows its existing details', async () => {
  renderForm({ id: 5, title: 'Bins', details: 'Green and black' });
  expect(await screen.findByLabelText(/details/i)).toHaveValue('Green and black');
});

test('a task from before details existed edits fine', async () => {
  renderForm({ id: 5, title: 'Bins' });
  expect(await screen.findByLabelText(/details/i)).toHaveValue('');
});
