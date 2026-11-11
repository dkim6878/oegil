"use client";

import { useState } from "react";
import { btnGhost, btnPrimary, Card, Icon, StatusBadge } from "@/components/ui";
import type { Condition, Notice, NoticeKind, NoticeStatus } from "@/lib/scholarships";

// 팀 검수 화면. 공고를 등록·수정하고, 확인한 공고만 승인해요. 승인된 공고만 학생 화면에서 조건 비교에 쓰입니다.

type ConditionType = Condition["type"];
// 입력 중에는 모두 글자로 다루고, 저장할 때 숫자로 바꿉니다
type ConditionDraft = { type: ConditionType; scope: "last" | "total"; value: string; min: string; max: string; values: string; label: string; evidence: string };
type Draft = { id?: string; title: string; org: string; kind: NoticeKind; url: string; postedAt: string; deadline: string; amount: string; documents: string; notes: string; conditions: ConditionDraft[] };

const TYPES: { type: ConditionType; label: string }[] = [
  { type: "minGpa", label: "평점 (이상)" },
  { type: "minCredits", label: "직전 학기 이수학점 (이상)" },
  { type: "maxIncomeBracket", label: "소득구간 (이하)" },
  { type: "semester", label: "재학 학기 범위" },
  { type: "major", label: "학과 제한" },
  { type: "residence", label: "거주지" },
  { type: "other", label: "기타 (사람이 확인)" },
];
const STATUS: Record<NoticeStatus, { label: string; badge: "ok" | "warn" | "check" }> = {
  approved: { label: "승인", badge: "ok" },
  hold: { label: "보류 (다시 검수)", badge: "warn" },
  draft: { label: "초안", badge: "check" },
};

const emptyCondition = (): ConditionDraft => ({ type: "minGpa", scope: "last", value: "", min: "", max: "", values: "", label: "", evidence: "" });
const emptyDraft = (): Draft => ({ title: "", org: "", kind: "교외", url: "", postedAt: "", deadline: "", amount: "", documents: "", notes: "", conditions: [] });

function toDraft(n: Notice): Draft {
  return {
    id: n.id, title: n.title, org: n.org, kind: n.kind, url: n.url, postedAt: n.postedAt ?? "", deadline: n.deadline ?? "",
    amount: n.amount, documents: n.documents, notes: n.notes,
    conditions: n.conditions.map((c) => ({
      ...emptyCondition(),
      type: c.type,
      evidence: c.evidence,
      ...(c.type === "minGpa" && { scope: c.scope, value: String(c.value) }),
      ...((c.type === "minCredits" || c.type === "maxIncomeBracket") && { value: String(c.value) }),
      ...(c.type === "semester" && { min: String(c.min), max: String(c.max) }),
      ...((c.type === "major" || c.type === "residence") && { values: c.values.join(", ") }),
      ...(c.type === "other" && { label: c.label }),
    })),
  };
}

function toPayload(d: Draft) {
  const list = (s: string) => s.split(",").map((v) => v.trim()).filter(Boolean);
  return {
    ...d,
    postedAt: d.postedAt || null,
    deadline: d.deadline || null,
    conditions: d.conditions.map((c) => {
      const base = { type: c.type, evidence: c.evidence };
      if (c.type === "minGpa") return { ...base, scope: c.scope, value: Number(c.value) };
      if (c.type === "minCredits" || c.type === "maxIncomeBracket") return { ...base, value: Number(c.value) };
      if (c.type === "semester") return { ...base, min: Number(c.min), max: Number(c.max) };
      if (c.type === "major" || c.type === "residence") return { ...base, values: list(c.values) };
      return { ...base, label: c.label };
    }),
  };
}

const field = "min-h-12 w-full rounded-xl bg-surface-soft px-3 text-base";
const small = "flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-sm font-bold transition-transform duration-100 active:scale-[0.96]";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-ink-soft">{label}</span>
      {children}
    </label>
  );
}

