"use client";

import Link from "next/link";
import { useState } from "react";
import { BooFace } from "@/components/Boo";
import { btnGhost, btnPrimary, Card, Icon, NoProfile, rail, Ring, Sheet, Shell, SourceLine, StatusBadge, twoCol, useWide } from "@/components/ui";
import { CURRICULUM } from "@/lib/data";
import { STATUS_LABEL } from "@/lib/explain";
import { saveProfile, useProfile } from "@/lib/profile";
import { extraRequirements, graduationCheck, isRequired, lastSemester, type GradItem, type Profile } from "@/lib/rules";

// 프로필 화면처럼: 위에 한눈에 보는 숫자, 그 아래 동그란 고리(요건별 진행), 그 아래 할 일

const SHORT: Record<GradItem["key"], string> = {
  total: "전체",
  major: "1전공",
  majorRequired: "전공필수",
  majorTheory: "이론",
  majorPractical: "실용",
  double: "이중전공",
  doubleRequired: "이중필수",
  liberal: "교양",
  liberalRequired: "교양필수",
};

const TERMS: Partial<Record<GradItem["key"], string>> = {
  majorRequired: "졸업하려면 반드시 들어야 하는 주전공 과목이에요.",
  doubleRequired: "이중전공에서 반드시 들어야 하는 과목이에요.",
  liberalRequired: "모든 학생이 반드시 채워야 하는 교양이에요. 정해진 과목과 영역별 최소 학점이 있어요.",
  majorTheory: "언어학이론·언어공학 과목(3학점짜리)이에요. 전공 학점 중 34학점 이상이 이론 과목이어야 해요.",
  majorPractical: "실용영어 과목(2학점짜리)이에요. 전공 학점 중 12학점 이상이 실용 과목이어야 해요.",
};

// 필수 과목 타일 색 (흰 글씨가 또렷하게 보이는 진한 색만)
const TILE: Partial<Record<GradItem["key"], string>> = {
  majorRequired: "bg-[linear-gradient(150deg,#1b8794,#0f5560)]",
  doubleRequired: "bg-[linear-gradient(150deg,#1d4f80,#002d56)]",
  liberalRequired: "bg-[linear-gradient(150deg,#86694a,#5f4a33)]",
};

/** 공인 영어 성적 입력. 이 기기에만 저장돼요. */
function EnglishForm({ profile }: { profile: Profile }) {
  const [test, setTest] = useState(profile.english?.test ?? CURRICULUM.english[1].test);
  const [score, setScore] = useState(profile.english ? String(profile.english.score) : "");
  const update = (nextTest: string, nextScore: string) => {
    setTest(nextTest);
    setScore(nextScore);
    const n = Number(nextScore);
    saveProfile({ ...profile, english: nextScore.trim() !== "" && Number.isFinite(n) && n >= 0 ? { test: nextTest, score: n } : undefined });
  };
  const field = "min-h-12 w-full rounded-2xl bg-surface-soft px-3";
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-ink-soft">시험</span>
        <select className={field} value={test} onChange={(e) => update(e.target.value, score)}>
          {CURRICULUM.english.map((e) => <option key={e.test} value={e.test}>{e.label}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-ink-soft">내 점수</span>
        <input className={field} type="number" inputMode="decimal" step="0.5" min="0" value={score} onChange={(e) => update(test, e.target.value)} placeholder="입력 안 함" />
      </label>
    </div>
  );
}

/** 요건 하나의 자세한 내용. 휴대폰에서는 시트 안에, 넓은 화면에서는 오른쪽 칸에 보여요. */
function Detail({ item, row }: { item: GradItem; row: string }) {
  const credits = (name: string) => CURRICULUM.catalog.find((c) => c.name === name)?.credits;
  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <p className="text-4xl font-extrabold tracking-tight tabular-nums">
          {item.done}
          <span className="text-xl font-semibold text-ink-soft"> / {item.need}{item.unit}</span>
        </p>
        <StatusBadge status={item.status} label={item.done >= item.need && !item.missing.length ? "다 채웠어요" : item.missing.length ? `${item.missing.length}개 남음` : `${item.need - item.done}${item.unit} 남음`} />
      </div>
      {TERMS[item.key] && <p className="mt-3 leading-relaxed text-ink-soft">{TERMS[item.key]}</p>}
      {item.missing.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {item.missing.map((name) => (
            <li key={name} className={`flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 py-2 ${row}`}>
              <span className="font-semibold">{name}</span>
              {credits(name) !== undefined && <span className="shrink-0 text-sm text-ink-soft tabular-nums">{credits(name)}학점</span>}
            </li>
          ))}
        </ul>
      )}
      <SourceLine source={item.source} />
    </>
  );
}

