"use client";

import { AnimatePresence, motion, MotionConfig, useDragControls } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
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
  bookmark: "M6.5 4.5h11v15.5l-5.5-4-5.5 4z",
  arrowUp: "M12 19.5v-15M6 10.5l6-6 6 6",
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
const STATUS: Record<Status, { label: string; cls: string; ring: string; icon: IconName }> = {
  ok: { label: "충족", cls: "bg-ok-tint text-ok", ring: "stroke-ok", icon: "check" },
  warn: { label: "주의", cls: "bg-warn-tint text-warn", ring: "stroke-warn", icon: "alert" },
  fail: { label: "미충족", cls: "bg-fail-tint text-fail", ring: "stroke-fail", icon: "x" },
  check: { label: "확인 필요", cls: "bg-check-tint text-check", ring: "stroke-check", icon: "question" },
  info: { label: "참고", cls: "bg-primary-tint text-primary-dark", ring: "stroke-primary", icon: "info" },
};

export function StatusBadge({ status, label }: { status: Status; label?: string }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-bold ${s.cls}`}>
      <Icon name={s.icon} className="h-3.5 w-3.5" />
      {label ?? s.label}
    </span>
  );
}

/** 흰 판. 글과 숫자는 유리가 아니라 흰 바탕 위에 올려서 또렷하게 읽혀요. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[1.75rem] bg-white p-5 shadow-[0_1px_2px_rgb(0_45_86/0.05),0_10px_30px_rgb(0_45_86/0.07)] ${className}`}>{children}</section>;
}