export default function Admin() {
  const [password, setPassword] = useState("");
  const [key, setKey] = useState<string | null>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [reviewer, setReviewer] = useState("");
  const [message, setMessage] = useState("");

  const call = async (method: string, body?: unknown, query = "", useKey = key) => {
    const res = await fetch(`/api/notices${query}`, {
      method,
      headers: { "x-admin-key": useKey ?? "", ...(body !== undefined && { "content-type": "application/json" }) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; notices?: Notice[] };
    if (!res.ok) {
      setMessage(data.error ?? "요청을 처리하지 못했어요.");
      return null;
    }
    setMessage("");
    return data;
  };
  const reload = async (useKey = key) => {
    const data = await call("GET", undefined, "", useKey);
    if (data?.notices) setNotices(data.notices);
    return !!data;
  };

  if (key === null) {
    return (
      <main id="main" className="flex flex-1 flex-col justify-center px-6 py-10 md:mx-auto md:max-w-md">
        <h1 className="text-[28px] leading-tight font-extrabold">팀 검수 화면</h1>
        <p className="mt-2 leading-relaxed text-ink-soft">공고를 등록하고 승인하는 곳이에요. 팀 비밀번호가 필요해요.</p>
        <form
          className="mt-6 flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await reload(password)) setKey(password);
          }}
        >
          <Field label="비밀번호">
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          </Field>
          {message && <p role="alert" className="text-fail">{message}</p>}
          <button type="submit" className={btnPrimary}>들어가기</button>
        </form>
      </main>
    );
  }

  const setStatus = async (n: Notice, status: NoticeStatus) => {
    if (await call("PATCH", { id: n.id, status, reviewedBy: reviewer })) await reload();
  };
  const remove = async (n: Notice) => {
    if (!window.confirm(`'${n.title}' 공고를 지울까요? 되돌릴 수 없어요.`)) return;
    if (await call("DELETE", undefined, `?id=${encodeURIComponent(n.id)}`)) await reload();
  };
  const save = async () => {
    if (!draft) return;
    if (await call("POST", { id: draft.id, notice: toPayload(draft) })) {
      setDraft(null);
      await reload();
    }
  };
  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));
  const patchCondition = (i: number, p: Partial<ConditionDraft>) => patch({ conditions: draft!.conditions.map((c, j) => (j === i ? { ...c, ...p } : c)) });

  return (
    <main id="main" className="min-w-0 flex-1 bg-surface-soft px-5 py-8 md:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="text-[28px] leading-tight font-extrabold">팀 검수 화면</h1>
        <p className="mt-2 leading-relaxed text-ink-soft">승인한 공고만 학생 화면에서 조건을 비교해요. 승인된 공고를 고치면 &lsquo;보류&rsquo;가 되고, 다시 승인해야 해요.</p>
        {message && <p role="alert" className="mt-4 rounded-2xl bg-fail-tint p-4 font-semibold text-fail">{message}</p>}

        {!draft && (
          <>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Field label="검수자 이름 (승인할 때 기록돼요)">
                  <input value={reviewer} onChange={(e) => setReviewer(e.target.value)} className={`${field} bg-white`} />
                </Field>
              </div>
              <button type="button" className={`${btnPrimary} sm:w-auto`} onClick={() => setDraft(emptyDraft())}>
                <Icon name="plus" />새 공고 등록
              </button>
            </div>

            <ul className="mt-6 flex flex-col gap-3">
              {notices.length === 0 && <li className="text-ink-soft">등록된 공고가 없어요.</li>}
              {notices.map((n) => (
                <li key={n.id}>
                  <Card>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-bold">{n.title}</h2>
                      <StatusBadge status={STATUS[n.status].badge} label={STATUS[n.status].label} />
                    </div>
                    <p className="mt-1 text-sm text-ink-soft">
                      {n.org} · {n.kind} · 마감 {n.deadline ?? "없음"} · 조건 {n.conditions.length}개 · v{n.version}
                      {n.reviewedBy && ` · 검수 ${n.reviewedBy} (${n.checkedAt})`}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className={`${small} bg-primary-tint text-primary-dark`} onClick={() => setDraft(toDraft(n))}>고치기</button>
                      {n.status !== "approved" && <button type="button" className={`${small} bg-primary text-white`} onClick={() => setStatus(n, "approved")}>승인</button>}
                      {n.status === "approved" && <button type="button" className={`${small} bg-warn-tint text-warn`} onClick={() => setStatus(n, "hold")}>보류</button>}
                      <a href={n.url} target="_blank" rel="noreferrer" className={`${small} bg-white text-primary-dark underline underline-offset-4`}>원문</a>
                      <button type="button" className={`${small} ml-auto text-fail`} onClick={() => remove(n)}>지우기</button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </>
        )}

        {draft && (
          <form
            className="mt-6 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <Card className="flex flex-col gap-4">
              <h2 className="text-xl font-bold">{draft.id ? "공고 고치기" : "새 공고 등록"}</h2>
              <Field label="제목"><input required value={draft.title} onChange={(e) => patch({ title: e.target.value })} className={field} /></Field>
              <Field label="원문 링크"><input required type="url" inputMode="url" placeholder="https://" value={draft.url} onChange={(e) => patch({ url: e.target.value })} className={field} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="장학 기관·부서"><input value={draft.org} onChange={(e) => patch({ org: e.target.value })} className={field} /></Field>
                <Field label="종류">
                  <select value={draft.kind} onChange={(e) => patch({ kind: e.target.value as NoticeKind })} className={field}>
                    <option>교외</option><option>교내</option><option>국가</option>
                  </select>
                </Field>
                <Field label="게시일"><input type="date" value={draft.postedAt} onChange={(e) => patch({ postedAt: e.target.value })} className={field} /></Field>
                <Field label="마감일"><input type="date" value={draft.deadline} onChange={(e) => patch({ deadline: e.target.value })} className={field} /></Field>
              </div>
              <Field label="금액"><input value={draft.amount} onChange={(e) => patch({ amount: e.target.value })} className={field} /></Field>
              <Field label="제출서류"><textarea rows={2} value={draft.documents} onChange={(e) => patch({ documents: e.target.value })} className={`${field} py-2`} /></Field>
              <Field label="비고 (선행 조건, 중복지원 제한 등)"><textarea rows={2} value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} className={`${field} py-2`} /></Field>
            </Card>

            <Card className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-bold">지원 조건</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">조건마다 공고의 근거 문장을 그대로 붙여 주세요. 자동으로 확인할 수 없는 조건은 &lsquo;기타&rsquo;로 넣으면 학생에게 &lsquo;추가 확인 필요&rsquo;로 보여요.</p>
              </div>
              {draft.conditions.map((c, i) => (
                <fieldset key={i} className="flex flex-col gap-3 rounded-2xl bg-surface-soft p-4">
                  <legend className="sr-only">조건 {i + 1}</legend>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Field label={`조건 ${i + 1}`}>
                        <select value={c.type} onChange={(e) => patchCondition(i, { type: e.target.value as ConditionType })} className={`${field} bg-white`}>
                          {TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
                        </select>
                      </Field>
                    </div>
                    <button type="button" aria-label={`조건 ${i + 1} 지우기`} className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl text-ink-soft" onClick={() => patch({ conditions: draft.conditions.filter((_, j) => j !== i) })}>
                      <Icon name="x" />
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {c.type === "minGpa" && (
                      <Field label="기준 성적">
                        <select value={c.scope} onChange={(e) => patchCondition(i, { scope: e.target.value as "last" | "total" })} className={`${field} bg-white`}>
                          <option value="last">직전 학기 평점</option><option value="total">전체 평점</option>
                        </select>
                      </Field>
                    )}
                    {(c.type === "minGpa" || c.type === "minCredits") && (
                      <Field label={c.type === "minGpa" ? "평점 (4.5 만점)" : "학점"}>
                        <input required type="number" inputMode="decimal" step={c.type === "minGpa" ? "0.01" : "1"} value={c.value} onChange={(e) => patchCondition(i, { value: e.target.value })} className={`${field} bg-white`} />
                      </Field>
                    )}
                    {c.type === "maxIncomeBracket" && (
                      <Field label="이 구간 이하">
                        <select value={c.value} onChange={(e) => patchCondition(i, { value: e.target.value })} className={`${field} bg-white`}>
                          <option value="">고르기</option><option value="0">기초·차상위</option>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}구간</option>)}
                        </select>
                      </Field>
                    )}
                    {c.type === "semester" && (
                      <>
                        <Field label="몇 학기부터"><input required type="number" min={1} max={12} value={c.min} onChange={(e) => patchCondition(i, { min: e.target.value })} className={`${field} bg-white`} /></Field>
                        <Field label="몇 학기까지"><input required type="number" min={1} max={12} value={c.max} onChange={(e) => patchCondition(i, { max: e.target.value })} className={`${field} bg-white`} /></Field>
                      </>
                    )}
                    {(c.type === "major" || c.type === "residence") && (
                      <Field label={c.type === "major" ? "학과 (쉼표로 구분)" : "시·도 (쉼표로 구분)"}>
                        <input required value={c.values} onChange={(e) => patchCondition(i, { values: e.target.value })} className={`${field} bg-white`} />
                      </Field>
                    )}
                    {c.type === "other" && (
                      <Field label="무엇을 확인해야 하나요?"><input required value={c.label} onChange={(e) => patchCondition(i, { label: e.target.value })} className={`${field} bg-white`} /></Field>
                    )}
                  </div>
                  <Field label="근거 문장 (공고 원문 그대로)"><textarea rows={2} value={c.evidence} onChange={(e) => patchCondition(i, { evidence: e.target.value })} className={`${field} bg-white py-2`} /></Field>
                </fieldset>
              ))}
              <button type="button" className={btnGhost} onClick={() => patch({ conditions: [...draft.conditions, emptyCondition()] })}>
                <Icon name="plus" />조건 추가
              </button>
            </Card>

            <div className="flex flex-col gap-3 sm:flex-row-reverse">
              <button type="submit" className={btnPrimary}>저장하기</button>
              <button type="button" className={btnGhost} onClick={() => { setDraft(null); setMessage(""); }}>취소</button>
            </div>
            <p className="text-sm text-ink-soft">저장하면 초안(또는 보류) 상태가 돼요. 목록에서 내용을 다시 확인한 뒤 승인해 주세요.</p>
          </form>
        )}
      </div>
    </main>
  );
}
