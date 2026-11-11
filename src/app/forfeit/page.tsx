"use client";

import { useState } from "react";
import { Boo } from "@/components/Boo";
import { btnPrimary, Card, Compare, NoProfile, Sheet, Shell, SourceLine, StatusBadge, Term } from "@/components/ui";
import { courseType, CURRICULUM } from "@/lib/data";
import { CAMPUS_LINES, nationalText } from "@/lib/explain";
import { useProfile } from "@/lib/profile";
import { FORFEIT_CAP, forfeitPreview, isRequired, lastSemester, type CatalogCourse, type Status, type TakenCourse } from "@/lib/rules";

type Row = CatalogCourse & TakenCourse;

function CourseList({ recent, older, last, selected, onPick }: { recent: Row[]; older: Row[]; last: number; selected: string | null; onPick: (id: string) => void }) {
  const row = (r: Row) => (
    <li key={r.id}>
      <button
        type="button"
        aria-pressed={selected === r.id}
        onClick={() => onPick(r.id)}
        className={`flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 text-left transition-transform duration-100 active:scale-[0.98] ${
          selected === r.id ? "bg-primary text-white" : "bg-surface-soft lg:bg-white"
        }`}
      >
        <span className="min-w-0">
          <span className="block font-bold">{r.name}</span>
          <span className={`text-sm ${selected === r.id ? "text-white/80" : "text-ink-soft"}`}>
            {r.credits}학점 · {courseType(r)}
          </span>
        </span>
        <span className="shrink-0 text-xl font-extrabold tabular-nums">{r.grade}</span>
      </button>
    </li>
  );
  return (
    <>
      <h3 className="mb-2 text-sm font-semibold text-ink-soft">직전 학기({last}학기)</h3>
      <ul className="flex flex-col gap-2">{recent.map(row)}</ul>
      {older.length > 0 && (
        <details className="mt-3">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-primary-dark">이전 학기 과목 {older.length}개 보기</summary>
          <ul className="mt-2 flex flex-col gap-2">{older.map(row)}</ul>
        </details>
      )}
    </>
  );
}

