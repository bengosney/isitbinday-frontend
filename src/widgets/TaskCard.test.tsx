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

test('shows details under the title, with links', () => {
  const url = 'https://github.com/mr-fatalyst/oxyde';
  renderCard('Look at oxyde', `Async ORM, compare with Django ${url}`);
  expect(screen.getByTestId('task-details')).toHaveTextContent('Async ORM, compare with Django');
  const link = screen.getByRole('link', { name: /github.com\/mr-fatalyst\/oxyde/ });
  expect(link).toHaveAttribute('href', url);
  expect(link).toHaveAttribute('target', '_blank');
});

test('no details, no details line', () => {
  renderCard('Bins');
  expect(screen.queryByTestId('task-details')).toBeNull();
});

test('empty details, no details line', () => {
  renderCard('Bins', '');
  expect(screen.queryByTestId('task-details')).toBeNull();
});
