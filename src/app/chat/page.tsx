"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BooFace } from "@/components/Boo";
import { BooCredit, Card, Compare, Icon, NoProfile, rail, Ring, Shell, SourceLine, twoCol, useWide } from "@/components/ui";
import { CURRICULUM } from "@/lib/data";
import { spring } from "@/lib/motion";
import { useProfile } from "@/lib/profile";
import { forfeitPreview, graduationCheck, isRequired, NATIONAL_MIN_CREDITS, type Profile, type Source } from "@/lib/rules";

type CompareRow = { label: string; before: number; after: number; decimals?: number; suffix?: string; tone?: "ink" | "primary" | "warn" | "fail" };
type Message = { from: "me" | "boo"; text: string; rows?: CompareRow[]; source?: Source; link?: { href: string; label: string } };

const SUGGESTIONS = [
  "Critical Writing (2) 포기하면 장학금 어떻게 돼?",
  "졸업까지 뭐가 남았어?",
  "컴퓨팅사고 꼭 들어야 해?",
  "지금 신청할 수 있는 장학금 있어?",
];

// 시제품: 미리 정해 둔 답변. 숫자는 모두 규칙 코드가 계산하고, 여기서는 문장만 만듭니다.
// (본선에서는 CLOVA Studio가 질문을 이해해 같은 계산 함수를 고르게 됩니다.)
function answer(q: string, profile: Profile): Omit<Message, "from"> {
  if (q.includes("포기")) {
    const course = CURRICULUM.catalog.find((c) => q.includes(c.name) && profile.courses.some((t) => t.id === c.id));
    const p = course && forfeitPreview(profile, CURRICULUM, course.id);
    if (!p) return { text: "어떤 과목을 포기할지 과목 이름을 같이 알려 주세요. 들은 과목 중에서 찾아볼게요." };
    const parts = [`${p.course.name}(${p.course.grade}, ${p.course.credits}학점)을 포기하면 그 학기 평점은 ${p.gpa.before.toFixed(2)} → ${p.gpa.after.toFixed(2)}이 돼요.`];
    if (!p.eligible) parts.unshift(`그런데 이 과목은 신청할 수 없어요. ${p.reasons.join(" ")}`);
    if (p.national.after === "fail")
      parts.push(`하지만 국가장학금은 이수학점이 ${p.national.creditsBefore} → ${p.national.creditsAfter}학점이 되어 최소 ${NATIONAL_MIN_CREDITS}학점 기준에 못 미쳐요.`);
    else if (p.national.after === "check") parts.push("국가장학금은 제가 확실히 판정할 수 없어서 '확인 필요'로 둘게요.");
    else parts.push("국가장학금 이수학점 기준은 계속 채워요.");
    parts.push("교내장학금은 포기 전 기준으로 심사해서 영향이 없어요.");
    const req = p.graduation.find((g) => isRequired(g.before.key));
    if (req) parts.push(`${req.before.label}는 ${req.before.done}/${req.before.need} → ${req.after.done}/${req.after.need}${req.after.unit}이 돼서 다시 채워야 해요.`);
    return {
      text: parts.join(" "),
      // 답변 안에 계산 결과를 그대로 보여줘요 (학점포기 화면과 같은 숫자)
      rows: [
        { label: "그 학기 평점", before: p.gpa.before, after: p.gpa.after, decimals: 2, tone: "primary" },
        { label: "국가장학금 이수학점", before: p.national.creditsBefore, after: p.national.creditsAfter, suffix: "학점", tone: p.national.after === "fail" ? "fail" : "ink" },
      ],
      source: CURRICULUM.sources.scholarship,
      link: { href: "/forfeit", label: "학점포기 미리 보기 열기" },
    };
  }
  if (q.includes("컴퓨팅")) {
    return { text: "이 규정은 팀이 아직 확인하지 못했어요. 잘못 안내하지 않으려고 '확인 필요'로 둘게요. 학사종합지원센터 공지를 확인해 주세요." };
  }
  if (q.includes("졸업") || q.includes("남았")) {
    const items = graduationCheck(profile, CURRICULUM);
    const missing = items.flatMap((i) => i.missing);
    return {
      text: `졸업까지 ${items[0].need - items[0].done}학점 남았어요. ${missing.length ? `아직 안 들은 필수 과목은 ${missing.join(", ")}, 이렇게 ${missing.length}개예요.` : "필수 과목은 다 들었어요."}`,
      source: CURRICULUM.sources.credits,
      link: { href: "/results", label: "졸업요건 자세히 보기" },
    };
  }
  if (q.includes("장학")) {
    return { text: "지금은 설명용 가상 공고 1건만 있어요. ○○재단 장학금은 거주지·성적 조건은 맞지만, 소득구간을 입력하지 않아서 '확인 필요'예요. 실제 공고는 팀이 검수한 뒤에 보여 드릴게요." };
  }
  return { text: "아직 시제품이라 정해진 질문 몇 가지만 답할 수 있어요. 아래 예시 질문을 눌러 보세요." };
}

