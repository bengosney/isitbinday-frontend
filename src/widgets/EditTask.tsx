import TaskForm from '../forms/TaskForm';
import { useApiFetch } from '../utils/apiFetch';
import Loader from './Loader';
import React from 'react';

interface EditTaskProps {
  taskID: string | number;
  initial?: Record<string, unknown>;
  postSave?: (resetForm: () => void) => void;
  onCancel?: (() => void) | null;
}

const EditTask = ({ taskID, initial, postSave, onCancel = null }: EditTaskProps) => {
  // Use the copy passed from the task card if there is one, so the form doesn't open as a spinner first
  const fetched = useApiFetch(`api/tasks/tasks/${taskID}`);
  const data = initial ?? fetched;

  if (data === null) {
    return <Loader />;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const TaskFormAny = TaskForm as any;
  return (
    <>
      <TaskFormAny details={data} postSave={postSave} onCancel={onCancel} />
    </>
  );
};

export default EditTask;
