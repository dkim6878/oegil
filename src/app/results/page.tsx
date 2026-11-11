"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Boo } from "@/components/Boo";
import { btn, Card, Icon, NoProfile, Shell, SourceLine, StatusBadge, Term } from "@/components/ui";
import { CURRICULUM } from "@/lib/data";
import { spring } from "@/lib/motion";
import { useProfile } from "@/lib/profile";
import { graduationCheck, isRequired, lastSemester, type GradItem } from "@/lib/rules";

// 막대 한 줄로 134학점이 어떻게 채워졌는지 보여줍니다. 영역 이름과 숫자는 글자로도 함께 적어요.
const AREAS: { key: GradItem["key"]; label: string; bar: string }[] = [
  { key: "major", label: "1전공", bar: "bg-primary" },
  { key: "double", label: "이중전공", bar: "bg-ink" },
  { key: "liberal", label: "교양", bar: "bg-accent" },
];

const TERMS: Partial<Record<GradItem["key"], string>> = {
  majorRequired: "졸업하려면 반드시 들어야 하는 주전공 과목이에요.",
  doubleRequired: "이중전공에서 반드시 들어야 하는 과목이에요.",
  liberalRequired: "모든 학생이 반드시 채워야 하는 교양이에요. 정해진 과목과 영역별 최소 학점이 있어요.",
};

