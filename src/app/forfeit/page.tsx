"use client";

import { useState } from "react";
import { Boo } from "@/components/Boo";
import { btnPrimary, Card, Compare, Icon, NoProfile, Ring, Sheet, Shell, SourceLine, StatusBadge, Story, Term, useWide, type IconName, type Slide } from "@/components/ui";
import { courseType, CURRICULUM } from "@/lib/data";
import { CAMPUS_LINES, nationalText, STATUS_LABEL } from "@/lib/explain";
import { useProfile } from "@/lib/profile";
import { FORFEIT_CAP, forfeitPreview, isRequired, lastSemester, type CatalogCourse, type Status, type TakenCourse } from "@/lib/rules";

// 위: 직전 학기 과목이 동그라미로 한 줄. 과목을 고르면 결론이 게시물 한 장으로 나오고,
// 자세한 내용은 스토리처럼 한 장씩 넘겨 봐요. 넓은 화면에서는 네 장을 옆에 한꺼번에 펼쳐 보여줘요.

type Row = CatalogCourse & TakenCourse;

const STATUS_ICON: Record<Status, IconName> = { ok: "check", warn: "alert", fail: "x", check: "question", info: "info" };
const STATUS_TEXT: Record<Status, string> = { ok: "text-ok", warn: "text-warn", fail: "text-fail", check: "text-check", info: "text-primary-dark" };

