"use client";

import { useEffect, useState } from "react";
import { Boo } from "@/components/Boo";
import { Card, Icon, NoProfile, Shell, SourceLine, StatusBadge, Term, useWide } from "@/components/ui";
import { CURRICULUM } from "@/lib/data";
import { saveProfile, useProfile } from "@/lib/profile";
import type { Status } from "@/lib/rules";
import { matchNotice, VERDICT_LABEL, type ConditionResult, type Notice, type Verdict } from "@/lib/scholarships";

// 공고는 서버에서 받아 오고, 조건 비교는 이 기기에서 해요. 학생 정보는 서버로 보내지 않습니다.

const VERDICT_STATUS: Record<Verdict, Status> = { match: "ok", check: "check", partial: "fail" };
const RESULT: Record<ConditionResult["result"], { icon: "check" | "x" | "question"; cls: string; label: string }> = {
  pass: { icon: "check", cls: "text-ok", label: "충족" },
  fail: { icon: "x", cls: "text-fail", label: "미충족" },
  unknown: { icon: "question", cls: "text-check", label: "확인 필요" },
};
const REGIONS = ["서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종", "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];
const select = "min-h-12 w-full rounded-2xl bg-surface-soft px-3";
const SAVED_KEY = "oegil.saved.v1"; // 저장한 공고도 이 기기에만 남아요
const FILTERS = [
  { key: "all", label: "전체" },
  { key: "match", label: "조건 일치" },
  { key: "saved", label: "저장함" },
] as const;

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export default function Scholarships() {
  const profile = useProfile();
  const wide = useWide();
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      return JSON.parse((typeof window !== "undefined" && localStorage.getItem(SAVED_KEY)) || "[]");
    } catch {
      return [];
    }
  });
  const toggleSaved = (id: string) => {
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    setSaved(next);
  };

  useEffect(() => {
    fetch("/api/notices")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load"))))
      .then((d: { notices: Notice[] }) => setNotices(d.notices))
      .catch(() => setFailed(true));
  }, []);

  if (profile === undefined) return null;
  if (profile === null) return <Shell><NoProfile /></Shell>;

  const today = new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD (이 기기의 날짜)
  const q = query.trim().toLowerCase();
  const all = (notices ?? []).map((n) => ({ n, m: matchNotice(profile, CURRICULUM, n, today) }));
  const open = all.filter(({ m }) => !m.closed);
  const rows = all
    .filter(({ n }) => !q || `${n.title} ${n.org} ${n.kind}`.toLowerCase().includes(q))
    .filter(({ n, m }) => filter === "all" || (filter === "match" ? m.verdict === "match" && !m.closed : saved.includes(String(n.id))))
    .sort((a, b) => Number(a.m.closed) - Number(b.m.closed));

  return (
    <Shell wide>
      {/* 넓은 화면: 왼쪽에 공고, 오른쪽 칸에 내 조건·요약·저장한 공고 */}
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-x-10">
      <div className="xl:col-start-1">
      <h1 className="text-[28px] leading-tight font-extrabold">맞춤 장학금</h1>
      <p className="mt-2 leading-relaxed text-ink-soft">
        팀이 확인한 공고만 내 조건과 비교해요.{" "}
        <Term word="판정은 이렇게 해요">
          모든 조건을 확인해서 통과했을 때만 &lsquo;조건 일치&rsquo;라고 해요. 하나라도 확인할 수 없으면 &lsquo;추가 확인 필요&rsquo;, 맞지 않는 조건이 있으면 &lsquo;일부 조건 미충족&rsquo;이에요.
        </Term>
      </p>

      <label className="mt-5 block">
        <span className="sr-only">공고 검색</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="공고 이름·기관으로 찾기" className="glass min-h-12 w-full rounded-full px-5 placeholder:text-ink-soft" />
      </label>

      <div role="group" aria-label="공고 골라 보기" className="mt-3 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`min-h-11 cursor-pointer rounded-full px-4 text-[15px] font-bold transition-transform duration-100 active:scale-95 ${filter === f.key ? "bg-ink text-white" : "glass text-ink"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      </div>

      <aside aria-label="내 조건과 요약" className="xl:sticky xl:top-10 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:flex xl:flex-col xl:gap-4">
      <Card className="mt-4 xl:mt-0">
        <h2 className="font-bold">더 정확히 보고 싶다면</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">원할 때만 입력해요. 이 기기에만 저장되고 서버로 보내지 않아요.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink-soft">소득구간</span>
            <select
              className={select}
              value={profile.incomeBracket ?? ""}
              onChange={(e) => saveProfile({ ...profile, incomeBracket: e.target.value === "" ? undefined : Number(e.target.value) })}
            >
              <option value="">입력 안 함</option>
              <option value="0">기초·차상위</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}구간</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink-soft">거주지</span>
            <select className={select} value={profile.residence ?? ""} onChange={(e) => saveProfile({ ...profile, residence: e.target.value || undefined })}>
              <option value="">입력 안 함</option>
              {REGIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
        </div>
      </Card>
      {wide && notices !== null && (
        <>
          <Card>
            <h2 className="font-bold">지금 신청할 수 있는 공고 <span className="tabular-nums">{open.length}</span>건</h2>
            <dl className="mt-3 flex flex-col gap-2">
              {(["match", "check", "partial"] as const).map((v) => (
                <div key={v} className="flex items-center justify-between gap-3">
                  <dt><StatusBadge status={VERDICT_STATUS[v]} label={VERDICT_LABEL[v]} /></dt>
                  <dd className="text-lg font-extrabold tabular-nums">{open.filter(({ m }) => m.verdict === v).length}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card>
            <h2 className="font-bold">저장한 공고</h2>
            {all.filter(({ n }) => saved.includes(String(n.id))).length === 0 ? (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">공고 오른쪽 위의 책갈피를 누르면 여기에 모여요. 이 기기에만 저장돼요.</p>
            ) : (
              <ul className="mt-2 flex flex-col divide-y divide-surface/70">
                {all.filter(({ n }) => saved.includes(String(n.id))).map(({ n, m }) => (
                  <li key={n.id} className="py-2.5">
                    <p className="leading-snug font-semibold">{n.title}</p>
                    <p className="mt-0.5 text-sm text-ink-soft tabular-nums">{m.closed ? "마감됨" : n.deadline ? `마감 ${n.deadline}` : "마감일 확인 필요"}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
      </aside>

      <div className="mt-5 xl:col-start-1">
        {failed && <p role="alert" className="rounded-3xl bg-fail-tint p-4 font-semibold text-fail">공고를 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>}
        {!failed && notices === null && <p className="text-ink-soft">공고를 불러오는 중이에요…</p>}
        {notices !== null && rows.length === 0 && (
          <div className="flex justify-center py-10">
            <Boo moment="empty" size={160} bubble={q ? "찾는 공고가 없어요. 다른 말로 찾아볼까요?" : filter === "saved" ? "아직 저장한 공고가 없어요." : filter === "match" ? "지금은 조건이 모두 맞는 공고가 없어요." : "아직 확인을 마친 공고가 없어요."} />
          </div>
        )}

        <ul className="flex flex-col gap-5 min-[1400px]:grid min-[1400px]:grid-cols-2 min-[1400px]:items-start">
          {rows.map(({ n, m }) => {
            const left = n.deadline ? days(today, n.deadline) : null;
            const isSaved = saved.includes(String(n.id));
            return (
              <li key={n.id}>
                <Card className={`!p-0 ${m.closed ? "opacity-60" : ""}`}>
                  {/* 게시물 머리: 기관, 종류·마감, 저장 */}
                  <div className="flex items-center gap-3 py-3 pr-2 pl-4">
                    <span aria-hidden className={`shrink-0 rounded-full p-[2.5px] ${m.closed ? "bg-ink/15" : "ring-grad"}`}>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-primary-tint font-extrabold text-primary-dark">{(n.org || n.title).trim().charAt(0)}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{n.org || "장학 공고"}</p>
                      <p className="truncate text-sm text-ink-soft tabular-nums">
                        {[n.kind, n.deadline && `마감 ${n.deadline}${left !== null && left >= 0 ? ` (${left === 0 ? "오늘" : `${left}일 남음`})` : ""}`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={isSaved}
                      aria-label={`${n.title} 저장`}
                      onClick={() => toggleSaved(String(n.id))}
                      className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-100 active:scale-90 ${isSaved ? "text-primary" : "text-ink-soft"}`}
                    >
                      <Icon name="bookmark" className={`h-6 w-6 ${isSaved ? "fill-current" : ""}`} />
                    </button>
                  </div>

                  <div className="border-t border-surface/60 px-5 pt-4 pb-5">
                    {m.closed ? <StatusBadge status="check" label="마감됨" /> : <StatusBadge status={VERDICT_STATUS[m.verdict]} label={VERDICT_LABEL[m.verdict]} />}
                    <h2 className="mt-2 text-lg leading-snug font-bold">{n.title}</h2>
                    {n.sample && <p className="mt-2 w-fit rounded-full bg-accent-tint px-2.5 py-1 text-xs font-bold text-accent">화면 설명용 가상 공고</p>}

                    <ul className="mt-4 flex flex-col gap-2">
                      {m.results.length === 0 && <li className="text-ink-soft">조건을 아직 정리하지 못한 공고예요. 원문을 확인해 주세요.</li>}
                      {m.results.map((r, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Icon name={RESULT[r.result].icon} className={`mt-1 h-4 w-4 ${RESULT[r.result].cls}`} />
                          <span>
                            <span className="sr-only">{RESULT[r.result].label}: </span>
                            {r.text}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <dl className="mt-4 grid gap-1 border-t border-surface/70 pt-3 text-sm">
                      {(
                        [["금액", n.amount], ["제출서류", n.documents], ["비고", n.notes]] as const
                      ).map(([k, v]) => v && (
                        <div key={k} className="flex gap-3">
                          <dt className="w-14 shrink-0 font-semibold text-ink-soft">{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <SourceLine
                      source={{
                        title: "공고 원문 보기",
                        url: n.url,
                        evidence: n.conditions.map((c) => c.evidence).filter(Boolean).join(" / ") || "근거 문장이 아직 등록되지 않았어요.",
                        checked: n.checkedAt,
                        version: `공고 v${n.version}${n.reviewedBy ? ` · 검수 ${n.reviewedBy}` : ""}`,
                      }}
                    />
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
      </div>
    </Shell>
  );
}
