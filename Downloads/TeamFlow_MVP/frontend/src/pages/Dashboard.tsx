import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Task, type TaskStatus } from '../types/task';
import TaskList from '../components/TaskList';
import TaskForm from '../components/TaskForm';
import { api } from '../services/api';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.tasks.list();
      setTasks(data);
    } catch (err: any) {
      setError('Failed to fetch tasks. Please try again.');
      if (err.message.includes('Unauthorized') || err.message.includes('401')) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleAddTask = async (newTaskData: { title: string; description: string; status: TaskStatus }) => {
    try {
      const createdTask = await api.tasks.create(newTaskData);
      setTasks([createdTask, ...tasks]);
    } catch (err: any) {
      alert('Failed to create task');
    }
  };

  const handleUpdateTask = async (updatedTask: Task) => {
    try {
      const result = await api.tasks.update(updatedTask.id, updatedTask);
      setTasks(tasks.map(task => 
        task.id === result.id ? result : task
      ));
      setEditingTask(null);
    } catch (err: any) {
      alert('Failed to update task');
    }
  };

  const handleStatusChange = async (id: string | number, newStatus: TaskStatus) => {
    try {
      const taskToUpdate = tasks.find(t => t.id === id);
      if (!taskToUpdate) return;
      
      const result = await api.tasks.update(id, { ...taskToUpdate, status: newStatus });
      setTasks(tasks.map(task => 
        task.id === id ? result : task
      ));
    } catch (err: any) {
      alert('Failed to update status');
    }
  };

  const handleDeleteTask = async (id: string | number) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
      await api.tasks.delete(id);
      setTasks(tasks.filter(task => task.id !== id));
      if (editingTask?.id === id) {
        setEditingTask(null);
      }
    } catch (err: any) {
      alert('Failed to delete task');
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-indigo-600">TeamFlow</h1>
              <span className="ml-4 text-gray-500 font-medium hidden sm:block">Dashboard</span>
            </div>
            <div className="flex items-center">
              <button
                onClick={handleLogout}
                className="ml-4 px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <TaskForm 
            onAdd={handleAddTask} 
            onUpdate={handleUpdateTask}
            editingTask={editingTask}
            onCancelEdit={() => setEditingTask(null)}
          />
          
          <div className="flex justify-between items-center mb-6 border-b border-gray-200 pb-4">
            <h2 className="text-2xl font-bold text-gray-900">Your Tasks</h2>
            <div className="text-sm font-medium text-gray-500 bg-white px-3 py-1 rounded-full shadow-sm">
              Total: {tasks.length} | Done: {tasks.filter(t => t.status === 'done').length}
            </div>
          </div>

          {error && (
            <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
              {error}
              <button onClick={fetchTasks} className="ml-4 underline font-bold">Retry</button>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
            </div>
          ) : (
            <TaskList 
              tasks={tasks} 
              onStatusChange={handleStatusChange} 
              onDelete={handleDeleteTask}
              onEdit={handleEditTask}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
