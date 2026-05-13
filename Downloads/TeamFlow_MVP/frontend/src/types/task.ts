export type TaskStatus = 'todo' | 'in-progress' | 'done';

export interface Task {
  id: number | string;
  title: string;
  description: string;
  status: TaskStatus;
}
