import { ColorModeProvider } from '../utils/colorMode';
import TaskCard from './TaskCard';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { render } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';

const renderCard = (title: string) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <MemoryRouter>
          <TaskCard task={{ id: 1, title, state: 'todo', available_state_transitions: [] }} />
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
