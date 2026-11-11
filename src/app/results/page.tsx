"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Boo } from "@/components/Boo";
import { AnimatedNumber, btnPrimary, Card, NoProfile, Shell, SourceLine, StatusBadge, Term } from "@/components/ui";
import { CURRICULUM } from "@/lib/data";
import { useProfile } from "@/lib/profile";
import { graduationCheck, lastSemester, type GradItem } from "@/lib/rules";

const TERMS: Partial<Record<GradItem["key"], string>> = {
  majorRequired: "졸업하려면 반드시 들어야 하는 주전공 과목이에요.",
  doubleRequired: "이중전공에서 반드시 들어야 하는 과목이에요.",
  liberal: "전공과 상관없이 모든 학생이 채워야 하는 학점이에요.",
};

function hint(item: GradItem) {
  if (item.status === "ok") return "다 채웠어요!";
  if (item.unit === "과목") return `${item.missing.map((m) => `'${m}'`).join(", ")} 수강이 필요해요.`;
  return `${item.need - item.done}학점 남았어요.`;
}

export default function Results() {
  const profile = useProfile();
  if (profile === undefined) return null;
  if (profile === null) return <Shell><NoProfile /></Shell>;

  const items = graduationCheck(profile, CURRICULUM);
  const total = items[0];
  const left = Math.max(0, total.need - total.done);
  const semLeft = Math.max(1, 8 - lastSemester(profile));
  const missing = items.flatMap((i) => i.missing);

  return (
    <Shell>
      <div className="lg:grid lg:grid-cols-[1fr_22rem] lg:items-end lg:gap-12">
      <div>
      <p className="text-sm font-bold text-ink-soft">
        {profile.entryYear % 100}학번 · {profile.major}
        {profile.doubleMajor && ` · 이중전공 ${profile.doubleMajor}`}
      </p>
      <h1 className="mt-2 text-[28px] leading-tight font-extrabold tracking-tight">
        졸업까지
        <br />
        <span className="text-6xl text-primary tabular-nums">
          <AnimatedNumber from={total.need} to={left} />
        </span>
        학점 남았어요
      </h1>

      <div className="mt-5" role="img" aria-label={`총 ${total.need}학점 중 ${total.done}학점 이수`}>
        <div className="h-4 overflow-hidden rounded-full bg-surface/60">
          <motion.div className="h-full rounded-full bg-primary" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (total.done / total.need) * 100)}%` }} transition={{ duration: 0.9, ease: "easeOut" }} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-sm font-semibold text-ink-soft">
          <span>
            {total.done} / {total.need}학점
          </span>
          <StatusBadge status={total.status} />
        </div>
      </div>
      {left > 0 && (
        <p className="mt-3 leading-relaxed text-ink-soft">
          남은 {semLeft}개 학기에 학기당 평균 {Math.ceil(left / semLeft)}학점이 필요해요. 계절학기로 나눠 들을 수도 있어요.
        </p>
      )}

      </div>
      <div className="mt-6">
        <Boo
          moment={missing.length ? "explaining" : "good"}
          size={76}
          bubbleSide="right"
          bubble={missing.length ? `꼭 들어야 하는 과목이 ${missing.length}개 남았어요. 같이 챙겨 봐요.` : "필수 과목은 다 들었어요. 잘하고 있어요!"}
        />
      </div>
      </div>

      <h2 className="mt-8 mb-3 text-xl font-extrabold">졸업요건</h2>
      <div className="grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {items.slice(1).map((item) => (
          <Card key={item.key}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-ink-soft">
                {TERMS[item.key] ? <Term word={item.label}>{TERMS[item.key]}</Term> : item.label}
              </h3>
              <StatusBadge status={item.status} />
            </div>
            <p className="mt-1 text-3xl font-extrabold tabular-nums">
              {item.done} <span className="text-xl text-ink-soft">/ {item.need}{item.unit}</span>
            </p>
            <p className="mt-2 leading-relaxed">{hint(item)}</p>
            <SourceLine source={item.source} />
          </Card>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-6">
      <div>
      <h2 className="mt-8 mb-3 text-xl font-extrabold">학점포기, 신청 전에 미리 보기</h2>
      <Card className="bg-primary-tint">
        <p className="leading-relaxed">과목을 포기하면 졸업요건과 장학금이 어떻게 달라지는지 나란히 보여 드려요.</p>
        <Link href="/forfeit" className={`${btnPrimary} mt-4`}>
          미리 보러 가기
        </Link>
      </Card>

      </div>
      <div>
      <h2 className="mt-8 mb-3 text-xl font-extrabold">맞춤 장학금</h2>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-bold">교외장학금 (○○재단)</h3>
          <StatusBadge status="check" />
        </div>
        <p className="mt-2 leading-relaxed">거주지·성적 조건은 맞아요. 소득구간을 입력하면 판정할 수 있어요.</p>
        <p className="mt-2 text-sm text-ink-soft">화면 설명용 가상 공고예요. 실제 공고는 팀이 검수한 뒤에 보여 드려요.</p>
      </Card>

      </div>
      </div>

      <p className="mt-8 text-sm leading-relaxed text-ink-soft">
        시제품이라 교양 과목과 예시 학생의 수강 내역은 가상이에요. 팀이 확인하지 않은 규정은 판정하지 않고 &lsquo;확인 필요&rsquo;로 보여 드려요.
      </p>
      <Link href="/" className="mt-2 inline-flex min-h-11 items-center font-bold text-primary-dark underline">
        내 정보 다시 입력하기
      </Link>
    </Shell>
  );
}
