import { TaskSchema } from '../schemas/TaskSchema';
import { Form } from '../utils/Form';
import apiFetch from '../utils/apiFetch';
import { Box, Button, Flex, Grid, Spacer } from '@chakra-ui/react';
import React, { useEffect, useRef, useState } from 'react';

interface TaskFormValues {
  id: number;
  title: string;
  details: string;
  due_date: Date | string | null;
  effort: number;
  blocked_by: string;
  repeats: string;
  [key: string]: unknown;
}

interface TaskFormProps {
  details?: Record<string, unknown>;
  postSave?: ((resetForm: () => void) => void) | null;
  onCancel?: (() => void) | null;
}

const toApiDate = (value: TaskFormValues['due_date']) => {
  if (typeof value == 'object' && value !== null) {
    const d = value as Date;
    const year = `${d.getFullYear()}`;
    const month = `${d.getMonth() + 1}`.padStart(2, '0');
    const date = `${d.getDate()}`.padStart(2, '0');
    return [year, month, date].join('-');
  }
  return value === '' ? null : value;
};

const TaskForm = ({ details, postSave = null, onCancel = null }: TaskFormProps) => {
  // The values the form opened with. Kept even if fresher data arrives, like Formik's own initial values,
  // so what you're typing isn't reset and "what changed" is measured against what you saw
  const [initialValues] = useState(() => TaskSchema.cast(details, { stripUnknown: true }) as TaskFormValues);
  const [apiLoading, setApiLoading] = useState(false);
  const titleRef = useRef<HTMLDivElement>(null);

  // Start typing straight away. Done after mount because a dialog moves focus to itself (or its close
  // button) when it opens; data-autofocus below makes the dialog pick the title in the first place.
  useEffect(() => {
    const timer = setTimeout(() => titleRef.current?.querySelector('input')?.focus());
    return () => clearTimeout(timer);
  }, []);

  return (
    <Form<TaskFormValues>
      initialValues={initialValues}
      validationSchema={TaskSchema}
      loading={apiLoading}
      onSubmit={async (values, { resetForm: _resetForm }) => {
        setApiLoading(true);
        values.due_date = toApiDate(values.due_date);

        if (values.id > 0) {
          // Only send what was changed, so saving here can't undo a change made elsewhere since this
          // form was opened (e.g. details edited from another device)
          const original: Record<string, unknown> = { ...initialValues, due_date: toApiDate(initialValues.due_date) };
          const changed = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== original[key]));
          if (Object.keys(changed).length > 0) {
            await apiFetch(`api/tasks/tasks/${values.id}/`, changed, 'patch');
          }
        } else {
          await apiFetch('api/tasks/tasks/', values);
        }

        const resetForm = () => {
          _resetForm();
          setApiLoading(false);
        };

        if (postSave !== null) {
          postSave(resetForm);
        } else {
          resetForm();
        }
      }}
    >
      <Box ref={titleRef}>
        <Form.Input name="title" data-autofocus="" />
      </Box>
      <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={3}>
        <Form.TextArea name="details" label="Details" rows={3} />
        <Form.DateField name="due_date" label="Due date" />
        <Form.Input name="repeats" label="Repeat" />
      </Grid>
      <Box display="none">
        <Form.Input name="effort" />
        <Form.Input name="blocked_by" />
      </Box>
      <Flex gap={2} paddingTop={2}>
        <Spacer />
        {onCancel !== null && (
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Form.Button colorPalette="brand" type={'submit'}>
          Save task
        </Form.Button>
      </Flex>
    </Form>
  );
};

export default TaskForm;
