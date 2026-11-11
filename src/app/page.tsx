"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Boo, Confetti } from "@/components/Boo";
import { ScanCourses } from "@/components/Scan";
import { BooCredit, btnGhost, btnPrimary, Compare, HufsSignature, Icon, Logo, StatusBadge, Term } from "@/components/ui";
import { courseType, CURRICULUM, DEMO_COURSE, DEMO_PROFILE } from "@/lib/data";
import { spring } from "@/lib/motion";
import { saveProfile, useProfile } from "@/lib/profile";
import { forfeitPreview, GRADE_POINTS, type Grade, type TakenCourse } from "@/lib/rules";

const GRADES = Object.keys(GRADE_POINTS) as Grade[];
const STEPS = 4; // 주전공 → 이중전공 → 입학년도 → 이수 과목

const option =
  "flex min-h-16 w-full cursor-pointer items-center justify-between rounded-3xl bg-white shadow-[0_1px_2px_rgb(0_45_86/0.05),0_6px_18px_rgb(0_45_86/0.06)] px-5 text-left text-lg font-bold transition-transform duration-100 enabled:active:scale-[0.98] disabled:cursor-default disabled:opacity-50";

// 첫 화면은 처음 한 번만, 위에서부터 차례로 나타나요 (globals.css의 .rise)
const delay = (i: number) => ({ animationDelay: `${i * 70}ms` });
// 질문 화면: 앞으로 가면 오른쪽에서, 뒤로 가면 왼쪽에서 들어와요 (나간 길로 돌아와요)
const slide = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 28 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -28 }),
};

