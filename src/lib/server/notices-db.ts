// 공고 저장소 (서버 전용). Node 내장 SQLite를 써서 추가 설치가 필요 없어요.
// 학생 정보는 여기 저장하지 않습니다. 공고와 검수 기록만 둡니다.
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SAMPLE_NOTICES, type Notice, type NoticeStatus } from "../scholarships";

type NoticeInput = Omit<Notice, "id" | "status" | "version" | "checkedAt" | "reviewedBy">;

const today = () => new Date().toISOString().slice(0, 10);

function open(): DatabaseSync {
  let db: DatabaseSync;
  try {
    const file = process.env.NOTICES_DB ?? join(process.cwd(), "data", "oegil.db");
    if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
    db = new DatabaseSync(file);
  } catch {
    // 파일을 쓸 수 없는 호스팅(무료 서버리스 등)에서는 임시 폴더를 씁니다. 서버가 다시 뜨면 가상 예시만 남아요.
    db = new DatabaseSync(join(tmpdir(), "oegil.db"));
  }
  db.exec("CREATE TABLE IF NOT EXISTS notices (id TEXT PRIMARY KEY, status TEXT NOT NULL, data TEXT NOT NULL)");
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM notices").get() as { n: number };
  if (n === 0) {
    // 처음 실행하면 가상 예시 공고를 넣어 둡니다 (승인 상태, '가상 예시' 표시)
    const insert = db.prepare("INSERT INTO notices (id, status, data) VALUES (?, ?, ?)");
    for (const s of SAMPLE_NOTICES) {
      const notice: Notice = { ...s, id: randomUUID(), status: "approved", version: 1, checkedAt: today(), reviewedBy: "예시" };
      insert.run(notice.id, notice.status, JSON.stringify(notice));
    }
  }
  return db;
}

// 개발 중 파일을 고칠 때마다 DB를 다시 열지 않도록 하나만 둡니다
const holder = globalThis as { __oegilDb?: DatabaseSync };
const db = () => (holder.__oegilDb ??= open());

export function listNotices(includeUnapproved: boolean): Notice[] {
  const rows = (includeUnapproved ? db().prepare("SELECT data FROM notices") : db().prepare("SELECT data FROM notices WHERE status = 'approved'")).all() as { data: string }[];
  return rows.map((r) => JSON.parse(r.data) as Notice).sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
}

const get = (id: string) => {
  const row = db().prepare("SELECT data FROM notices WHERE id = ?").get(id) as { data: string } | undefined;
  return row ? (JSON.parse(row.data) as Notice) : null;
};
const put = (n: Notice) => db().prepare("INSERT INTO notices (id, status, data) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET status = excluded.status, data = excluded.data").run(n.id, n.status, JSON.stringify(n));

/** 새 공고는 초안으로, 고친 공고는 '보류'로 저장해요. 승인된 공고를 고치면 다시 검수해야 판정에 쓰입니다. */
export function saveNotice(input: NoticeInput, id?: string): Notice | null {
  const old = id ? get(id) : null;
  if (id && !old) return null;
  const notice: Notice = old
    ? { ...old, ...input, status: old.status === "draft" ? "draft" : "hold", version: old.version + 1 }
    : { ...input, id: randomUUID(), status: "draft", version: 1, checkedAt: today(), reviewedBy: "" };
  put(notice);
  return notice;
}

export function setStatus(id: string, status: NoticeStatus, reviewedBy: string): Notice | null {
  const old = get(id);
  if (!old) return null;
  const notice: Notice = { ...old, status, reviewedBy, checkedAt: today() };
  put(notice);
  return notice;
}

export function deleteNotice(id: string): boolean {
  return db().prepare("DELETE FROM notices WHERE id = ?").run(id).changes > 0;
}
