import { ColorModeProvider } from '../utils/colorMode';
import TaskCard from './TaskCard';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';

const renderCard = (title: string, details?: string) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <MemoryRouter>
          <TaskCard task={{ id: 1, title, details, state: 'todo', available_state_transitions: [] }} />
        </MemoryRouter>
      </ColorModeProvider>
    </ChakraProvider>
  );

test('the open-in-tab icon on links is a fixed size', () => {
  const { container } = renderCard('look at https://github.com/mr-fatalyst/oxyde-a-very-long-repository-name');
  const icons = container.querySelectorAll('a[href^="https://github.com"] svg');
  expect(icons).toHaveLength(1);
  const icon = icons[0] as SVGElement;
  expect(icon.getAttribute('width')).toBe('14');
  expect(icon.getAttribute('height')).toBe('14');
  expect(icon.style.flexShrink).toBe('0');
});

test('the card links to the full view and to edit', () => {
  renderCard('Bins');
  expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', '/view/1');
  expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/edit/1');
});

test('the card does not show details', () => {
  renderCard('Bins', 'Green bin and black bin');
  expect(screen.queryByText(/Green bin and black bin/)).toBeNull();
});