export default function Forfeit() {
  const profile = useProfile();
  const wide = useWide();
  const [selected, setSelected] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [story, setStory] = useState<number | null>(null);
  if (profile === undefined) return null;
  if (profile === null) return <Shell><NoProfile /></Shell>;

  const last = lastSemester(profile);
  const rows: Row[] = profile.courses.flatMap((t) => {
    const c = CURRICULUM.catalog.find((c) => c.id === t.id);
    return c ? [{ ...c, ...t }] : [];
  });
  const recent = rows.filter((r) => r.semester === last);
  const older = rows.filter((r) => r.semester !== last).reverse();
  const pickedOlder = older.find((r) => r.id === selected);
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

  // 동그라미 하나가 스토리 한 장이에요 (순서가 같아요)
  const topics: { label: string; status: Status; text: string }[] = p
    ? [
        { label: "신청", status: eligibility, text: eligibilityLabel },
        { label: "졸업요건", status: p.graduation.length ? "warn" : "ok", text: p.graduation.length ? "주의" : "영향 없음" },
        { label: "국가장학금", status: p.national.after, text: STATUS_LABEL[p.national.after] },
        { label: "교내장학금", status: "ok", text: "영향 없음" },
      ]
    : [];

  const slides: Slide[] = p
    ? [
        {
          key: "eligible",
          title: "신청할 수 있나요?",
          body: (
            <>
              <StatusBadge status={eligibility} label={eligibilityLabel} />
              <Compare label="누적 포기학점" before={p.capBefore} after={p.capAfter} suffix={`/ ${FORFEIT_CAP}학점`} tone={p.capAfter > FORFEIT_CAP ? "fail" : "ink"} />
              {[...p.reasons, ...p.cautions].map((r) => (
                <p key={r} className="mt-2 leading-relaxed">{r}</p>
              ))}
              {eligibility === "ok" && <p className="mt-2 leading-relaxed">재수강 과목·외부 인정학점 같은 제외 대상이 아니에요.</p>}
              <p className="mt-2 text-sm text-ink-soft">휴학생, 수료생(졸업대기 포함), 졸업생은 신청할 수 없어요.</p>
              <SourceLine source={CURRICULUM.sources.forfeit} />
            </>
          ),
        },
        {
          key: "graduation",
          title: "졸업요건",
          body: (
            <>
              {p.graduation.length === 0 && <p>달라지는 졸업요건이 없어요.</p>}
              <div className="divide-y divide-surface/70">
                {p.graduation.map(({ before, after }) => (
                  <Compare key={before.key} label={before.label} before={before.done} after={after.done} suffix={`/ ${after.need}${after.unit}`} tone={isRequired(before.key) ? "warn" : "ink"} />
                ))}
              </div>
              {p.graduation.length > 0 && (
                <p className="mt-2 leading-relaxed">{dropsRequired ? "필수 과목이라 다시 들어야 해요. 포기한 과목은 다시 수강할 수 있어요." : "포기한 과목은 나중에 다시 수강할 수 있어요."}</p>
              )}
              <SourceLine source={CURRICULUM.sources.credits} />
            </>
          ),
        },
        {
          key: "national",
          title: "성적과 국가장학금 (Ⅰ유형)",
          body: (
            <>
              <Compare label={`${p.inLastSemester ? "직전 학기" : `${p.course.semester}학기`} 성적표 평점`} before={p.gpa.before} after={p.gpa.after} decimals={2} tone="primary" />
              <p className="text-sm leading-relaxed text-ink-soft">성적표 평점은 달라지지만, 장학금 심사에는 아래 기준이 따로 적용돼요.</p>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-surface/70 pt-4">
                <StatusBadge status={p.national.before} />
                <span className="sr-only">에서 포기하면</span>
                <Icon name="arrowRight" className="h-4 w-4 text-ink-soft" />
                <StatusBadge status={p.national.after} />
              </div>
              <Compare label="직전 학기 이수학점" before={p.national.creditsBefore} after={p.national.creditsAfter} suffix="학점" tone={p.national.after === "fail" ? "fail" : "ink"} />
              <p className="leading-relaxed">{nationalText(p, profile.nationalScore)}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                졸업학기, 성적유보학기, 교환, 인정학점, F학점, 재수강은 별도 규정이 적용되고, 성적 기준은 학자금 지원구간마다 달라요. 해당하면 장학팀(서울 02-2173-2137)에 확인해 주세요.
              </p>
              <SourceLine source={CURRICULUM.sources.national} />
            </>
          ),
        },
        {
          key: "campus",
          title: "교내·교외 장학금",
          body: (
            <>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-bold">교내장학금</h3>
                <StatusBadge status="ok" label="영향 없음" />
              </div>
              <p className="mt-1 leading-relaxed">
                포기하기 전의 {p.campus.credits}학점 · 평점 {p.campus.gpa.toFixed(2)} 기준으로 심사해요.
              </p>
              <ul className="mt-2 flex flex-col gap-2">
                {CAMPUS_LINES.map((l) => (
                  <li key={l.key} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-ink-soft">{l.label}</span>
                    <StatusBadge status={p.campus[l.key]} />
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-ink-soft">장학 종류별 추가 요건은 매 학기 신청 공지를 확인해 주세요.</p>
              <SourceLine source={CURRICULUM.sources.campus} />
              <div className="mt-4 flex items-start justify-between gap-3 border-t border-surface/70 pt-4">
                <h3 className="font-bold">교외장학금</h3>
                <StatusBadge status="check" />
              </div>
              <p className="mt-1 leading-relaxed">장학기관마다 심사 기준이 달라요. 받고 있거나 신청할 장학금의 공고를 확인해 주세요.</p>
              <SourceLine source={CURRICULUM.sources.scholarship} />
            </>
          ),
        },
      ]
    : [];

  const pick = (id: string) => {
    setSelected(id);
    setPicking(false);
  };
  const circle = (r: Row, size = "h-16 w-16 text-xl") => (
    <span className={`block rounded-full p-[3px] ${selected === r.id ? "ring-grad" : "bg-ink/15"}`}>
      <span className={`flex items-center justify-center rounded-full border-2 border-white bg-white font-extrabold tabular-nums ${size}`}>{r.grade}</span>
    </span>
  );

  return (
    <Shell wide>
      <div className="xl:grid xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start xl:gap-10">
      <div>
      <h1 className="text-[28px] leading-tight font-extrabold">포기하면 뭐가 달라질까요?</h1>
      <p className="mt-2 leading-relaxed text-ink-soft">
        <Term word="학점포기가 뭐예요?">
          이미 성적을 받은 과목의 성적을 지우는 제도예요. 2026-2학기부터 등록학기 3회 이상(2-1학기 이상) 재학생이 총 {FORFEIT_CAP}학점까지 신청할 수 있고, 전공필수 과목도 포기할 수 있어요.
        </Term>
      </p>

      <section aria-labelledby="courses-heading" className="mt-5">
        <h2 id="courses-heading" className="text-sm font-semibold text-ink-soft">직전 학기({last}학기) 과목에서 골라 보세요</h2>
        <ul className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {[...(pickedOlder ? [pickedOlder] : []), ...recent].map((r) => (
            <li key={r.id} className="shrink-0">
              <button type="button" aria-pressed={selected === r.id} onClick={() => pick(r.id)} className="relative flex w-20 cursor-pointer flex-col items-center gap-1.5 transition-transform duration-100 active:scale-95">
                {circle(r)}
                <span className="line-clamp-2 text-center text-xs leading-tight font-semibold">{r.name}</span>
                <span className="sr-only">{r.credits}학점, 성적 {r.grade}</span>
              </button>
            </li>
          ))}
          {older.length > 0 && (
            <li className="shrink-0">
              <button type="button" onClick={() => setPicking(true)} className="flex w-20 cursor-pointer flex-col items-center gap-1.5 transition-transform duration-100 active:scale-95">
                <span className="glass flex h-[4.625rem] w-[4.625rem] items-center justify-center rounded-full">
                  <Icon name="plus" className="h-6 w-6" />
                </span>
                <span className="text-center text-xs leading-tight font-semibold">이전 학기 과목</span>
              </button>
            </li>
          )}
        </ul>
      </section>

      {!p && !wide && (
        <Card className="mt-6 flex flex-col items-center gap-4 py-8 text-center">
          <Boo moment="thinking" size={130} />
          <p className="text-lg leading-relaxed">과목을 고르면 신청하기 전에 달라지는 걸 보여 드릴게요.</p>
        </Card>
      )}

      {p && (
        <Card className="mt-6 overflow-hidden !p-0">
          <div className="flex items-center gap-3 p-4">
            {circle({ ...p.course } as Row, "h-10 w-10 text-sm")}
            <div className="min-w-0">
              <p className="truncate font-bold">{p.course.name}</p>
              <p className="text-sm text-ink-soft">
                {p.course.credits}학점 · {courseType(p.course)} · {p.course.semester}학기
              </p>
            </div>
          </div>

          <div aria-live="polite" className={`flex flex-col items-center gap-3 px-5 py-7 text-center ${bad ? "bg-fail-tint" : "bg-primary-tint"}`}>
            <Boo moment={bad ? "problem" : "explaining"} size={bad ? 150 : 120} />
            <p className="text-[1.4rem] leading-snug font-extrabold text-balance">{headline}</p>
          </div>

          <div className="p-4">
            {!wide && (
            <>
            <ul className="grid grid-cols-4 gap-1">
              {topics.map((t, n) => (
                <li key={t.label}>
                  <button
                    type="button"
                    onClick={() => setStory(n)}
                    aria-label={`${t.label} ${t.text}. 자세히 보기`}
                    className="flex w-full cursor-pointer flex-col items-center gap-1 transition-transform duration-100 active:scale-95"
                  >
                    <Ring value={1} tone={t.status} size={64}>
                      <Icon name={STATUS_ICON[t.status]} className={`h-6 w-6 ${STATUS_TEXT[t.status]}`} />
                    </Ring>
                    <span className="text-[13px] font-bold">{t.label}</span>
                    <span className={`text-xs font-semibold ${STATUS_TEXT[t.status]}`}>{t.text}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setStory(0)} className={`${btnPrimary} mt-5`}>
              하나씩 넘겨 보기
              <Icon name="arrowRight" />
            </button>
            </>
            )}
            <p className="mt-4 text-sm xl:mt-0 leading-relaxed text-ink-soft">미리 보기일 뿐, 실제 신청은 되지 않아요. 최종 판단은 학교 공지와 담당 부서 안내를 따라 주세요.</p>
          </div>
        </Card>
      )}

      </div>

      {/* 넓은 화면: 스토리 네 장을 한꺼번에 펼쳐요 */}
      {wide && (
        <section aria-label="자세한 내용" className="grid grid-cols-2 items-start gap-4">
          {slides.map((sl, n) => (
            <Card key={sl.key}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">{sl.title}</h2>
                <Icon name={STATUS_ICON[topics[n].status]} className={`h-6 w-6 shrink-0 ${STATUS_TEXT[topics[n].status]}`} />
              </div>
              <div className="mt-3">{sl.body}</div>
            </Card>
          ))}
          {!p && (
            <Card className="col-span-2 flex flex-col items-center gap-5 py-16 text-center">
              <Boo moment="thinking" size={170} />
              <p className="text-xl leading-relaxed font-semibold">과목을 고르면 신청하기 전에 달라지는 걸 보여 드릴게요.</p>
              <ul className="flex flex-wrap justify-center gap-2 text-sm font-semibold text-ink-soft">
                {["신청할 수 있나요?", "졸업요건", "성적과 국가장학금", "교내·교외 장학금"].map((t) => (
                  <li key={t} className="rounded-full bg-surface-soft px-3 py-1.5">{t}</li>
                ))}
              </ul>
            </Card>
          )}
        </section>
      )}
      </div>

      <Sheet open={picking} onClose={() => setPicking(false)} title="이전 학기 과목">
        <ul className="flex flex-col gap-2">
          {older.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                aria-pressed={selected === r.id}
                onClick={() => pick(r.id)}
                className={`flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 text-left transition-transform duration-100 active:scale-[0.98] ${selected === r.id ? "bg-primary text-white" : "bg-white"}`}
              >
                <span className="min-w-0">
                  <span className="block font-bold">{r.name}</span>
                  <span className={`text-sm ${selected === r.id ? "text-white/85" : "text-ink-soft"}`}>
                    {r.semester}학기 · {r.credits}학점 · {courseType(r)}
                  </span>
                </span>
                <span className="shrink-0 text-xl font-extrabold tabular-nums">{r.grade}</span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>

      {p && !wide && (
        <Story
          index={story}
          onIndex={setStory}
          slides={slides}
          header={
            <p className="truncate font-bold">
              {p.course.name} <span className="font-semibold text-white/75">포기하면</span>
            </p>
          }
        />
      )}
    </Shell>
  );
}
