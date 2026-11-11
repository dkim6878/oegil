"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Boo, Confetti } from "@/components/Boo";
import { btnGhost, btnPrimary, Term } from "@/components/ui";
import { courseType, CURRICULUM, DEMO_PROFILE } from "@/lib/data";
import { saveProfile, useProfile } from "@/lib/profile";
import { GRADE_POINTS, type Grade, type TakenCourse } from "@/lib/rules";

const GRADES = Object.keys(GRADE_POINTS) as Grade[];
const STEPS = 4; // 주전공 → 이중전공 → 입학년도 → 이수 과목

const option =
  "flex min-h-16 w-full items-center justify-between rounded-2xl border-2 border-surface bg-white px-5 text-left text-lg font-bold transition active:translate-y-0.5 enabled:hover:border-primary disabled:opacity-50";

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

  const next = () => setStep((s) => s + 1);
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
    return (
      <main className="flex flex-1 flex-col px-6 pt-14 pb-8 md:mx-auto md:max-w-xl md:py-16 lg:grid lg:max-w-5xl lg:grid-cols-2 lg:content-center lg:gap-x-16 lg:px-12 lg:py-10">
        <div className="lg:col-start-1 lg:row-start-1">
        <p className="text-lg font-extrabold tracking-tight text-primary lg:text-2xl">외길</p>
        <h1 className="mt-3 text-[34px] leading-[1.2] font-extrabold tracking-tight lg:mt-6 lg:text-6xl lg:leading-[1.15]">
          선택하기 전에,
          <br />
          결과부터 봐요
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft lg:mt-6 lg:text-xl">
          학점포기 같은 선택이 내 졸업과 장학금에 어떤 영향을 주는지 미리 보여 드려요.
        </p>
        </div>
        <div className="flex flex-1 items-center justify-center py-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:rounded-[3rem] lg:bg-surface-soft lg:py-24">
          <Boo moment="greeting" size={220} bubble="안녕하세요, 부예요. 1분이면 끝나요!" />
        </div>
        <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-2 lg:mt-10 lg:max-w-sm">
          {saved ? (
            <Link href="/results" className={btnPrimary}>
              이어서 보기
            </Link>
          ) : (
            <button type="button" className={btnPrimary} onClick={next}>
              시작하기
            </button>
          )}
          <button type="button" className={btnGhost} onClick={saved ? next : tryDemo}>
            {saved ? "처음부터 다시 입력하기" : "예시 학생으로 둘러보기"}
          </button>
          <p className="text-center text-sm text-ink-soft">학교 계정은 묻지 않아요. 입력한 내용은 이 기기에만 저장돼요.</p>
        </div>
      </main>
    );
  }

  if (step > STEPS) {
    return (
      <main className="relative flex flex-1 flex-col items-center justify-center gap-8 px-6 py-10 text-center md:mx-auto md:max-w-xl">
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
    <main className="flex flex-1 flex-col px-6 pt-5 pb-8 md:mx-auto md:my-10 md:min-h-[40rem] md:w-full md:max-w-xl md:flex-none md:self-center md:rounded-3xl md:border md:border-surface md:p-10">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setStep(step - 1)} aria-label="이전으로" className="-ml-3 flex h-11 w-11 items-center justify-center rounded-full text-2xl">
          ‹
        </button>
        <div role="progressbar" aria-label="입력 진행" aria-valuemin={0} aria-valuemax={STEPS} aria-valuenow={step} className="h-3 flex-1 overflow-hidden rounded-full bg-surface/60">
          <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${(step / STEPS) * 100}%` }} transition={{ type: "spring", stiffness: 200, damping: 26 }} />
        </div>
        <span className="text-sm font-bold text-ink-soft">
          {step}/{STEPS}
        </span>
      </div>

      <div className="mt-6">
        <Boo moment="explaining" size={84} bubble={q.bubble} bubbleSide="right" />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }} className="mt-6 flex flex-1 flex-col">
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{q.title}</h1>

          {step === 1 && (
            <div className="mt-6 flex flex-col gap-3">
              <button type="button" className={option} onClick={() => (setMajor("ELLT학과"), next())}>
                ELLT학과 <span aria-hidden>›</span>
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
                경영학부 <span aria-hidden>›</span>
              </button>
              <button type="button" className={option} onClick={() => (setDoubleMajor(null), next())}>
                안 해요 <span aria-hidden>›</span>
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
                  {y % 100}학번 <span aria-hidden>›</span>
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
                  className="min-h-14 w-full rounded-2xl border-2 border-surface px-4 text-lg placeholder:text-ink-soft/70 focus:border-primary focus:outline-none"
                />
              </label>

              {matches.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {matches.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-primary-tint px-4 text-left font-bold"
                        onClick={() => {
                          setPicked((ps) => [...ps, { id: c.id, grade: "B+", semester: ps.at(-1)?.semester ?? 1 }]);
                          setQuery("");
                        }}
                      >
                        <span>{c.name}</span>
                        <span className="text-sm font-semibold text-ink-soft">
                          {c.credits}학점 · {courseType(c)} ＋
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {query.trim() && matches.length === 0 && <p className="text-ink-soft">찾는 과목이 없어요. 직접 입력은 곧 추가할게요.</p>}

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
                        <li key={p.id} className="flex items-center gap-2 rounded-2xl border border-surface p-3">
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
                            ×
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
    </main>
  );
}