/** 스토리 고리: 채운 만큼(0~1) 색이 차요. tone을 주면 상태 색, 안 주면 학교 색 그라데이션. */
export function Ring({ value, size = 72, tone, children }: { value: number; size?: number; tone?: Status; children: ReactNode }) {
  const id = useId();
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#146e7a" />
            <stop offset="0.55" stopColor="#002d56" />
            <stop offset="1" stopColor="#8d7150" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="16.6" fill="none" strokeWidth="2.4" className="stroke-surface" />
        <circle
          cx="18"
          cy="18"
          r="16.6"
          fill="none"
          strokeWidth="2.4"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${Math.max(0, Math.min(1, value)) * 100} 100`}
          stroke={tone ? undefined : `url(#${id})`}
          className={tone ? STATUS[tone].ring : ""}
        />
      </svg>
      <span className="flex items-center justify-center overflow-hidden rounded-full bg-white" style={{ width: size - 12, height: size - 12 }}>
        {children}
      </span>
    </span>
  );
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
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[86dvh] w-full max-w-lg flex-col rounded-t-[2rem] border border-white/75 bg-white/80 pb-[env(safe-area-inset-bottom)] shadow-2xl shadow-ink/20 backdrop-blur-2xl backdrop-saturate-150 md:bottom-6 md:rounded-[2rem] [@media(prefers-reduced-transparency:reduce)]:bg-white"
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
          <div aria-hidden className="mx-auto h-1.5 w-10 rounded-full bg-ink/20" />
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

// 버튼은 두 가지뿐: 주 버튼(채움)과 보조 버튼(유리). 누르는 순간 살짝 줄어들어요.
export const btn =
  "flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-lg font-bold transition-transform duration-100 ease-out [touch-action:manipulation] active:scale-[0.97] disabled:opacity-40";
export const btnPrimary = `${btn} bg-primary text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_8px_20px_rgb(20_110_122/0.35)]`;
export const btnGhost = `${btn} glass text-ink`;

export type Slide = { key: string; title: string; body: ReactNode };

/**
 * 스토리: 화면을 가득 채우고 한 장씩 넘겨 봐요. 자동으로 넘어가지 않아요.
 * 버튼, 좌우 화살표 키, 옆으로 밀기로 넘기고, 닫기 버튼·Esc로 닫아요.
 */
export function Story({ index, onIndex, header, slides }: { index: number | null; onIndex: (i: number | null) => void; header: ReactNode; slides: Slide[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = index !== null;
  const i = Math.min(index ?? 0, slides.length - 1);
  const go = (n: number) => (n >= slides.length ? onIndex(null) : n >= 0 && onIndex(n));

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={`${slides[i]?.title ?? ""} (${i + 1}/${slides.length})`}
      onCancel={(e) => {
        e.preventDefault();
        onIndex(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(i + 1);
        if (e.key === "ArrowLeft") go(i - 1);
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-ink/70"
    >
      {open && (
        <div className="mx-auto flex h-full w-full max-w-md flex-col overflow-hidden bg-[linear-gradient(165deg,#146e7a,#002d56_60%,#0a1f33)] text-white md:my-6 md:h-[calc(100dvh-3rem)] md:rounded-[2.5rem]">
          <ol aria-hidden className="flex gap-1 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
            {slides.map((sl, n) => (
              <li key={sl.key} className={`h-1 flex-1 rounded-full ${n <= i ? "bg-white" : "bg-white/30"}`} />
            ))}
          </ol>
          <div className="flex items-center justify-between gap-3 px-4 pt-3">
            <div className="min-w-0">{header}</div>
            <button type="button" onClick={() => onIndex(null)} aria-label="닫기" className="glass-dark flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-100 active:scale-90">
              <Icon name="x" className="h-5 w-5" />
            </button>
          </div>
          {/* 넘길 때 살짝 떠오르기만 해요. 내용은 처음부터 읽을 수 있게 완전히 숨기지 않아요. */}
          <motion.section
            key={slides[i].key}
            aria-live="polite"
            initial={{ opacity: 0.6, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...spring, duration: 0.25 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              const moved = info.offset.x + project(info.velocity.x);
              if (moved < -90) go(i + 1);
              else if (moved > 90) go(i - 1);
            }}
            className="m-4 min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[2rem] bg-white p-5 text-ink"
          >
            <h2 className="text-xl font-bold">{slides[i].title}</h2>
            <div className="mt-3">{slides[i].body}</div>
          </motion.section>
          <div className="flex gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="button" onClick={() => go(i - 1)} disabled={i === 0} aria-label="이전" className="glass-dark flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-100 active:scale-90 disabled:opacity-40">
              <Icon name="chevronLeft" className="h-6 w-6" />
            </button>
            <button type="button" onClick={() => go(i + 1)} className="glass-dark flex h-14 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full text-lg font-bold transition-transform duration-100 active:scale-[0.97]">
              {i === slides.length - 1 ? "다 봤어요" : "다음"}
              {i < slides.length - 1 && <Icon name="chevronRight" className="h-5 w-5" />}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

const WIDE = "(min-width: 1280px)";

/** 넓은 화면(가운데 칸 + 오른쪽 칸)인지 알려줘요. 서버와 첫 렌더에서는 false예요. */
export function useWide() {
  return useSyncExternalStore(
    (onChange) => {
      const media = matchMedia(WIDE);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => matchMedia(WIDE).matches,
    () => false,
  );
}

/** 넓은 화면의 두 칸 틀. 좁은 화면에서는 그냥 위아래로 쌓여요. */
export const twoCol = "xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-10";
export const rail = "xl:sticky xl:top-10 xl:flex xl:flex-col xl:gap-4";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/results", label: "졸업요건", icon: "cap" },
  { href: "/forfeit", label: "학점포기", icon: "swap" },
  { href: "/scholarships", label: "장학금", icon: "award" },
  { href: "/chat", label: "AI 상담", icon: "chat" },
];

/** 화면 틀: 휴대폰은 아래에 떠 있는 유리 탭 바, 태블릿·넓은 화면은 왼쪽에 떠 있는 유리 메뉴 */
export function Shell({ children, credit = true, wide = false }: { children: ReactNode; credit?: boolean; wide?: boolean }) {
  const path = usePathname();
  return (
    <>
      <nav
        aria-label="주요 메뉴"
        className="glass fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex w-fit gap-1 rounded-full p-1.5 md:sticky md:inset-x-auto md:top-4 md:bottom-auto md:mx-0 md:my-4 md:ml-4 md:h-[calc(100dvh-2rem)] md:w-20 md:shrink-0 md:flex-col md:gap-2 md:rounded-[2rem] md:p-3 lg:w-60 lg:p-4"
      >
        <Link href="/" aria-label="외길 첫 화면" className="mb-4 hidden min-h-12 items-center justify-center gap-2.5 text-2xl font-extrabold tracking-tight text-primary md:flex lg:justify-start lg:px-2">
          <Logo className="h-9 w-9" />
          <span className="hidden lg:inline">외길</span>
        </Link>
        {TABS.map((t) => {
          const active = path === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-label={t.label}
              aria-current={active ? "page" : undefined}
              className={`flex h-13 w-16 items-center justify-center gap-3 rounded-full font-bold transition-transform duration-100 active:scale-[0.94] md:h-14 md:w-full lg:justify-start lg:px-4 ${
                active ? "bg-white text-primary-dark shadow-[0_2px_10px_rgb(0_45_86/0.14)]" : "text-ink-soft"
              }`}
            >
              <Icon name={t.icon} className="h-6 w-6" />
              <span className="hidden lg:inline">{t.label}</span>
            </Link>
          );
        })}
        <div className="mt-auto hidden px-2 lg:block">
          <HufsSignature className="h-7" />
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">입력한 내용은 이 기기에만 저장돼요.</p>
        </div>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-20 flex h-14 items-center justify-between rounded-b-3xl !border-x-0 !border-t-0 px-5 md:hidden">
          <Link href="/" className="flex min-h-11 items-center gap-2 text-xl font-extrabold tracking-tight text-primary">
            <Logo className="h-7 w-7" />
            외길
          </Link>
          <HufsSignature className="h-6" />
        </header>
        <main id="main" className="flex-1 px-4 pt-5 pb-28 md:px-8 md:py-10">
          <div className={`mx-auto w-full max-w-2xl ${wide ? "xl:max-w-6xl" : ""}`}>
            {children}
            {credit && <BooCredit className="mt-10" />}
          </div>
        </main>
      </div>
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
