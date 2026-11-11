"use client";

import { AnimatePresence, motion, MotionConfig, useDragControls } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { project, spring, springSheet } from "@/lib/motion";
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
  award: "M12 14.5a5.5 5.5 0 100-11 5.5 5.5 0 000 11zM8.6 13.4L7 20.5l5-2.8 5 2.8-1.6-7.1",
  smile: "M3.5 12a8.5 8.5 0 1017 0 8.5 8.5 0 00-17 0M8.5 14.2c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2M9 9.6v.4M15 9.6v.4",
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** 외길 마크: 한 방향을 가리키는 나침반. 학교 교표와 섞지 않은 독자 도안이에요 (public/logo/oegil-mark.svg와 같은 그림). */
export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={`shrink-0 ${className}`}>
      <circle cx="24" cy="24" r="24" fill="#146E7A" />
      <circle cx="24" cy="24" r="17.5" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.5" />
      <g transform="rotate(38 24 24)">
        <path d="M24 7.5l5.2 16.5H18.8z" fill="#fff" />
        <path d="M24 40.5l5.2-16.5H18.8z" fill="#D9B98A" />
      </g>
      <circle cx="24" cy="24" r="2.2" fill="#146E7A" />
    </svg>
  );
}

/** 학교 공식 시그니처(국영문 혼용 가로형). 색·비율·구성을 바꾸지 않고 그대로 씁니다. */
export function HufsSignature({ className = "h-8" }: { className?: string }) {
  return <Image src="/hufs/signature-ko-en.png" alt="한국외국어대학교" width={454} height={110} className={`w-auto ${className}`} />;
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

const TONE = { ink: "text-ink", primary: "text-primary-dark", warn: "text-warn", fail: "text-fail" } as const;

/** 지금 → 포기하면: 두 값을 나란히 보여주는 한 줄 */
export function Compare({
  label,
  before,
  after,
  decimals = 0,
  suffix,
  tone = "ink",
}: {
  label: ReactNode;
  before: number;
  after: number;
  decimals?: number;
  suffix?: string;
  tone?: keyof typeof TONE;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <p className="min-w-0 font-semibold">{label}</p>
      <p className="flex shrink-0 items-baseline gap-2 tabular-nums">
        <span className="sr-only">지금</span>
        <span className="text-lg font-semibold text-ink-soft">{before.toFixed(decimals)}</span>
        <Icon name="arrowRight" className="h-4 w-4 self-center text-ink-soft" />
        <span className="sr-only">포기하면</span>
        <span className={`text-2xl font-extrabold ${TONE[tone]}`}>
          <AnimatedNumber to={after} decimals={decimals} />
        </span>
        {suffix && <span className="text-sm font-semibold text-ink-soft">{suffix}</span>}
      </p>
    </div>
  );
}

/** 캐릭터 저작권 표기 (지식출판콘텐츠원 사용 안내의 필수 표기) */
export function BooCredit({ className = "" }: { className?: string }) {
  return <p className={`text-center text-xs text-ink-soft ${className}`}>Boo©한국외국어대학교 지식출판콘텐츠원</p>;
}

/**
 * 아래에서 올라오는 시트. 손잡이를 끌어내리거나, 바깥을 누르거나, 닫기 버튼·Esc로 닫아요.
 * <dialog>를 써서 포커스가 시트 안에 머물고, 닫으면 열었던 버튼으로 돌아가요.
 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useDragControls();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open || dialog.open) return;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      <motion.div className="absolute inset-0 bg-ink/40" initial={false} animate={{ opacity: open ? 1 : 0 }} transition={{ duration: 0.2 }} onClick={onClose} />
      <motion.div
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[86dvh] w-full max-w-lg flex-col rounded-t-[2rem] bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl shadow-ink/20"
        initial={false}
        animate={{ y: open ? 0 : "100%" }}
        transition={springSheet}
        onAnimationComplete={() => {
          if (!open) ref.current?.close();
        }}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 1 }}
        onDragEnd={(_, info) => {
          // 손을 뗀 속도까지 더해서, 절반 넘게 내려갈 것 같으면 닫아요
          if (info.offset.y + project(info.velocity.y) > 160) onClose();
        }}
      >
        <div className="shrink-0 cursor-grab touch-none px-5 pt-3 pb-2 active:cursor-grabbing" onPointerDown={(e) => drag.start(e)}>
          <div aria-hidden className="mx-auto h-1.5 w-10 rounded-full bg-surface" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label="닫기"
              className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-transform duration-100 active:scale-90"
            >
              <Icon name="x" className="h-6 w-6" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
      </motion.div>
    </dialog>
  );
}

// 버튼은 두 가지뿐: 주 버튼(채움)과 보조 버튼(옅은 바탕). 누르는 순간 살짝 줄어들어요.
export const btn =
  "flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 text-lg font-bold transition-transform duration-100 ease-out [touch-action:manipulation] active:scale-[0.97] disabled:opacity-40";
export const btnPrimary = `${btn} bg-primary text-white`;
export const btnGhost = `${btn} bg-primary-tint-strong text-primary-dark`;

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/results", label: "졸업요건", icon: "cap" },
  { href: "/forfeit", label: "학점포기", icon: "swap" },
  { href: "/scholarships", label: "장학금", icon: "award" },
  { href: "/chat", label: "AI 상담", icon: "chat" },
  { href: "/play", label: "부랑 놀기", icon: "smile" },
];

/** 화면 틀: 휴대폰은 아래 탭, 태블릿은 왼쪽 아이콘 줄, 넓은 화면은 왼쪽 메뉴 */
export function Shell({ children, credit = true }: { children: ReactNode; credit?: boolean }) {
  const path = usePathname();
  return (
    <>
      <main id="main" className="min-w-0 flex-1 bg-surface-soft px-5 pt-6 pb-8 md:px-8 md:py-10 lg:px-12">
        <div className="mx-auto w-full md:max-w-3xl lg:max-w-5xl">
          {children}
          {credit && <BooCredit className="mt-10" />}
        </div>
      </main>
      <nav
        aria-label="주요 메뉴"
        className="glass sticky bottom-0 z-10 grid grid-cols-5 border-t border-ink/10 pb-[env(safe-area-inset-bottom)] md:top-0 md:order-first md:flex md:h-dvh md:w-20 md:shrink-0 md:flex-col md:gap-1 md:border-t-0 md:border-r md:px-2 md:py-4 lg:w-60 lg:p-4"
      >
        <Link href="/" aria-label="외길 첫 화면" className="mb-4 hidden min-h-11 items-center justify-center gap-2.5 text-2xl font-extrabold tracking-tight text-primary md:flex lg:justify-start lg:px-3">
          <Logo className="h-9 w-9" />
          <span className="hidden lg:inline">외길</span>
        </Link>
        {TABS.map((t) => {
          const active = path === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold sm:text-xs transition-transform duration-100 active:scale-[0.96] md:rounded-2xl lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-base ${
                active ? "text-primary md:bg-primary-tint" : "text-ink-soft"
              }`}
            >
              <Icon name={t.icon} className="h-6 w-6" />
              {t.label}
            </Link>
          );
        })}
        <div className="mt-auto hidden px-3 lg:block">
          <HufsSignature className="h-7" />
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">입력한 내용은 이 기기에만 저장돼요.</p>
        </div>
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