export default function Chat() {
  const profile = useProfile();
  const wide = useWide();
  const [messages, setMessages] = useState<Message[]>([
    { from: "boo", text: "안녕하세요, 부예요. 궁금한 걸 물어보세요. 계산은 검수된 규칙이 하고, 저는 쉽게 설명해 드려요." },
  ]);
  const [thinking, setThinking] = useState(false);
  const [input, setInput] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 1) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking]);

  if (profile === undefined) return null;
  if (profile === null) return <Shell><NoProfile /></Shell>;

  const ask = (q: string) => {
    if (!q.trim() || thinking) return;
    setMessages((m) => [...m, { from: "me", text: q.trim() }]);
    setInput("");
    setThinking(true);
    setTimeout(() => {
      setMessages((m) => [...m, { from: "boo", ...answer(q, profile) }]);
      setThinking(false);
    }, 900);
  };

  const fresh = messages.length === 1 && !thinking;
  const lastAnswer = messages.findLast((m) => m.from === "boo" && (m.rows || m.source));

  return (
    <Shell credit={false} wide>
      <div className={twoCol}>
      {/* 대화방처럼: 위에 상대 정보, 가운데 말풍선, 아래에 떠 있는 입력창 */}
      <div className="flex min-h-[calc(100dvh-12rem)] flex-col md:min-h-[calc(100dvh-5rem)]">
        <header className="flex items-center gap-3">
          <Ring value={1} size={56}>
            <BooFace moment={thinking ? "thinking" : "greeting"} />
          </Ring>
          <div className="min-w-0">
            <h1 className="text-lg leading-tight font-extrabold">부</h1>
            <p className="text-sm text-ink-soft">{thinking ? "규칙으로 계산하는 중이에요…" : "계산은 검수된 규칙이, 설명은 부가 해요"}</p>
          </div>
        </header>

        <ol className="mt-5 flex flex-col gap-2.5" aria-live="polite">
          {messages.map((m, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0.5, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={spring}
              className={`max-w-[86%] rounded-[1.4rem] px-4 py-3 leading-relaxed ${
                m.from === "me"
                  ? "self-end rounded-br-md bg-[linear-gradient(135deg,#1b8794,#0f5560)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]"
                  : "self-start rounded-bl-md bg-white shadow-[0_1px_2px_rgb(0_45_86/0.06),0_6px_18px_rgb(0_45_86/0.06)]"
              }`}
            >
              <span className="sr-only">{m.from === "me" ? "나: " : "부: "}</span>
              {m.text}
              {m.rows && (
                <div className="mt-3 divide-y divide-surface/70 rounded-2xl bg-surface-soft px-4 py-1">
                  {m.rows.map((r) => (
                    <Compare key={r.label} {...r} />
                  ))}
                </div>
              )}
              {m.link && (
                <Link href={m.link.href} className="mt-2 flex min-h-11 w-fit items-center gap-1 font-bold text-primary-dark underline underline-offset-4">
                  {m.link.label}
                  <Icon name="chevronRight" className="h-4 w-4" />
                </Link>
              )}
              {m.source && <SourceLine source={m.source} />}
            </motion.li>
          ))}
          {thinking && <li className="self-start rounded-[1.4rem] rounded-bl-md bg-white px-4 py-3 text-ink-soft">규칙으로 계산하는 중이에요…</li>}
        </ol>
        <div ref={end} className="h-4" />
        {/* 넓은 화면의 첫 화면: 빈 자리에 예시 질문을 크게 보여줘요 */}
        {wide && fresh && (
          <ul aria-label="예시 질문" className="my-auto grid grid-cols-2 gap-3 py-6">
            {SUGGESTIONS.map((s) => (
              <li key={s}>
                <button type="button" onClick={() => ask(s)} className="flex h-full min-h-24 w-full cursor-pointer items-end rounded-3xl bg-white p-5 text-left text-lg leading-snug font-bold shadow-[0_1px_2px_rgb(0_45_86/0.05),0_10px_30px_rgb(0_45_86/0.07)] transition-transform duration-100 active:scale-[0.98]">
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}
        <BooCredit className="mt-2" />

        <div className="sticky bottom-24 z-10 mt-auto pt-4 md:bottom-4">
          <ul aria-label="예시 질문" hidden={wide && fresh} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0 [&[hidden]]:hidden">
            {SUGGESTIONS.map((s) => (
              <li key={s} className="shrink-0">
                <button type="button" onClick={() => ask(s)} disabled={thinking} className="glass min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-transform duration-100 active:scale-95 disabled:opacity-50">
                  {s}
                </button>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="glass flex items-center gap-2 rounded-full p-1.5 pl-5"
          >
            <label className="min-w-0 flex-1">
              <span className="sr-only">부에게 질문하기</span>
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="부에게 물어보기" className="min-h-11 w-full bg-transparent placeholder:text-ink-soft focus:outline-none" />
            </label>
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              aria-label="보내기"
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-transform duration-100 active:scale-90 disabled:opacity-40"
            >
              <Icon name="arrowUp" className="h-5 w-5" />
            </button>
          </form>
        </div>
      </div>

      {/* 넓은 화면: 부가 답하는 방법과, 마지막 답에 쓴 숫자·근거 */}
      {wide && (
        <aside aria-label="답변의 근거" className={rail}>
          <Card>
            <h2 className="font-bold">부는 이렇게 답해요</h2>
            <ul className="mt-3 flex flex-col gap-2.5 leading-relaxed">
              {["숫자는 검수된 규칙이 계산해요. 부는 설명만 해요.", "답마다 근거 문장과 마지막 확인일을 보여줘요.", "확실하지 않으면 '확인 필요'라고 말해요."].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-ok" />
                  {t}
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="font-bold">마지막 답에 쓴 숫자</h2>
            {lastAnswer ? (
              <>
                {lastAnswer.rows && (
                  <div className="mt-2 divide-y divide-surface/70">
                    {lastAnswer.rows.map((r) => (
                      <Compare key={r.label} {...r} />
                    ))}
                  </div>
                )}
                {lastAnswer.source && <SourceLine source={lastAnswer.source} />}
              </>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">질문하면 계산에 쓴 숫자와 근거가 여기에 보여요.</p>
            )}
          </Card>
        </aside>
      )}
      </div>
    </Shell>
  );
}