export default function Onboarding() {
  const router = useRouter();
  const saved = useProfile();
  const [step, setStep] = useState(0); // 0 = 첫 화면, 5 = 완료
  const [major, setMajor] = useState("ELLT학과");
  const [doubleMajor, setDoubleMajor] = useState<string | null>(null);
  const [entryYear, setEntryYear] = useState(2024);
  const [picked, setPicked] = useState<TakenCourse[]>([]);
  const [score, setScore] = useState<number | undefined>();
  const [query, setQuery] = useState("");
  const [dir, setDir] = useState(1);

  const next = () => {
    setDir(1);
    setStep((s) => s + 1);
  };
  const tryDemo = () => {
    saveProfile(DEMO_PROFILE);
    router.push("/results");
  };
  const finish = () => {
    saveProfile({ major, doubleMajor, entryYear, courses: picked, forfeitedCredits: 0, nationalScore: score });
    next();
  };

  const catalog = CURRICULUM.catalog.filter((c) => doubleMajor || c.area !== "double");
  const name = (id: string) => catalog.find((c) => c.id === id);
  const matches = query.trim()
    ? catalog.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()) && !picked.some((p) => p.id === c.id)).slice(0, 6)
    : [];
  const pickedCredits = picked.reduce((a, p) => a + (name(p.id)?.credits ?? 0), 0);
  const update = (id: string, patch: Partial<TakenCourse>) =>
    setPicked((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  if (step === 0) {
    const demo = forfeitPreview(DEMO_PROFILE, CURRICULUM, DEMO_COURSE);
    return (
      <main
        id="main"
        className="flex flex-1 flex-col px-6 pt-8 pb-8 md:mx-auto md:max-w-xl md:py-16 lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:content-center lg:gap-x-16 lg:px-12 lg:py-10"
      >
        <div className="lg:col-start-1 lg:row-start-1">
          <p style={delay(0)} className="rise flex items-center gap-2.5 text-xl font-extrabold text-primary lg:text-2xl">
            <Logo className="h-9 w-9 lg:h-11 lg:w-11" />
            외길
          </p>
          <h1 style={delay(1)} className="rise mt-3 text-[32px] leading-[1.2] font-extrabold lg:mt-6 lg:text-[3.5rem] lg:leading-[1.12] lg:tracking-[-0.03em]">
            학점포기 전에,
            <br />
            졸업과 장학금부터 확인해요
          </h1>
          <p style={delay(2)} className="rise mt-4 text-lg leading-relaxed text-ink-soft lg:mt-6 lg:text-xl">
            한국외대 학부생을 위한 학사 결정 시뮬레이터예요. 과목을 포기하면 무엇이 달라지는지 학교 공지 근거와 함께 보여 드려요.
          </p>
        </div>

        {/* 설명 대신 실제 계산 결과를 보여줘요 (예시 학생, 규칙 코드가 계산) */}
        <div style={delay(3)} className="rise relative mt-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-center">
          <div className="absolute -top-[6.4rem] right-2 lg:hidden">
            <Boo moment="greeting" size={120} bubbleSide="float" />
          </div>
          <div className="absolute -top-[8.4rem] right-4 hidden lg:block">
            <Boo moment="greeting" size={150} bubbleSide="float" />
          </div>
          {demo && (
            <section aria-label="예시 미리 보기" className="glass rounded-[2rem] p-5 lg:p-7">
              <p className="pr-28 text-sm font-semibold text-ink-soft lg:pr-36">
                예시 · {demo.course.name} ({demo.course.credits}학점, {demo.course.grade})
              </p>
              <p className="mt-1 text-lg font-bold">이 과목을 포기하면</p>
              <div className="mt-2 divide-y divide-ink/10">
                <Compare label="직전 학기 평점" before={demo.gpa.before} after={demo.gpa.after} decimals={2} tone="primary" />
                <Compare label="국가장학금 이수학점" before={demo.national.creditsBefore} after={demo.national.creditsAfter} suffix="학점" tone="fail" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/10 pt-3">
                <StatusBadge status={demo.national.after} label="국가장학금 미충족" />
                <StatusBadge status="ok" label="교내장학금 영향 없음" />
              </div>
            </section>
          )}
        </div>

        <div style={delay(4)} className="rise mt-6 flex flex-col gap-3 lg:col-start-1 lg:row-start-2 lg:mt-10 lg:max-w-sm">
          {saved ? (
            <Link href="/results" className={btnPrimary}>
              이어서 보기
            </Link>
          ) : (
            <button type="button" className={btnPrimary} onClick={next}>
              내 과목 입력하기
            </button>
          )}
          <button type="button" className={btnGhost} onClick={saved ? next : tryDemo}>
            {saved ? "처음부터 다시 입력하기" : "예시 학생으로 둘러보기"}
          </button>
          <p className="text-center text-sm text-ink-soft lg:text-left">학교 계정은 묻지 않아요. 입력한 내용은 이 기기에만 저장돼요.</p>
        </div>
        <footer className="mt-8 flex flex-col items-center gap-3 border-t border-ink/10 pt-6 lg:col-span-2 lg:mt-14 lg:flex-row lg:justify-between">
          <div className="flex flex-col items-center gap-2 lg:flex-row lg:gap-4">
            <HufsSignature className="h-8" />
            <p className="text-center text-xs text-ink-soft lg:text-left">2026 AI 캠퍼스 바이브코딩 경진대회 출품작 · 학생 팀이 만든 서비스예요</p>
          </div>
          <BooCredit />
        </footer>
      </main>
    );
  }

  if (step > STEPS) {
    return (
      <main id="main" className="relative flex flex-1 flex-col items-center justify-center gap-8 px-6 py-10 text-center md:mx-auto md:max-w-xl">
        <Confetti />
        <Boo moment="good" size={220} />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">다 됐어요!</h1>
          <p className="mt-3 text-lg text-ink-soft">
            {picked.length}과목 · {pickedCredits}학점으로 졸업요건을 확인해 볼게요.
          </p>
        </div>
        <Link href="/results" className={btnPrimary}>
          결과 보러 가기
        </Link>
        <BooCredit />
      </main>
    );
  }

  const questions = [
    { title: "주전공이 뭐예요?", bubble: "지금은 ELLT학과만 준비됐어요." },
    { title: "이중전공을 하고 있어요?", bubble: "이중전공도 같이 확인해 드릴게요." },
    { title: "몇 학번이에요?", bubble: "학번마다 졸업요건이 달라요." },
    { title: "어떤 과목을 들었어요?", bubble: "과목을 고르면 학점은 제가 채울게요." },
  ];
  const q = questions[step - 1];

  return (
    <main id="main" className="flex flex-1 flex-col px-6 pt-5 pb-8 md:mx-auto md:my-10 md:min-h-[40rem] md:w-full md:max-w-xl md:flex-none md:self-center md:rounded-[2rem] md:bg-white/85 md:p-10 md:shadow-[0_10px_40px_rgb(0_45_86/0.1)] md:backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setDir(-1);
            setStep(step - 1);
          }}
          aria-label="이전으로"
          className="-ml-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-transform duration-100 active:scale-90"
        >
          <Icon name="chevronLeft" className="h-6 w-6" />
        </button>
        <div role="progressbar" aria-label="입력 진행" aria-valuemin={0} aria-valuemax={STEPS} aria-valuenow={step} className="h-3 flex-1 overflow-hidden rounded-full bg-ink/10">
          <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${(step / STEPS) * 100}%` }} transition={spring} />
        </div>
        <span className="text-sm font-bold text-ink-soft">
          {step}/{STEPS}
        </span>
      </div>

      <div className="mt-6">
        <Boo moment="explaining" size={84} bubble={q.bubble} bubbleSide="right" />
      </div>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div key={step} custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ ...spring, duration: 0.28 }} className="mt-6 flex flex-1 flex-col">
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{q.title}</h1>

          {step === 1 && (
            <div className="mt-6 flex flex-col gap-3">
              <button type="button" className={option} onClick={() => (setMajor("ELLT학과"), next())}>
                ELLT학과 <Icon name="chevronRight" className="h-5 w-5 text-ink-soft" />
              </button>
              <button type="button" className={option} disabled>
                다른 학과 <span className="text-sm font-semibold">준비 중</span>
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="mt-6 flex flex-col gap-3">
              <p className="text-ink-soft">
                <Term word="이중전공이 뭐예요?">주전공 말고 전공을 하나 더 이수하는 제도예요. 두 전공의 졸업요건을 모두 채워야 해요.</Term>
              </p>
              <button type="button" className={option} onClick={() => (setDoubleMajor("경영학부"), next())}>
                경영학부 <Icon name="chevronRight" className="h-5 w-5 text-ink-soft" />
              </button>
              <button type="button" className={option} onClick={() => (setDoubleMajor(null), next())}>
                안 해요 (전공심화) <Icon name="chevronRight" className="h-5 w-5 text-ink-soft" />
              </button>
              <button type="button" className={option} disabled>
                다른 전공 <span className="text-sm font-semibold">준비 중</span>
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="mt-6 flex flex-col gap-3">
              {[2024, 2023].map((y) => (
                <button key={y} type="button" className={option} onClick={() => (setEntryYear(y), next())}>
                  {y % 100}학번 <Icon name="chevronRight" className="h-5 w-5 text-ink-soft" />
                </button>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="mt-5 flex flex-1 flex-col gap-4">
              <label className="block">
                <span className="sr-only">과목 이름으로 찾기</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="과목 이름으로 찾기 (예: 영어학)"
                  className="glass min-h-14 w-full rounded-full px-5 text-lg placeholder:text-ink-soft"
                />
              </label>

              {matches.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {matches.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        className="flex min-h-14 w-full cursor-pointer items-center justify-between rounded-3xl bg-primary-tint px-4 text-left font-bold"
                        onClick={() => {
                          setPicked((ps) => [...ps, { id: c.id, grade: "B+", semester: ps.at(-1)?.semester ?? 1 }]);
                          setQuery("");
                        }}
                      >
                        <span>{c.name}</span>
                        <span className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
                          {c.credits}학점 · {courseType(c)}
                          <Icon name="plus" className="h-4 w-4 text-primary-dark" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {query.trim() && matches.length === 0 && <p className="text-ink-soft">찾는 과목이 없어요. 직접 입력은 곧 추가할게요.</p>}

              <ScanCourses catalog={catalog.filter((c) => !picked.some((p) => p.id === c.id))} semester={picked.at(-1)?.semester ?? 1} onAdd={(courses) => setPicked((ps) => [...ps, ...courses.filter((c) => !ps.some((p) => p.id === c.id))])} />

              {picked.length === 0 ? (
                <button type="button" className={btnGhost} onClick={() => (setPicked(DEMO_PROFILE.courses), setScore(DEMO_PROFILE.nationalScore))}>
                  예시 학생 과목으로 채우기
                </button>
              ) : (
                <>
                  <p className="font-bold">
                    담은 과목 {picked.length}개 · {pickedCredits}학점
                  </p>
                  <ul className="-mx-1 flex max-h-72 flex-col gap-2 overflow-y-auto px-1">
                    {[...picked].reverse().map((p) => {
                      const c = name(p.id);
                      if (!c) return null;
                      return (
                        <li key={p.id} className="flex items-center gap-2 rounded-3xl bg-white p-3 shadow-[0_1px_2px_rgb(0_45_86/0.05)]">
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold">{c.name}</p>
                            <p className="text-sm text-ink-soft">
                              {c.credits}학점 · {courseType(c)}
                            </p>
                          </div>
                          <select aria-label={`${c.name} 수강 학기`} value={p.semester} onChange={(e) => update(p.id, { semester: Number(e.target.value) })} className="h-11 rounded-xl bg-surface-soft px-2 font-semibold">
                            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                              <option key={s} value={s}>
                                {s}학기
                              </option>
                            ))}
                          </select>
                          <select aria-label={`${c.name} 성적`} value={p.grade} onChange={(e) => update(p.id, { grade: e.target.value as Grade })} className="h-11 rounded-xl bg-surface-soft px-2 font-semibold">
                            {GRADES.map((g) => (
                              <option key={g}>{g}</option>
                            ))}
                          </select>
                          <button type="button" aria-label={`${c.name} 빼기`} onClick={() => setPicked((ps) => ps.filter((x) => x.id !== p.id))} className="h-11 w-9 text-xl text-ink-soft">
                            <Icon name="x" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}

              <button type="button" className={`${btnPrimary} mt-auto`} disabled={picked.length === 0} onClick={finish}>
                다 골랐어요
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      <BooCredit className="mt-6" />
    </main>
  );
}
