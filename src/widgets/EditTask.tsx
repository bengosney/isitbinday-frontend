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
  const fetched = useApiFetch(`api/tasks/tasks/${taskID}`) as Record<string, unknown> | null;
  // The fetch hook can still be holding the previous task's response after the ID changes
  const data = initial ?? (fetched && `${fetched.id}` === `${taskID}` ? fetched : null);

  if (data === null) {
    return <Loader />;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const TaskFormAny = TaskForm as any;
  // Keyed on the task, so moving to another task's edit page starts a fresh form rather than saving over the last one
  return (
    <>
      <TaskFormAny key={taskID} details={data} postSave={postSave} onCancel={onCancel} />
    </>
  );
};

export default EditTask;
