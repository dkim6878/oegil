"use client";

import { animate, MotionConfig, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Source, Status } from "@/lib/rules";
import { Boo } from "./Boo";

/** 기기의 "동작 줄이기" 설정을 따릅니다 */
export function Motion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

// 상태는 색 + 아이콘 + 글자를 항상 함께 보여줍니다.
const STATUS: Record<Status, { label: string; cls: string; icon: string }> = {
  ok: { label: "충족", cls: "bg-ok-tint text-ok", icon: "M5 12.5l4.5 4.5L19 7.5" },
  warn: { label: "주의", cls: "bg-warn-tint text-warn", icon: "M12 4l9 16H3L12 4zm0 6v4m0 3v.5" },
  fail: { label: "미충족", cls: "bg-fail-tint text-fail", icon: "M6 6l12 12M18 6L6 18" },
  check: { label: "확인 필요", cls: "bg-check-tint text-check", icon: "M9 9a3 3 0 115 2.2c-1 .8-2 1.4-2 2.8m0 3v.5" },
  info: { label: "참고", cls: "bg-primary-tint text-primary-dark", icon: "M12 8v.5M12 11v6M4 12a8 8 0 1016 0 8 8 0 00-16 0" },
};

export function StatusBadge({ status, label }: { status: Status; label?: string }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold ${s.cls}`}>
      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={s.icon} />
      </svg>
      {label ?? s.label}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-surface/70 bg-white p-5 ${className}`}>{children}</section>;
}

/** 근거: 원문 문장, 원문 링크, 마지막 확인일, 규칙 버전 */
export function SourceLine({ source }: { source: Source }) {
  return (
    <details className="mt-3 text-sm text-ink-soft">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-primary-dark">근거 보기</summary>
      <blockquote className="rounded-xl bg-surface-soft p-3 leading-relaxed">“{source.evidence}”</blockquote>
      <p className="mt-2">
        {source.url ? (
          <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-primary-dark underline">
            {source.title} ↗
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
      {open && <span className="mt-2 block rounded-xl bg-primary-tint p-3 text-sm font-normal leading-relaxed text-ink">{children}</span>}
    </>
  );
}

export function AnimatedNumber({ from, to, decimals = 0 }: { from: number; to: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const node = ref.current;
    if (!node || reduce) return;
    const controls = animate(from, to, {
      duration: 0.9,
      delay: 0.25,
      ease: "easeOut",
      onUpdate: (v) => (node.textContent = v.toFixed(decimals)),
    });
    return () => controls.stop();
  }, [from, to, decimals, reduce]);
  // 화면낭독기는 움직이는 숫자 대신 최종 값만 읽어요
  return (
    <>
      <span ref={ref} aria-hidden>{to.toFixed(decimals)}</span>
      <span className="sr-only">{to.toFixed(decimals)}</span>
    </>
  );
}

export const btn =
  "flex min-h-14 w-full items-center justify-center rounded-2xl px-5 text-lg font-bold transition active:translate-y-0.5 disabled:opacity-40";
export const btnPrimary = `${btn} bg-primary text-white shadow-[0_4px_0_var(--color-primary-dark)] active:shadow-none`;
export const btnGhost = `${btn} bg-surface-soft text-ink`;

const TABS = [
  { href: "/results", label: "졸업요건", icon: "M5 12.5l4.5 4.5L19 7.5" },
  { href: "/forfeit", label: "학점포기", icon: "M7 7h11m0 0l-3-3m3 3l-3 3M17 17H6m0 0l3-3m-3 3l3 3" },
  { href: "/chat", label: "AI 상담", icon: "M5 6h14v10H10l-5 4V6z" },
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <>
      <main className="min-w-0 flex-1 px-5 pt-6 pb-8 lg:bg-surface-soft lg:px-12 lg:py-10">
        <div className="mx-auto w-full lg:max-w-5xl">{children}</div>
      </main>
      <nav aria-label="주요 메뉴" className="sticky bottom-0 grid grid-cols-3 border-t border-surface bg-white/95 backdrop-blur lg:top-0 lg:order-first lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:gap-1 lg:border-t-0 lg:border-r lg:p-4"
      >
        <Link href="/" className="mb-4 hidden min-h-11 items-center px-4 text-2xl font-extrabold tracking-tight text-primary lg:flex">
          외길
        </Link>
        {TABS.map((t) => {
          const active = path === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-4 lg:text-base ${active ? "text-primary lg:bg-primary-tint" : "text-ink-soft"}`}
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={active ? 2.6 : 2} strokeLinecap="round" strokeLinejoin="round">
                <path d={t.icon} />
              </svg>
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
    <div className="flex flex-col items-center gap-6 pt-16 text-center lg:mx-auto lg:max-w-sm">
      <Boo moment="empty" size={180} bubble="아직 입력한 내용이 없어요. 같이 시작해 볼까요?" />
      <Link href="/" className={btnPrimary}>
        내 정보 입력하기
      </Link>
    </div>
  );
}