export default function Results() {
  const profile = useProfile();
  if (profile === undefined) return null;
  if (profile === null) return <Shell><NoProfile /></Shell>;

  const items = graduationCheck(profile, CURRICULUM);
  const by = (key: GradItem["key"]) => items.find((i) => i.key === key);
  const total = items[0];
  const left = Math.max(0, total.need - total.done);
  const semLeft = Math.max(1, 8 - lastSemester(profile));
  const areas = AREAS.flatMap((a) => {
    const item = by(a.key);
    return item ? [{ ...a, item }] : [];
  });
  const required = items.filter((i) => isRequired(i.key));
  const missingCount = required.reduce((n, i) => n + i.missing.length, 0);
  const credits = (name: string) => CURRICULUM.catalog.find((c) => c.name === name)?.credits;

  return (
    <Shell>
      <div className="md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start md:gap-10 lg:gap-14">
        {/* 한눈에: 얼마나 남았나 */}
        <div className="md:sticky md:top-10">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink-soft">
              {profile.entryYear % 100}학번 · {profile.major}
              {profile.doubleMajor && ` · 이중전공 ${profile.doubleMajor}`}
            </p>
            <Link href="/" className="-my-2 -mr-2 flex min-h-11 shrink-0 items-center px-2 text-sm font-semibold text-primary-dark">
              수정
            </Link>
          </div>

          <div className="mt-5 flex items-end justify-between gap-2">
            <h1 className="font-bold">
              <span className="block text-xl text-ink-soft">졸업까지</span>
              <span className="mt-1 flex items-baseline gap-1.5">
                <span className="text-[5.5rem] leading-[0.95] font-extrabold tracking-[-0.045em] tabular-nums">{left}</span>
                <span className="text-2xl">학점</span>
              </span>
            </h1>
            <Boo moment={missingCount ? "explaining" : "good"} size={84} bubbleSide="float" />
          </div>
          <p className="mt-3 text-ink-soft">
            {total.need}학점 중 {total.done}학점을 채웠어요.
          </p>

          <div
            className="mt-6 flex h-4 gap-0.5 overflow-hidden rounded-full bg-surface"
            role="img"
            aria-label={`총 ${total.need}학점 중 ${total.done}학점 이수. ${areas.map((a) => `${a.label} ${a.item.done}학점`).join(", ")}`}
          >
            {areas.map((a, i) => (
              <motion.div
                key={a.key}
                className={`h-full origin-left ${a.bar}`}
                style={{ width: `${(a.item.done / total.need) * 100}%` }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ ...spring, duration: 0.7, delay: 0.1 + i * 0.05 }}
              />
            ))}
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-3">
            {areas.map((a) => (
              <div key={a.key}>
                <dt className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
                  <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${a.bar}`} />
                  {a.label}
                </dt>
                <dd className="mt-1">
                  <span className="text-lg font-bold tabular-nums">
                    {a.item.done}
                    <span className="font-semibold text-ink-soft"> / {a.item.need}</span>
                  </span>
                  <span className="mt-0.5 block text-sm">
                    {a.item.done >= a.item.need ? <StatusBadge status="ok" label="완료" /> : <span className="text-ink-soft">{a.item.need - a.item.done}학점 남음</span>}
                  </span>
                </dd>
              </div>
            ))}
          </dl>

          {left > 0 && (
            <p className="mt-5 leading-relaxed">
              남은 {semLeft}개 학기에 학기당 평균 <strong className="tabular-nums">{Math.ceil(left / semLeft)}학점</strong>이 필요해요. 계절학기로 나눠 들을 수도 있어요.
            </p>
          )}
          <SourceLine source={total.source} />
        </div>

        {/* 할 일: 아직 안 들은 필수 과목 */}
        <div className="mt-10 flex flex-col gap-10 md:mt-0">
          <section aria-labelledby="required-heading">
            <h2 id="required-heading" className="text-xl font-bold">
              {missingCount ? (
                <>
                  아직 안 들은 필수 과목 <span className="text-fail tabular-nums">{missingCount}</span>개
                </>
              ) : (
                "필수 과목은 다 들었어요"
              )}
            </h2>
            <Card className="mt-3 divide-y divide-surface/70 !p-0">
              {required.map((item) => (
                <div key={item.key} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-ink-soft">
                      <Term word={item.label}>{TERMS[item.key]}</Term>
                    </h3>
                    <StatusBadge status={item.status} label={item.missing.length ? `${item.missing.length}개 남음` : "다 채웠어요"} />
                  </div>
                  {item.missing.length > 0 && (
                    <ul className="mt-3 flex flex-col gap-2">
                      {item.missing.map((name) => (
                        <li key={name} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-surface-soft px-4 py-2">
                          <span className="font-semibold">{name}</span>
                          {credits(name) !== undefined && <span className="shrink-0 text-sm text-ink-soft tabular-nums">{credits(name)}학점</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-sm text-ink-soft tabular-nums">
                    {item.need}{item.unit} 중 {item.done}{item.unit}을 채웠어요.
                  </p>
                  <SourceLine source={item.source} />
                </div>
              ))}
            </Card>
          </section>

          <section aria-labelledby="forfeit-heading" className="rounded-3xl bg-ink p-6 text-white">
            <h2 id="forfeit-heading" className="text-xl font-bold">학점포기, 신청 전에 미리 보기</h2>
            <p className="mt-2 leading-relaxed text-white/80">과목을 포기하면 졸업요건과 장학금이 어떻게 달라지는지 나란히 보여 드려요.</p>
            <Link href="/forfeit" className={`${btn} mt-5 bg-white text-ink`}>
              포기할 과목 골라 보기
              <Icon name="arrowRight" />
            </Link>
          </section>

          <section aria-labelledby="scholarship-heading">
            <h2 id="scholarship-heading" className="text-xl font-bold">맞춤 장학금</h2>
            <Card className="mt-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold">교외장학금 (○○재단)</h3>
                <StatusBadge status="check" />
              </div>
              <p className="mt-2 leading-relaxed">거주지·성적 조건은 맞아요. 소득구간을 입력하면 판정할 수 있어요.</p>
              <p className="mt-2 text-sm text-ink-soft">화면 설명용 가상 공고예요. 실제 공고는 팀이 검수한 뒤에 보여 드려요.</p>
            </Card>
          </section>

          <p className="text-sm leading-relaxed text-ink-soft">
            시제품이라 교양 과목과 예시 학생의 수강 내역은 가상이에요. 팀이 확인하지 않은 규정은 판정하지 않고 &lsquo;확인 필요&rsquo;로 보여 드려요.
          </p>
        </div>
      </div>
    </Shell>
  );
}
