"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { spring } from "@/lib/motion";
import type { Source, Status } from "@/lib/rules";
import { Boo } from "./Boo";

/** 기기의 "동작 줄이기" 설정을 따릅니다 */
export function Motion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

// 아이콘은 이 한 벌만 씁니다 (24px 격자, 같은 선 굵기). 글자(›, ×, →)를 아이콘처럼 쓰지 않아요.
const ICONS = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  alert: "M12 4.5l8.5 15h-17l8.5-15zM12 10v4.5M12 17v.4",
  x: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  question: "M3.5 12a8.5 8.5 0 1017 0 8.5 8.5 0 00-17 0M9.8 9.7a2.3 2.3 0 114 1.5c-.8.7-1.8 1.2-1.8 2.4M12 16.5v.3",
  info: "M12 11v6M12 7.6v.4M3.5 12a8.5 8.5 0 1017 0 8.5 8.5 0 00-17 0",
  chevronRight: "M9.5 5.5L16 12l-6.5 6.5",
  chevronLeft: "M14.5 5.5L8 12l6.5 6.5",
  chevronDown: "M5.5 9.5L12 16l6.5-6.5",
  arrowRight: "M4.5 12h15M13.5 6l6 6-6 6",
  arrowUpRight: "M7.5 16.5l9-9M9 7.5h7.5V15",
  plus: "M12 5v14M5 12h14",
  cap: "M2.8 9.5L12 5l9.2 4.5L12 14 2.8 9.5zM6.5 11.6V16c0 1.2 2.4 2.5 5.5 2.5s5.5-1.3 5.5-2.5v-4.4",
  swap: "M7 7.5h11M15 4.5l3 3-3 3M17 16.5H6M9 13.5l-3 3 3 3",
  chat: "M5 6h14v10.5h-8.5L5 20.5V6z",
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

// 상태는 색 + 아이콘 + 글자를 항상 함께 보여줍니다.
const STATUS: Record<Status, { label: string; cls: string; icon: IconName }> = {
  ok: { label: "충족", cls: "text-ok", icon: "check" },
  warn: { label: "주의", cls: "text-warn", icon: "alert" },
  fail: { label: "미충족", cls: "text-fail", icon: "x" },
  check: { label: "확인 필요", cls: "text-check", icon: "question" },
  info: { label: "참고", cls: "text-primary-dark", icon: "info" },
};

export function StatusBadge({ status, label }: { status: Status; label?: string }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-sm font-bold ${s.cls}`}>
      <Icon name={s.icon} className="h-4 w-4" />
      {label ?? s.label}
    </span>
  );
}

/** 흰 판. 회색 바탕 위에 올라가므로 테두리 없이 구분돼요. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-white p-5 ${className}`}>{children}</section>;
}

/** 근거: 원문 문장, 원문 링크, 마지막 확인일, 규칙 버전 */
export function SourceLine({ source }: { source: Source }) {
  return (
    <details className="group mt-3 text-sm text-ink-soft">
      <summary className="-ml-1 flex min-h-11 w-fit cursor-pointer list-none items-center gap-1 rounded-lg px-1 font-semibold text-primary-dark [&::-webkit-details-marker]:hidden">
        근거 보기
        <Icon name="chevronDown" className="h-4 w-4 transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <blockquote className="rounded-2xl bg-surface-soft p-4 leading-relaxed">“{source.evidence}”</blockquote>
      <p className="mt-2">
        {source.url ? (
          <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary-dark underline underline-offset-4">
            {source.title}
            <Icon name="arrowUpRight" className="h-4 w-4" />
          </a>
        ) : (
          <span>{source.title} · 원문 링크 준비 중</span>
        )}
      </p>
      <p>
        마지막 확인 {source.checked} · 규칙 {source.version}
      </p>
    </details>
  );
}

/** 어려운 말: 누르면 풀이가 펼쳐져요 */
export function Term({ word, children }: { word: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="-my-2 cursor-pointer py-2 text-left underline decoration-dotted underline-offset-4"
      >
        {word}
      </button>
      {open && <span className="mt-2 block rounded-2xl bg-primary-tint p-3 text-sm font-normal leading-relaxed text-ink">{children}</span>}
    </>
  );
}

/** 값이 바뀌면 숫자가 넘어가요. 화면에 적힌 숫자는 언제나 실제 값이에요 (세어 올라가지 않아요). */
export function AnimatedNumber({ to, decimals = 0 }: { to: number; decimals?: number }) {
  const text = to.toFixed(decimals);
  return (
    <span className="relative inline-block">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={text} className="inline-block" initial={{ y: "0.3em", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-0.3em", opacity: 0 }} transition={spring}>
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

// 버튼은 두 가지뿐: 주 버튼(채움)과 보조 버튼(옅은 바탕). 누르는 순간 살짝 줄어들어요.
export const btn =
  "flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 text-lg font-bold transition-transform duration-100 ease-out [touch-action:manipulation] active:scale-[0.97] disabled:opacity-40";
export const btnPrimary = `${btn} bg-primary text-white`;
export const btnGhost = `${btn} bg-primary-tint text-primary-dark`;

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/results", label: "졸업요건", icon: "cap" },
  { href: "/forfeit", label: "학점포기", icon: "swap" },
  { href: "/chat", label: "AI 상담", icon: "chat" },
];

/** 화면 틀: 휴대폰은 아래 탭, 태블릿은 왼쪽 아이콘 줄, 넓은 화면은 왼쪽 메뉴 */
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <>
      <main className="min-w-0 flex-1 bg-surface-soft px-5 pt-6 pb-8 md:px-8 md:py-10 lg:px-12">
        <div className="mx-auto w-full md:max-w-3xl lg:max-w-5xl">{children}</div>
      </main>
      <nav
        aria-label="주요 메뉴"
        className="glass sticky bottom-0 z-10 grid grid-cols-3 border-t border-ink/10 pb-[env(safe-area-inset-bottom)] md:top-0 md:order-first md:flex md:h-dvh md:w-20 md:shrink-0 md:flex-col md:gap-1 md:border-t-0 md:border-r md:px-2 md:py-4 lg:w-60 lg:p-4"
      >
        <Link href="/" className="mb-4 hidden min-h-11 items-center justify-center text-lg font-extrabold tracking-tight text-primary md:flex lg:justify-start lg:px-4 lg:text-2xl">
          외길
        </Link>
        {TABS.map((t) => {
          const active = path === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold transition-transform duration-100 active:scale-[0.96] md:rounded-2xl lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-base ${
                active ? "text-primary md:bg-primary-tint" : "text-ink-soft"
              }`}
            >
              <Icon name={t.icon} className="h-6 w-6" />
              {t.label}
            </Link>
          );
        })}
        <p className="mt-auto hidden px-4 text-sm leading-relaxed text-ink-soft lg:block">입력한 내용은 이 기기에만 저장돼요.</p>
      </nav>
    </>
  );
}

/** 프로필이 없을 때 보여주는 빈 화면 */
export function NoProfile() {
  return (
    <div className="flex flex-col items-center gap-6 pt-16 text-center md:mx-auto md:max-w-sm">
      <Boo moment="empty" size={180} bubble="아직 입력한 내용이 없어요. 같이 시작해 볼까요?" />
      <Link href="/" className={btnPrimary}>
        내 정보 입력하기
      </Link>
    </div>
  );
}
