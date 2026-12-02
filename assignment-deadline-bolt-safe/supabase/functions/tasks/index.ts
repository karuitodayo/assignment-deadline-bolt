import { GoogleAuth } from "npm:google-auth-library@9.14.2";
import { google } from "npm:googleapis@144.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function getSheetsClient() {
  const credentials = JSON.parse(Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON") || "");
  const scopes = ["https://www.googleapis.com/auth/spreadsheets"];
  const auth = new GoogleAuth({ credentials, scopes });
  const authClient = await auth.getClient();
  return google.sheets({ version: "v4", auth: authClient });
}

function getSpreadsheetId() {
  const id = Deno.env.get("GOOGLE_SPREADSHEET_ID");
  if (!id) throw new Error("スプレッドシートIDが設定されていません");
  return id;
}

const SHEET_NAME = "タスク";

// ヘッダー行（タイトル / 内容 / 期日）が無ければ初期化する
async function ensureHeader(sheets, spreadsheetId) {
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    ranges: [`${SHEET_NAME}!A1:C1`],
  });
  const values = meta.data.values || [];
  const header = values[0];
  if (!header || header.length < 3) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${SHEET_NAME}!A1:C1`,
      valueInputOption: "RAW",
      requestBody: { values: [["タイトル", "内容", "期日"]] },
    });
  }
}

// 行番号（2行目=データ先頭）を安定したIDとして扱う
async function fetchAllRows(sheets, spreadsheetId) {
  await ensureHeader(sheets, spreadsheetId);
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${SHEET_NAME}!A2:C`,
  });
  const rows = res.data.values || [];
  return rows.map((row, i) => ({
    id: i + 2,
    title: (row[0] || "").trim(),
    content: (row[1] || "").trim(),
    dueDate: (row[2] || "").trim(),
  }));
}

async function appendRow(sheets, spreadsheetId, task) {
  await ensureHeader(sheets, spreadsheetId);
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${SHEET_NAME}!A2:C`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [[task.title, task.content, task.dueDate]] },
  });
}

async function updateRow(sheets, spreadsheetId, task) {
  const rowNumber = Number(task.id);
  if (!Number.isInteger(rowNumber) || rowNumber < 2) {
    throw new Error("編集対象のタスクが見つかりません");
  }
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${SHEET_NAME}!A${rowNumber}:C${rowNumber}`,
    valueInputOption: "RAW",
    requestBody: { values: [[task.title, task.content, task.dueDate]] },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const sheets = await getSheetsClient();
    const spreadsheetId = getSpreadsheetId();

    if (req.method === "GET") {
      const rows = await fetchAllRows(sheets, spreadsheetId);
      return jsonResponse({ tasks: rows });
    }

    if (req.method === "POST" || req.method === "PUT") {
      const body = await req.json();
      const title = (body?.title || "").trim();
      const content = (body?.content || "").trim();
      const dueDate = (body?.dueDate || "").trim();

      if (!title) return jsonResponse({ error: "タイトルは必須です" }, 400);
      if (!dueDate) return jsonResponse({ error: "期日は必須です" }, 400);

      if (req.method === "POST") {
        await appendRow(sheets, spreadsheetId, { title, content, dueDate });
      } else {
        await updateRow(sheets, spreadsheetId, {
          id: body?.id,
          title,
          content,
          dueDate,
        });
      }
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: "対応していないメソッドです" }, 405);
  } catch (err) {
    return jsonResponse({ error: err?.message || "サーバーエラーが発生しました" }, 500);
  }
});