export default function Results() {
  const profile = useProfile();
  const wide = useWide();
  const [openKey, setOpenKey] = useState<GradItem["key"] | null>(null);
  if (profile === undefined) return null;
  if (profile === null) return <Shell><NoProfile /></Shell>;

  const items = graduationCheck(profile, CURRICULUM);
  const total = items[0];
  const left = Math.max(0, total.need - total.done);
  const semLeft = Math.max(1, 8 - lastSemester(profile));
  const required = items.filter((i) => isRequired(i.key));
  const extras = extraRequirements(profile, CURRICULUM);
  const missing = required.flatMap((i) => i.missing.map((name) => ({ name, item: i })));
  const credits = (name: string) => CURRICULUM.catalog.find((c) => c.name === name)?.credits;
  const open = items.find((i) => i.key === openKey);
  // 넓은 화면에서는 옆 칸에 항상 하나를 보여줘요: 고른 것, 없으면 아직 못 채운 첫 요건
  const shown = open ?? items.slice(1).find((i) => i.status !== "ok") ?? items[1];
  const small = "!min-h-12 !px-3 !text-[15px] whitespace-nowrap";

  const extrasSection = (
    <section aria-labelledby="extra-heading" className="mt-8 xl:mt-0">
      <h2 id="extra-heading" className="text-xl font-bold">그 밖의 졸업요건</h2>
      <div className="mt-3 flex flex-col gap-3">
        {extras.map((x) => (
          <Card key={x.key}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold">{x.label}</h3>
              <StatusBadge status={x.status} />
            </div>
            <p className="mt-2 leading-relaxed">{x.text}</p>
            {x.key === "english" && <EnglishForm profile={profile} />}
            <SourceLine source={x.source} />
          </Card>
        ))}
      </div>
    </section>
  );

  return (
    <Shell wide>
      <div className={twoCol}>
      <div>
      {/* 한눈에: 프로필 머리 */}
      <header>
        <div className="flex items-center gap-5">
          <Ring value={total.done / total.need} size={96}>
            <BooFace moment={missing.length ? "explaining" : "good"} />
          </Ring>
          <dl className="grid min-w-0 flex-1 grid-cols-3 text-center">
            {(
              [[total.done, "이수 학점"], [left, "남은 학점"], [missing.length, "남은 필수"]] as const
            ).map(([n, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-sm text-ink-soft">{label}</dt>
                <dd className="text-[1.75rem] leading-tight font-extrabold tracking-tight tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
        </div>

        <h1 className="mt-5 text-2xl leading-snug font-extrabold">
          졸업까지 <span className="tabular-nums">{left}</span>학점 남았어요
        </h1>
        <p className="mt-1 font-semibold text-ink-soft">
          {profile.entryYear % 100}학번 · {profile.major}
          {profile.doubleMajor && ` · 이중전공 ${profile.doubleMajor}`}
        </p>
        {left > 0 && (
          <p className="mt-2 leading-relaxed">
            {total.need}학점 중 {total.done}학점을 채웠어요. 남은 {semLeft}개 학기에 학기당 평균 <strong className="tabular-nums">{Math.ceil(left / semLeft)}학점</strong>이 필요해요.
          </p>
        )}
        <SourceLine source={total.source} />

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Link href="/" className={`${btnGhost} ${small}`}>정보 수정</Link>
          <Link href="/forfeit" className={`${btnPrimary} ${small}`}>학점포기 미리 보기</Link>
        </div>
      </header>

      {/* 요건별 진행: 누르면 자세히 */}
      <section aria-labelledby="areas-heading" className="mt-7">
        <h2 id="areas-heading" className="sr-only">요건별 진행</h2>
        <ul className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 md:mx-0 md:justify-between md:gap-0 md:px-0">
          {items.slice(1).map((item) => (
            <li key={item.key} className="shrink-0">
              <button
                type="button"
                onClick={() => setOpenKey(item.key)}
                aria-label={`${item.label}: ${item.need}${item.unit} 중 ${item.done}${item.unit}, ${STATUS_LABEL[item.status]}. 자세히 보기`}
                aria-pressed={wide ? shown.key === item.key : undefined}
                className={`flex w-[4.75rem] cursor-pointer flex-col items-center gap-1.5 rounded-3xl py-1.5 transition-transform duration-100 active:scale-95 ${wide && shown.key === item.key ? "bg-white shadow-[0_2px_10px_rgb(0_45_86/0.12)]" : ""}`}
              >
                <Ring value={item.done / item.need} tone={item.status === "ok" ? "ok" : item.status === "fail" ? "fail" : undefined}>
                  <span className="text-center leading-none">
                    <span className="block text-lg font-extrabold tabular-nums">{item.done}</span>
                    <span className="text-[11px] font-semibold text-ink-soft tabular-nums">/ {item.need}</span>
                  </span>
                </Ring>
                <span className="text-[13px] font-semibold">{SHORT[item.key]}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* 할 일: 아직 안 들은 필수 과목 */}
      <section aria-labelledby="required-heading" className="mt-8">
        <h2 id="required-heading" className="text-xl font-bold">
          {missing.length ? (
            <>
              아직 안 들은 필수 과목 <span className="text-fail tabular-nums">{missing.length}</span>개
            </>
          ) : (
            "필수 과목은 다 들었어요"
          )}
        </h2>
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:gap-3 xl:grid-cols-4">
          {missing.map(({ name, item }) => (
            <li key={`${item.key}-${name}`}>
              <button
                type="button"
                onClick={() => setOpenKey(item.key)}
                className={`flex aspect-[4/5] w-full cursor-pointer flex-col justify-between rounded-3xl p-3 text-left text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_8px_20px_rgb(0_45_86/0.15)] transition-transform duration-100 active:scale-[0.97] sm:aspect-square sm:p-4 ${TILE[item.key]}`}
              >
                <span className="text-xs font-semibold text-white/85">{SHORT[item.key]}</span>
                <span>
                  <span className="block text-[15px] leading-tight font-bold sm:text-lg">{name}</span>
                  {credits(name) !== undefined && <span className="mt-1 block text-xs text-white/85 tabular-nums">{credits(name)}학점</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {!wide && extrasSection}

      <p className="mt-8 text-sm leading-relaxed text-ink-soft">
        시제품이라 교양 과목과 예시 학생의 수강 내역은 가상이에요. 팀이 확인하지 않은 규정은 판정하지 않고 &lsquo;확인 필요&rsquo;로 보여 드려요.
      </p>

      </div>

      {/* 넓은 화면: 고른 요건의 자세한 내용이 옆에 항상 보여요 */}
      {wide && (
        <aside aria-label="자세한 내용" className={rail}>
          <Card>
            <h2 className="text-xl font-bold">{shown.label}</h2>
            <div className="mt-3">
              <Detail item={shown} row="bg-surface-soft" />
            </div>
          </Card>
          {extrasSection}
        </aside>
      )}
      </div>

      <Sheet open={!wide && !!open} onClose={() => setOpenKey(null)} title={open?.label ?? ""}>
        {open && (
          <>
            <Detail item={open} row="bg-white" />
            <button type="button" onClick={() => setOpenKey(null)} className={`${btnPrimary} mt-4`}>
              <Icon name="check" />
              확인했어요
            </button>
          </>
        )}
      </Sheet>
    </Shell>
  );
}
