import { ColorModeProvider } from '../utils/colorMode';
import { TaskView, type ViewableTask } from './ViewTask';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';

const renderView = (task: Partial<ViewableTask>) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ColorModeProvider>
        <MemoryRouter>
          <TaskView task={{ id: 1, title: 'Bins', ...task }} editPath="/edit/1" />
        </MemoryRouter>
      </ColorModeProvider>
    </ChakraProvider>
  );

test('shows the full details, keeping line breaks, with working links', () => {
  const url = 'https://github.com/mr-fatalyst/oxyde';
  renderView({ details: `Async ORM\nCompare with Django ${url}` });
  const details = screen.getByTestId('task-details');
  expect(details.textContent).toContain('Async ORM\nCompare with Django');
  const link = within(details).getByRole('link');
  expect(link).toHaveAttribute('href', url);
  expect(link).toHaveAttribute('target', '_blank');
});

test('says when there are no details', () => {
  renderView({});
  expect(screen.queryByTestId('task-details')).toBeNull();
  expect(screen.getByText('No details')).toBeInTheDocument();
});

test('shows the schedule', () => {
  const nextYear = new Date().getFullYear() + 1;
  renderView({ due_date: '2026-12-20', repeats: '2 weeks', show_after: `${nextYear}-01-05` });
  const schedule = within(screen.getByTestId('task-schedule'));
  expect(schedule.getByText('Due')).toBeInTheDocument();
  expect(schedule.getByText("2 weeks after it's done")).toBeInTheDocument();
  expect(schedule.getByText('Hidden until')).toBeInTheDocument();
});

test('a past show-after date is not shown as hidden', () => {
  renderView({ show_after: '2020-01-01' });
  expect(screen.queryByText('Hidden until')).toBeNull();
  expect(screen.getByText('Not scheduled')).toBeInTheDocument();
});

test('links to edit the task', () => {
  renderView({});
  expect(screen.getByRole('link', { name: 'Edit task' })).toHaveAttribute('href', '/edit/1');
});
