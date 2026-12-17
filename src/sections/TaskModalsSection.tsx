import EditTask from '../widgets/EditTask';
import Modal from '../widgets/Modal';
import NewTask from '../widgets/NewTask';
import ViewTask, { type ViewableTask } from '../widgets/ViewTask';
import React from 'react';
import { Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';

interface EditTaskRouteProps {
  onCancel?: () => void;
  postSave?: () => void;
}

// The task card passes the task it already has, so the popup can open at its full size straight away
const useTaskFromCard = () => (useLocation().state as { task?: Record<string, unknown> } | null)?.task;

const EditTaskRoute = (props: EditTaskRouteProps) => {
  const { id = '' } = useParams<{ id: string }>();
  return <EditTask taskID={id} initial={useTaskFromCard()} {...props} />;
};

const ViewTaskRoute = () => {
  const { id = '' } = useParams<{ id: string }>();
  const { pathname } = useLocation();
  const task = useTaskFromCard();
  return (
    <ViewTask
      taskID={id}
      initial={task as ViewableTask | undefined}
      editPath={pathname.replace(/\/view\/([^/]+)\/?$/, '/edit/$1')}
      editState={task ? { task } : undefined}
    />
  );
};

interface TaskModalSectionProps {
  refresh: () => void;
}

const TaskModalSection = ({ refresh }: TaskModalSectionProps) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const onClose = () => navigate(pathname.replace(/\/(new|edit\/[^/]+|view\/[^/]+)\/?$/, ''));

  return (
    <Routes>
      <Route
        path="new"
        element={
          <Modal open={true} onClose={onClose} showFooter={false} title="New task">
            <NewTask
              onCancel={onClose}
              postSave={() => {
                refresh();
                onClose();
              }}
            />
          </Modal>
        }
      />
      <Route
        path="edit/:id"
        element={
          <Modal open={true} onClose={onClose} showFooter={false} title="Edit task">
            <EditTaskRoute
              onCancel={onClose}
              postSave={() => {
                refresh();
                onClose();
              }}
            />
          </Modal>
        }
      />
      <Route
        path="view/:id"
        element={
          <Modal open={true} onClose={onClose} showFooter={false} title="Task">
            <ViewTaskRoute />
          </Modal>
        }
      />
    </Routes>
  );
};

export default TaskModalSection;
