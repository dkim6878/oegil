// 공고 API. 누구나: 승인된 공고 읽기. 검수 비밀번호가 있으면: 전체 읽기, 등록·수정, 승인·보류, 삭제.
import { timingSafeEqual } from "node:crypto";
import { deleteNotice, listNotices, saveNotice, setStatus } from "@/lib/server/notices-db";
import { parseNoticeInput } from "@/lib/scholarships";

function isAdmin(request: Request): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  const given = request.headers.get("x-admin-key");
  if (!expected || !given) return false; // 비밀번호를 정하지 않았으면 검수 기능은 꺼져 있어요
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const error = (message: string, status: number) => Response.json({ error: message }, { status });
const denied = () => error(process.env.ADMIN_PASSWORD ? "비밀번호가 맞지 않아요." : "검수 비밀번호가 설정되지 않았어요. .env.local의 ADMIN_PASSWORD를 확인해 주세요.", 401);

export async function GET(request: Request) {
  const wantsAll = request.headers.has("x-admin-key");
  if (wantsAll && !isAdmin(request)) return denied();
  return Response.json({ notices: listNotices(wantsAll) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = (await request.json().catch(() => null)) as { id?: unknown; notice?: unknown } | null;
  const parsed = parseNoticeInput(body?.notice);
  if (typeof parsed === "string") return error(parsed, 400);
  const saved = saveNotice(parsed, typeof body?.id === "string" ? body.id : undefined);
  return saved ? Response.json({ notice: saved }) : error("공고를 찾을 수 없어요.", 404);
}

export async function PATCH(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = (await request.json().catch(() => null)) as { id?: unknown; status?: unknown; reviewedBy?: unknown } | null;
  if (typeof body?.id !== "string" || (body.status !== "approved" && body.status !== "hold" && body.status !== "draft")) return error("요청 내용을 확인해 주세요.", 400);
  const reviewer = typeof body.reviewedBy === "string" ? body.reviewedBy.trim().slice(0, 40) : "";
  if (body.status === "approved" && !reviewer) return error("승인하려면 검수자 이름을 적어 주세요.", 400);
  const saved = setStatus(body.id, body.status, reviewer);
  return saved ? Response.json({ notice: saved }) : error("공고를 찾을 수 없어요.", 404);
}

export async function DELETE(request: Request) {
  if (!isAdmin(request)) return denied();
  const id = new URL(request.url).searchParams.get("id");
  return id && deleteNotice(id) ? Response.json({ ok: true }) : error("공고를 찾을 수 없어요.", 404);
}
