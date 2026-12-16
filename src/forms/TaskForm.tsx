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

const TaskForm = ({ details, postSave = null, onCancel = null }: TaskFormProps) => {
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
      initialValues={TaskSchema.cast(details, { stripUnknown: true }) as TaskFormValues}
      validationSchema={TaskSchema}
      loading={apiLoading}
      onSubmit={async (values, { resetForm: _resetForm }) => {
        setApiLoading(true);
        const { due_date } = values;
        if (typeof due_date == 'object' && due_date !== null) {
          const d = due_date as Date;
          const year = `${d.getFullYear()}`;
          const month = `${d.getMonth() + 1}`.padStart(2, '0');
          const date = `${d.getDate()}`.padStart(2, '0');
          values.due_date = [year, month, date].join('-');
        }
        if (values.due_date === '') {
          values.due_date = null;
        }

        if (values.id > 0) {
          await apiFetch(`api/tasks/tasks/${values.id}/`, values);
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
