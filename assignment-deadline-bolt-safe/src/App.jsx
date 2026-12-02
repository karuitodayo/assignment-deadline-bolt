import { useEffect, useState } from 'react';
import TaskForm from './components/TaskForm';
import TaskList from './components/TaskList';
import { createTask, fetchTasks, updateTask } from './services/taskService';
import './App.css';

function App() {
  const [tasks, setTasks] = useState([]);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const list = await fetchTasks();
      setTasks(list);
    } catch (err) {
      setLoadError(err?.message || '一覧の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (input) => {
    await createTask(input);
    await load();
  };

  const handleUpdate = async (input) => {
    await updateTask(input);
    await load();
    setEditingTask(null);
  };

  const handleEdit = (task) => {
    setEditingTask(task);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditingTask(null);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>課題・制作 締切管理</h1>
        <p className="subtitle">講座の課題や制作の締切をまとめて管理</p>
      </header>

      <main className="main">
        <section className="section">
          <h2 className="section-title">{editingTask ? 'タスクを編集' : 'タスクを登録'}</h2>
          <TaskForm
            editingTask={editingTask}
            onAdd={handleAdd}
            onUpdate={handleUpdate}
            onCancel={handleCancel}
          />
        </section>

        <section className="section">
          <h2 className="section-title">タスク一覧</h2>
          {loading ? (
            <p className="empty">読み込み中…</p>
          ) : loadError ? (
            <div className="load-error">
              <p className="error">{loadError}</p>
              <button type="button" className="retry" onClick={load}>
                再試行
              </button>
            </div>
          ) : (
            <TaskList tasks={tasks} onEdit={handleEdit} />
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
