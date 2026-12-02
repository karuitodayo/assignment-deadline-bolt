import PropTypes from 'prop-types';

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDue(dueDate) {
  const [, month, day] = dueDate.split('-');
  return `${Number(month)}/${Number(day)}`;
}

export default function TaskList({ tasks, onEdit }) {
  if (tasks.length === 0) {
    return <p className="empty">まだタスクがありません</p>;
  }

  const today = todayStr();

  return (
    <ul className="task-list">
      {tasks.map((task) => {
        const isToday = task.dueDate === today;
        return (
          <li key={task.id} className="task-item">
            <div className="task-head">
              <span className="task-title">{task.title}</span>
              <div className="task-actions">
                <span className={`task-due${isToday ? ' is-today' : ''}`}>
                  {formatDue(task.dueDate)}
                  {isToday && <span className="today-badge">今日</span>}
                </span>
                <button type="button" className="edit-button" onClick={() => onEdit(task)}>
                  編集
                </button>
              </div>
            </div>
            {task.content && <p className="task-content">{task.content}</p>}
          </li>
        );
      })}
    </ul>
  );
}

TaskList.propTypes = {
  tasks: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    content: PropTypes.string.isRequired,
    dueDate: PropTypes.string.isRequired,
  })).isRequired,
  onEdit: PropTypes.func.isRequired,
};
