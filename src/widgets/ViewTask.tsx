import { useApiFetch } from '../utils/apiFetch';
import useTokens from '../utils/useTokens';
import Loader from './Loader';
import { Box, Button, Flex, Heading, Link as LinkElement, Stack, Text } from '@chakra-ui/react';
import Linkify from 'linkify-react';
import React from 'react';
import { Link } from 'react-router-dom';

export interface ViewableTask {
  id: number;
  title: string;
  details?: string;
  state?: string;
  due_date?: string | null;
  repeats?: string;
  show_after?: string | null;
  completed?: string | null;
}

const formatDate = (value: string) =>
  new Date(value.length === 10 ? `${value}T00:00:00` : value).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const isFuture = (value: string) => value > new Date().toISOString().slice(0, 10);

interface TaskViewProps {
  task: ViewableTask;
  editPath: string;
  editState?: unknown;
}

export const TaskView = ({ task, editPath, editState }: TaskViewProps) => {
  const tokens = useTokens();

  const schedule: [string, string][] = [];
  if (task.due_date) schedule.push(['Due', formatDate(task.due_date)]);
  if (task.repeats) schedule.push(['Repeats', `${task.repeats} after it's done`]);
  if (task.show_after && isFuture(task.show_after)) schedule.push(['Hidden until', formatDate(task.show_after)]);
  if (task.completed) schedule.push(['Completed', formatDate(task.completed)]);

  return (
    <Stack gap={5}>
      <Heading as="h3" size="md" wordBreak="break-word">
        <Linkify options={{ target: '_blank', rel: 'noopener noreferrer' }}>{task.title}</Linkify>
      </Heading>

      <Box>
        <Text fontSize="12px" fontWeight={600} color={tokens.textMuted} marginBottom="6px">
          Details
        </Text>
        {task.details ? (
          <Text whiteSpace="pre-wrap" wordBreak="break-word" data-testid="task-details">
            <Linkify
              options={{
                target: '_blank',
                rel: 'noopener noreferrer',
                render: ({ attributes, content }) => (
                  <LinkElement {...attributes} color={tokens.accentText}>
                    {content}
                  </LinkElement>
                ),
              }}
            >
              {task.details}
            </Linkify>
          </Text>
        ) : (
          <Text color={tokens.textMuted}>No details</Text>
        )}
      </Box>

      <Box>
        <Text fontSize="12px" fontWeight={600} color={tokens.textMuted} marginBottom="6px">
          Schedule
        </Text>
        {schedule.length > 0 ? (
          <Stack as="dl" gap={1} data-testid="task-schedule">
            {schedule.map(([label, value]) => (
              <Flex key={label} gap={2}>
                <Text as="dt" fontWeight={500} minW="7rem">
                  {label}
                </Text>
                <Text as="dd">{value}</Text>
              </Flex>
            ))}
          </Stack>
        ) : (
          <Text color={tokens.textMuted}>Not scheduled</Text>
        )}
      </Box>

      <Flex justify="flex-end">
        <Button asChild colorPalette="brand">
          <Link to={editPath} state={editState}>
            Edit task
          </Link>
        </Button>
      </Flex>
    </Stack>
  );
};

interface ViewTaskProps {
  taskID: string | number;
  editPath: string;
  initial?: ViewableTask;
}

const ViewTask = ({ taskID, editPath, initial }: ViewTaskProps) => {
  // Show the copy passed from the task card straight away, and swap in the latest once it's fetched.
  // The fetch hook can still be holding the previous task's response after the ID changes, so only trust it
  // when it's for this task.
  const fetched = useApiFetch(`api/tasks/tasks/${taskID}`) as ViewableTask | null;
  const task = (fetched && `${fetched.id}` === `${taskID}` ? fetched : initial) ?? null;
  if (task === null) {
    return <Loader />;
  }
  // Hand Edit what's on screen, which is the latest copy once the fetch is back
  return <TaskView task={task} editPath={editPath} editState={{ task }} />;
};

export default ViewTask;
