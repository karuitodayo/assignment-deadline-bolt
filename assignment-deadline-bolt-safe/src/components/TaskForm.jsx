import PropTypes from 'prop-types';
import { useEffect, useState } from 'react';

const EMPTY = { title: '', content: '', dueDate: '' };

function validate({ title, dueDate }) {
  const errors = {};
  if (!title.trim()) {
    errors.title = 'タイトルを入力してください';
  }
  if (!dueDate) {
    errors.dueDate = '期日を選択してください';
  }
  return errors;
}

function formatDateValue(value) {
  if (!value) return '日付を選択';
  const [year, month, day] = value.split('-');
  return `${year}/${month}/${day}`;
}

export default function TaskForm({ editingTask, onAdd, onUpdate, onCancel }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setForm(editingTask ? {
      title: editingTask.title,
      content: editingTask.content,
      dueDate: editingTask.dueDate,
    } : EMPTY);
    setErrors({});
    setSubmitError('');
  }, [editingTask]);

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const found = validate(form);
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      if (editingTask) {
        await onUpdate({ ...form, id: editingTask.id });
      } else {
        await onAdd(form);
      }
      setForm(EMPTY);
      setErrors({});
    } catch (err) {
      setSubmitError(err?.message || '保存に失敗しました');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (submitting) return;
    onCancel();
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="title">タイトル</label>
        <input
          id="title"
          type="text"
          value={form.title}
          onChange={update('title')}
          placeholder="例：第3回レポート提出"
          aria-invalid={!!errors.title}
          disabled={submitting}
        />
        {errors.title && <p className="error">{errors.title}</p>}
      </div>

      <div className="field">
        <label htmlFor="content">内容 <span className="optional">（任意）</span></label>
        <textarea
          id="content"
          value={form.content}
          onChange={update('content')}
          placeholder="課題の詳細や注意点など"
          rows={3}
          disabled={submitting}
        />
      </div>

      <div className="field">
        <label htmlFor="dueDate">期日</label>
        <label
          className={`date-control${errors.dueDate ? ' has-error' : ''}`}
          htmlFor="dueDate"
        >
          <span className={`date-display${form.dueDate ? ' has-value' : ''}`} aria-hidden="true">
            {formatDateValue(form.dueDate)}
          </span>
          <input
            id="dueDate"
            type="date"
            value={form.dueDate}
            onChange={update('dueDate')}
            aria-invalid={!!errors.dueDate}
            aria-label="期日"
            disabled={submitting}
          />
        </label>
        {errors.dueDate && <p className="error">{errors.dueDate}</p>}
      </div>

      {submitError && <p className="error form-error">{submitError}</p>}

      <div className="form-actions">
        {editingTask && (
          <button type="button" className="cancel" onClick={handleCancel} disabled={submitting}>
            キャンセル
          </button>
        )}
        <button type="submit" className="submit" disabled={submitting}>
          {submitting ? '保存中…' : editingTask ? '変更を保存' : '登録する'}
        </button>
      </div>
    </form>
  );
}

TaskForm.propTypes = {
  editingTask: PropTypes.shape({
    id: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    content: PropTypes.string.isRequired,
    dueDate: PropTypes.string.isRequired,
  }),
  onAdd: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};
