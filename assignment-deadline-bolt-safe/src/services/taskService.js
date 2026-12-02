// タスクのデータアクセスを担う層。
// サーバー側（Supabase Edge Function）を経由して Google スプレッドシートへ
// 保存・取得を行う。認証情報はサーバー側のシークレットで管理され、
// フロントエンドには含まれない。

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tasks`;
const HEADERS = {
  Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  "Content-Type": "application/json",
};

// 保存済みタスクを一覧取得する
export async function fetchTasks() {
  const res = await fetch(FUNCTION_URL, { method: "GET", headers: HEADERS });
  if (!res.ok) {
    let msg = `一覧の取得に失敗しました (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) msg = body.error;
    } catch {
      // JSON でなければ既定メッセージを使用
    }
    throw new Error(msg);
  }
  const data = await res.json();
  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];

  // 期日の近い順に並べる（YYYY-MM-DD は文字列ソートで日付順になる）
  return [...tasks]
    .filter((t) => t.dueDate)
    .sort((a, b) => {
      if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
      return (a.id || 0) - (b.id || 0);
    });
}

async function saveTask(method, task) {
  const res = await fetch(FUNCTION_URL, {
    method,
    headers: HEADERS,
    body: JSON.stringify(task),
  });
  if (!res.ok) {
    let msg = "保存に失敗しました";
    try {
      const body = await res.json();
      if (body?.error) msg = body.error;
    } catch {
      // JSON でなければ既定メッセージを使用
    }
    throw new Error(msg);
  }
  return true;
}

// タスクを新規登録する
export function createTask(task) {
  return saveTask("POST", task);
}

// 登録済みタスクを同じシート行へ更新する
export function updateTask(task) {
  return saveTask("PUT", task);
}