export default function Forfeit() {
  const profile = useProfile();
  const [selected, setSelected] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  if (profile === undefined) return null;
  if (profile === null) return <Shell><NoProfile /></Shell>;

  const last = lastSemester(profile);
  const rows = profile.courses.flatMap((t) => {
    const c = CURRICULUM.catalog.find((c) => c.id === t.id);
    return c ? [{ ...c, ...t }] : [];
  });
  const list = (
    <CourseList
      recent={rows.filter((r) => r.semester === last)}
      older={rows.filter((r) => r.semester !== last).reverse()}
      last={last}
      selected={selected}
      onPick={(id) => {
        setSelected(id);
        setPicking(false);
      }}
    />
  );
  const p = selected ? forfeitPreview(profile, CURRICULUM, selected) : null;

  const worse = !!p && p.national.before === "ok" && p.national.after === "fail";
  const bad = !!p && (!p.eligible || worse);
  const dropsRequired = !!p && p.graduation.some((g) => isRequired(g.before.key));
  // 신청 가능 여부: 안 되는 이유가 있으면 불가, 우리가 판정 못 한 게 있으면 확인 필요
  const eligibility: Status = !p || !p.eligible ? "fail" : p.cautions.length ? "check" : "ok";
  const eligibilityLabel = { ok: "가능", check: "확인 필요", fail: "불가" }[eligibility as "ok" | "check" | "fail"];
  const headline = !p
    ? ""
    : !p.eligible
      ? "이 과목은 포기 신청을 할 수 없어요."
      : p.cautions.length
        ? "신청할 수 있는지 먼저 확인이 필요해요."
        : worse
        ? p.gpa.after > p.gpa.before
          ? "성적표 평점은 오르지만, 국가장학금 기준에는 못 미치게 돼요."
          : "포기하면 국가장학금 기준에 못 미치게 돼요."
        : dropsRequired
          ? "필수 과목이라 포기하면 다시 들어야 해요."
          : "큰 문제는 없어 보여요. 아래 내용을 한 번 확인해 주세요.";

  return (
    <Shell>
      <div className="lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start lg:gap-10 xl:grid-cols-[22rem_minmax(0,1fr)]">
        {/* 넓은 화면: 과목 목록이 왼쪽에 늘 보여요 */}
        <aside className="hidden lg:sticky lg:top-10 lg:-m-1 lg:block lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto lg:p-1" aria-label="포기할 과목">
          <h2 className="mb-4 text-xl font-bold">포기할 과목</h2>
          {list}
        </aside>

        <div>
          <h1 className="text-[28px] leading-tight font-extrabold">포기하면 뭐가 달라질까요?</h1>
          <p className="mt-2 leading-relaxed text-ink-soft">
            <Term word="학점포기가 뭐예요?">
              이미 성적을 받은 과목의 성적을 지우는 제도예요. 2026-2학기부터 등록학기 3회 이상(2-1학기 이상) 재학생이 총 {FORFEIT_CAP}학점까지 신청할 수 있고, 전공필수 과목도 포기할 수 있어요.
            </Term>
          </p>

          {!p && (
            <Card className="mt-6 flex flex-col items-center gap-5 py-8 text-center">
              <Boo moment="thinking" size={130} />
              <p className="text-lg leading-relaxed">과목을 고르면 신청하기 전에 달라지는 걸 보여 드릴게요.</p>
              <button type="button" className={`${btnPrimary} lg:hidden`} onClick={() => setPicking(true)}>
                포기할 과목 고르기
              </button>
              <p className="hidden text-ink-soft lg:block">왼쪽 목록에서 과목을 골라 주세요.</p>
            </Card>
          )}

          {p && (
            <div className="mt-6 flex flex-col gap-8">
              {/* 좁은 화면: 고른 과목과 바꾸기 버튼 */}
              <Card className="flex items-center justify-between gap-3 lg:hidden">
                <div className="min-w-0">
                  <p className="font-bold">{p.course.name}</p>
                  <p className="text-sm text-ink-soft">
                    {p.course.credits}학점 · {courseType(p.course)} · {p.course.grade}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPicking(true)}
                  className="flex min-h-11 shrink-0 cursor-pointer items-center rounded-xl bg-primary-tint px-4 font-bold text-primary-dark transition-transform duration-100 active:scale-[0.96]"
                >
                  과목 바꾸기
                </button>
              </Card>

              {/* 한 줄 결론 */}
              <section aria-live="polite" className={`rounded-3xl p-5 ${bad ? "bg-fail-tint" : "bg-primary-tint"}`}>
                <div className="flex items-center gap-4">
                  <Boo moment={bad ? "problem" : "explaining"} size={bad ? 112 : 84} />
                  <p className="text-xl leading-snug font-bold">{headline}</p>
                </div>
                <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-ink/10 pt-4">
                  <li><StatusBadge status={eligibility} label={`신청 ${eligibilityLabel}`} /></li>
                  <li><StatusBadge status={p.graduation.length ? "warn" : "ok"} label={p.graduation.length ? "졸업요건 주의" : "졸업요건 영향 없음"} /></li>
                  <li>
                    <StatusBadge
                      status={p.national.after}
                      label={`국가장학금 ${p.national.after === "ok" ? "충족" : p.national.after === "fail" ? "미충족" : "확인 필요"}`}
                    />
                  </li>
                  <li><StatusBadge status="ok" label="교내장학금 영향 없음" /></li>
                </ul>
              </section>

              <section aria-labelledby="eligible-heading">
                <h2 id="eligible-heading" className="text-xl font-bold">신청할 수 있나요?</h2>
                <Card className="mt-3">
                  <div className="flex justify-end">
                    <StatusBadge status={eligibility} label={eligibilityLabel} />
                  </div>
                  <Compare label="누적 포기학점" before={p.capBefore} after={p.capAfter} suffix={`/ ${FORFEIT_CAP}학점`} tone={p.capAfter > FORFEIT_CAP ? "fail" : "ink"} />
                  {p.reasons.map((r) => (
                    <p key={r} className="mt-2 leading-relaxed">{r}</p>
                  ))}
                  {p.cautions.map((c) => (
                    <p key={c} className="mt-2 leading-relaxed">{c}</p>
                  ))}
                  {eligibility === "ok" && <p className="mt-2 leading-relaxed">재수강 과목·외부 인정학점 같은 제외 대상이 아니에요.</p>}
                  <p className="mt-2 text-sm text-ink-soft">휴학생, 수료생(졸업대기 포함), 졸업생은 신청할 수 없어요.</p>
                  <SourceLine source={CURRICULUM.sources.forfeit} />
                </Card>
              </section>

              <section aria-labelledby="grad-heading">
                <h2 id="grad-heading" className="text-xl font-bold">졸업요건</h2>
                <Card className="mt-3">
                  {p.graduation.length === 0 && <p>달라지는 졸업요건이 없어요.</p>}
                  <div className="divide-y divide-surface/70">
                    {p.graduation.map(({ before, after }) => (
                      <Compare
                        key={before.key}
                        label={before.label}
                        before={before.done}
                        after={after.done}
                        suffix={`/ ${after.need}${after.unit}`}
                        tone={isRequired(before.key) ? "warn" : "ink"}
                      />
                    ))}
                  </div>
                  {p.graduation.length > 0 && (
                    <p className="mt-2 leading-relaxed">{dropsRequired ? "필수 과목이라 다시 들어야 해요. 포기한 과목은 다시 수강할 수 있어요." : "포기한 과목은 나중에 다시 수강할 수 있어요."}</p>
                  )}
                  <SourceLine source={CURRICULUM.sources.credits} />
                </Card>
              </section>

              <section aria-labelledby="scholar-heading">
                <h2 id="scholar-heading" className="text-xl font-bold">성적과 장학금</h2>
                <Card className="mt-3 divide-y divide-surface/70 !py-1">
                  <div className="py-4">
                    <Compare label={`${p.inLastSemester ? "직전 학기" : `${p.course.semester}학기`} 성적표 평점`} before={p.gpa.before} after={p.gpa.after} decimals={2} tone="primary" />
                    <p className="text-sm leading-relaxed text-ink-soft">성적표 평점은 달라지지만, 장학금 심사에는 아래 기준이 따로 적용돼요.</p>
                  </div>

                  <div className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-bold">국가장학금 (Ⅰ유형)</h3>
                      <span className="flex flex-wrap items-center justify-end gap-1.5">
                        <StatusBadge status={p.national.before} />
                        <span className="sr-only">에서 포기하면</span>
                        <span aria-hidden className="text-ink-soft">→</span>
                        <StatusBadge status={p.national.after} />
                      </span>
                    </div>
                    <Compare label="직전 학기 이수학점" before={p.national.creditsBefore} after={p.national.creditsAfter} suffix="학점" tone={p.national.after === "fail" ? "fail" : "ink"} />
                    <p className="leading-relaxed">{nationalText(p, profile.nationalScore)}</p>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                      졸업학기, 성적유보학기, 교환, 인정학점, F학점, 재수강은 별도 규정이 적용되고, 성적 기준은 학자금 지원구간마다 달라요. 해당하면 장학팀(서울 02-2173-2137)에 확인해 주세요.
                    </p>
                    <SourceLine source={CURRICULUM.sources.national} />
                  </div>

                  <div className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-bold">교내장학금</h3>
                      <StatusBadge status="ok" label="영향 없음" />
                    </div>
                    <p className="mt-1 leading-relaxed">
                      포기하기 전의 {p.campus.credits}학점 · 평점 {p.campus.gpa.toFixed(2)} 기준으로 심사해요.
                    </p>
                    <ul className="mt-2 flex flex-col gap-1">
                      {CAMPUS_LINES.map((l) => (
                        <li key={l.key} className="flex items-center justify-between gap-3 text-sm">
                          <span className="text-ink-soft">{l.label}</span>
                          <StatusBadge status={p.campus[l.key]} />
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-sm text-ink-soft">장학 종류별 추가 요건은 매 학기 신청 공지를 확인해 주세요.</p>
                    <SourceLine source={CURRICULUM.sources.campus} />
                  </div>

                  <div className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-bold">교외장학금</h3>
                      <StatusBadge status="check" />
                    </div>
                    <p className="mt-1 leading-relaxed">장학기관마다 심사 기준이 달라요. 받고 있거나 신청할 장학금의 공고를 확인해 주세요.</p>
                    <SourceLine source={CURRICULUM.sources.scholarship} />
                  </div>
                </Card>
              </section>

              <p className="text-sm leading-relaxed text-ink-soft">미리 보기일 뿐, 실제 신청은 되지 않아요. 최종 판단은 학교 공지와 담당 부서 안내를 따라 주세요.</p>
            </div>
          )}
        </div>
      </div>

      <Sheet open={picking} onClose={() => setPicking(false)} title="포기할 과목 고르기">
        {list}
      </Sheet>
    </Shell>
  );
}
