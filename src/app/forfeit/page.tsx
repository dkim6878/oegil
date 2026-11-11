"use client";

import { motion } from "framer-motion";
import { useState, type ReactNode } from "react";
import { Boo } from "@/components/Boo";
import { AnimatedNumber, Card, NoProfile, Shell, SourceLine, StatusBadge, Term } from "@/components/ui";
import { courseType, CURRICULUM } from "@/lib/data";
import { useProfile } from "@/lib/profile";
import { FORFEIT_CAP, forfeitPreview, lastSemester, NATIONAL_MIN_CREDITS, type CatalogCourse, type TakenCourse } from "@/lib/rules";

function BeforeAfter({ before, after }: { before: ReactNode; after: ReactNode }) {
  return (
    <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
      <div>
        <p className="text-sm font-bold text-ink-soft">지금</p>
        <p className="text-3xl font-extrabold text-ink-soft tabular-nums">{before}</p>
      </div>
      <span aria-hidden className="pb-1 text-2xl text-ink-soft">→</span>
      <div>
        <p className="text-sm font-bold text-primary-dark">포기하면</p>
        <p className="text-3xl font-extrabold tabular-nums">{after}</p>
      </div>
    </div>
  );
}

export default function Forfeit() {
  const profile = useProfile();
  const [selected, setSelected] = useState<string | null>(null);
  if (profile === undefined) return null;
  if (profile === null) return <Shell><NoProfile /></Shell>;

  const last = lastSemester(profile);
  const rows = profile.courses.flatMap((t) => {
    const c = CURRICULUM.catalog.find((c) => c.id === t.id);
    return c ? [{ ...c, ...t }] : [];
  });
  const recent = rows.filter((r) => r.semester === last);
  const older = rows.filter((r) => r.semester !== last).reverse();
  const p = selected ? forfeitPreview(profile, CURRICULUM, selected) : null;

  const row = (r: CatalogCourse & TakenCourse) => (
    <li key={r.id}>
      <button
        type="button"
        aria-pressed={selected === r.id}
        onClick={() => setSelected(r.id)}
        className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 text-left transition active:translate-y-0.5 ${
          selected === r.id ? "border-primary bg-primary-tint" : "border-surface bg-white"
        }`}
      >
        <span>
          <span className="block font-bold">{r.name}</span>
          <span className="text-sm text-ink-soft">
            {r.credits}학점 · {courseType(r)}
          </span>
        </span>
        <span className="text-xl font-extrabold">{r.grade}</span>
      </button>
    </li>
  );

  const worse = p && p.national.before === "ok" && p.national.after === "fail";
  const headline = !p
    ? null
    : !p.eligible
      ? "이 과목은 포기 신청을 할 수 없어요."
      : worse
        ? "성적표 평점은 오르지만, 국가장학금 기준에는 못 미치게 돼요."
        : p.graduation.some((g) => g.before.unit === "과목")
          ? "필수 과목이라 포기하면 다시 들어야 해요."
          : "큰 문제는 없어 보여요. 아래 내용을 한 번 확인해 주세요.";

  return (
    <Shell>
      <div className="lg:grid lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-10">
      <div className="lg:sticky lg:top-10 lg:-m-1 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto lg:p-1">
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">
        어떤 과목을
        <br />
        포기할까 고민돼요?
      </h1>
      <p className="mt-2 leading-relaxed text-ink-soft">
        <Term word="학점포기가 뭐예요?">
          이미 성적을 받은 과목의 성적을 지우는 제도예요. 2026-2학기부터 등록학기 3회 이상(2-1학기 이상) 재학생이 총 {FORFEIT_CAP}학점까지 신청할 수 있고, 전공필수 과목도 포기할 수 있어요.
        </Term>
      </p>

      <h2 className="mt-6 mb-2 font-bold text-ink-soft">직전 학기({last}학기) 과목</h2>
      <ul className="flex flex-col gap-2">{recent.map(row)}</ul>
      {older.length > 0 && (
        <details className="mt-3">
          <summary className="flex min-h-11 cursor-pointer items-center font-bold text-primary-dark">이전 학기 과목 {older.length}개 보기</summary>
          <ul className="mt-2 flex flex-col gap-2">{older.map(row)}</ul>
        </details>
      )}

      </div>
      <div>
      {!p && (
        <div className="mt-8 lg:mt-0">
          <Boo moment="thinking" size={96} bubbleSide="right" bubble="과목을 고르면 신청하기 전에 달라지는 걸 보여 드릴게요." />
        </div>
      )}

      {p && (
        <motion.div key={p.course.id} aria-live="polite" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-8 flex flex-col gap-3 lg:mt-0">
          <Boo moment={!p.eligible || worse ? "problem" : "explaining"} size={!p.eligible || worse ? 150 : 96} bubble={headline ?? undefined} bubbleSide={!p.eligible || worse ? "bottom" : "right"} />

          <Card>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-ink-soft">신청할 수 있나요?</h3>
              <StatusBadge status={p.eligible ? "ok" : "fail"} label={p.eligible ? "가능" : "불가"} />
            </div>
            <p className="mt-1 text-lg font-bold">
              누적 포기 {p.capBefore} → {p.capAfter} / {FORFEIT_CAP}학점
            </p>
            {p.reasons.map((r) => (
              <p key={r} className="mt-2 leading-relaxed">{r}</p>
            ))}
            {p.eligible && <p className="mt-2 leading-relaxed">재수강 과목·외부 인정학점 같은 제외 대상이 아니에요.</p>}
            <p className="mt-2 text-sm text-ink-soft">휴학생, 수료생(졸업대기 포함), 졸업생은 신청할 수 없어요.</p>
            <SourceLine source={CURRICULUM.sources.forfeit} />
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-ink-soft">졸업요건</h3>
              <StatusBadge status={p.graduation.length ? "warn" : "ok"} label={p.graduation.length ? "주의" : "영향 없음"} />
            </div>
            {p.graduation.length === 0 && <p className="mt-2">달라지는 졸업요건이 없어요.</p>}
            {p.graduation.map(({ before, after }) => (
              <div key={before.key} className="mt-3 border-t border-surface/70 pt-3 first:border-0">
                <p className="font-bold">{before.label}</p>
                <BeforeAfter
                  before={<>{before.done}<span className="text-lg"> / {before.need}{before.unit}</span></>}
                  after={<><AnimatedNumber from={before.done} to={after.done} /><span className="text-lg text-ink-soft"> / {after.need}{after.unit}</span></>}
                />
              </div>
            ))}
            {p.graduation.length > 0 && <p className="mt-3 leading-relaxed">포기한 과목은 나중에 다시 수강할 수 있어요.</p>}
            <SourceLine source={CURRICULUM.sources.credits} />
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-ink-soft">{p.inLastSemester ? "직전 학기" : `${p.course.semester}학기`} 성적표 평점</h3>
              <StatusBadge status="info" />
            </div>
            <BeforeAfter before={p.gpa.before.toFixed(2)} after={<AnimatedNumber from={p.gpa.before} to={p.gpa.after} decimals={2} />} />
            <p className="mt-3 leading-relaxed">성적표 평점은 달라지지만, 장학금 심사에는 아래 기준이 따로 적용돼요.</p>
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-ink-soft">국가장학금 (Ⅰ유형)</h3>
              <span className="flex flex-wrap items-center justify-end gap-1">
                <StatusBadge status={p.national.before} />
                <span aria-hidden>→</span>
                <span className="sr-only">포기하면</span>
                <StatusBadge status={p.national.after} />
              </span>
            </div>
            <p className="mt-3 font-bold">직전 학기 이수학점</p>
            <BeforeAfter
              before={<>{p.national.creditsBefore}<span className="text-lg">학점</span></>}
              after={<><AnimatedNumber from={p.national.creditsBefore} to={p.national.creditsAfter} /><span className="text-lg text-ink-soft">학점</span></>}
            />
            <p className="mt-3 leading-relaxed">
              {!p.inLastSemester
                ? "직전 학기 과목이 아니에요. 포기 전 성적으로 이미 장학 심사를 받았다면 달라지지 않지만, 내 경우가 맞는지는 장학팀에 확인해 주세요."
                : profile.nationalScore === undefined
                  ? "학교가 산출한 100점 만점 성적이 있어야 판정할 수 있어요. 4.5 평점을 임의로 환산하지 않아요."
                  : p.national.after === "fail"
                    ? `최소 ${NATIONAL_MIN_CREDITS}학점 기준에 ${Math.max(0, NATIONAL_MIN_CREDITS - p.national.creditsAfter)}학점 모자라요. 포기한 과목의 학점은 빠지고, 성적(${profile.nationalScore}점)은 그대로 포함돼요.`
                    : `최소 ${NATIONAL_MIN_CREDITS}학점 기준을 계속 채워요. 성적(${profile.nationalScore}점)은 그대로 포함돼요.`}
            </p>
            <p className="mt-2 text-sm text-ink-soft">졸업학기, 성적유보학기, 교환, 인정학점, F학점, 재수강은 별도 규정이 적용되고, 성적 기준은 학자금 지원구간마다 달라요. 해당하면 장학팀(서울 02-2173-2137)에 확인해 주세요.</p>
            <SourceLine source={CURRICULUM.sources.scholarship} />
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-ink-soft">교내장학금</h3>
              <StatusBadge status="ok" label="영향 없음" />
            </div>
            <p className="mt-2 leading-relaxed">
              포기하기 전의 {p.campus.credits}학점 · 평점 {p.campus.gpa.toFixed(2)} 기준으로 심사해요.
            </p>
            <SourceLine source={CURRICULUM.sources.scholarship} />
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-ink-soft">교외장학금</h3>
              <StatusBadge status="check" />
            </div>
            <p className="mt-2 leading-relaxed">장학기관마다 심사 기준이 달라요. 받고 있거나 신청할 장학금의 공고를 확인해 주세요.</p>
            <SourceLine source={CURRICULUM.sources.scholarship} />
          </Card>

          <p className="text-sm leading-relaxed text-ink-soft">미리 보기일 뿐, 실제 신청은 되지 않아요. 최종 판단은 학교 공지와 담당 부서 안내를 따라 주세요.</p>
        </motion.div>
      )}
      </div>
      </div>
    </Shell>
  );
}
