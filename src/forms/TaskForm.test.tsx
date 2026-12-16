import { ColorModeProvider } from '../utils/colorMode';
import Modal from '../widgets/Modal';
import NewTask from '../widgets/NewTask';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';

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
