"use client";

import { animate, motion, useAnimationControls, useMotionValue, useMotionValueEvent } from "framer-motion";
import Image from "next/image";
import { useRef, useState } from "react";
import { Confetti } from "@/components/Boo";
import { Card, Icon, Shell } from "@/components/ui";
import { project, spring, springBouncy } from "@/lib/motion";

// 공식 이미지만 그대로 씁니다. 그림은 바꾸지 않고 위치·회전판·같은 비율의 크기만 움직여요.
// 공식 360° 이미지: 정면에서 시작해 한 바퀴 (지식출판콘텐츠원 IP 안내)
const TURN = ["05", "06", "07", "08", "01", "02", "03", "04"];
const STEP = 44; // 돌림판을 이만큼 밀면 한 장 넘어가요

const ACTIONS = [
  { id: "dance", label: "춤추기", src: "/boo/16.png", alt: "신나게 춤추는 부", line: "황혼이 오면 날개를 펴요. 지금은… 춤을 춰요." },
  { id: "guitar", label: "기타 치기", src: "/boo/17.png", alt: "기타를 치는 부", line: "한 곡만 칠게요. 코드는 세 개 알아요." },
  { id: "music", label: "노래 듣기", src: "/boo/12.png", alt: "헤드폰을 쓰고 노래를 듣는 부", line: "이 노래, 과제할 때 들으면 좋아요." },
  { id: "picnic", label: "소풍 가기", src: "/boo/08.png", alt: "돗자리에 앉아 쉬는 부", line: "공강엔 잔디밭이죠. 자리 맡아 뒀어요." },
  { id: "nap", label: "낮잠 자기", src: "/boo/13.png", alt: "바닥에 엎드려 자는 부", line: "시험 기간엔 눕는 것도 계획이에요…" },
  { id: "cake", label: "케이크 받기", src: "/boo/06.png", alt: "고깔모자를 쓰고 케이크를 든 부", line: "오늘 수고한 사람, 케이크 받아요." },
] as const;
type Action = (typeof ACTIONS)[number];

const PET_LINES = [
  "어… 간지러워요.",
  "지금 뭐 하고 있었더라…",
  "오늘도 고생했어요. 잠깐 쉬어 가요.",
  "힘들 땐 기대도 돼요. 품은 넓어요.",
  "저는 하늘색 알에서 태어났어요.",
];

const mod = (n: number, m: number) => ((n % m) + m) % m;
const snap = (v: number) => Math.round(v / STEP) * STEP;

export default function Play() {
  const stage = useRef<HTMLDivElement>(null);
  const turn = useMotionValue(0);
  const hop = useAnimationControls();
  const [frame, setFrame] = useState(0);
  const [action, setAction] = useState<Action | null>(null);
  const [line, setLine] = useState("안녕하세요, 부예요. 저를 끌거나, 돌리거나, 쓰다듬어 보세요.");
  const [pets, setPets] = useState(0);

  useMotionValueEvent(turn, "change", (v) => setFrame(mod(Math.round(v / STEP), TURN.length)));

  const spinTo = (target: number, velocity = 0) => {
    setAction(null);
    const from = turn.get();
    animate(turn, snap(target), { ...spring, duration: 0.9, velocity });
    if (Math.abs(target - from) >= STEP * TURN.length) setLine("어지러워요… 한 바퀴 더요?");
  };

  const pet = () => {
    setPets((n) => n + 1);
    setLine(PET_LINES[pets % PET_LINES.length]);
    hop.start({ y: [0, -12, 0], transition: { duration: 0.35, ease: "easeOut" } });
  };

  const fly = () => {
    setLine("우아… 잠깐 날았어요. 부엉이니까요.");
    hop.start({ y: [0, -90, 0], transition: { duration: 0.9, ease: [0.3, 0, 0.3, 1] } });
  };

  const act = (a: Action) => {
    const next = action?.id === a.id ? null : a;
    setAction(next);
    setLine(next ? next.line : "다시 왔어요. 또 뭐 할까요?");
  };

  const arrow = "flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-surface-soft text-ink transition-transform duration-100 active:scale-90";

  return (
    <Shell>
      <div className="md:grid md:grid-cols-2 md:items-start md:gap-10 lg:gap-14">
        <div className="md:sticky md:top-10">
          <h1 className="text-[28px] leading-tight font-extrabold">부랑 놀기</h1>
          <p className="mt-2 leading-relaxed text-ink-soft">잠깐 쉬어 가요. 부를 끌고, 돌리고, 쓰다듬을 수 있어요.</p>

          <Card className="relative mt-5 overflow-hidden !p-0">
            <p role="status" className="mx-5 mt-5 min-h-[4.5rem] rounded-2xl bg-boo-tint px-4 py-3 leading-snug font-medium">
              {line}
            </p>

            <div ref={stage} className="relative flex h-72 items-end justify-center px-4 pb-2">
              {action?.id === "cake" && <Confetti key={pets} />}
              <motion.button
                type="button"
                drag
                dragSnapToOrigin
                dragConstraints={stage}
                dragElastic={0.35}
                dragTransition={{ bounceStiffness: 220, bounceDamping: 24 }}
                whileDrag={{ scale: 1.04 }}
                onDragEnd={() => setLine("우아… 잠깐 날았어요. 부엉이니까요.")}
                onTap={pet}
                animate={hop}
                aria-label={`${action ? action.alt : "부"}. 누르면 쓰다듬고, 끌면 같이 날아요`}
                className="relative h-64 w-64 cursor-grab touch-none rounded-3xl active:cursor-grabbing"
              >
                <motion.span className="absolute inset-0" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={springBouncy}>
                {TURN.map((n, i) => (
                  <Image
                    key={n}
                    src={`/boo/360/${n}.png`}
                    alt=""
                    fill
                    sizes="256px"
                    priority
                    draggable={false}
                    className={`object-contain select-none ${!action && i === frame ? "opacity-100" : "opacity-0"}`}
                  />
                ))}
                {action && <Image key={action.id} src={action.src} alt="" fill sizes="256px" draggable={false} className="object-contain select-none" />}
                </motion.span>
              </motion.button>
            </div>

            <div className="flex items-center gap-3 border-t border-surface/70 p-4">
              <button type="button" className={arrow} aria-label="왼쪽으로 돌리기" onClick={() => spinTo(turn.get() - STEP)}>
                <Icon name="chevronLeft" />
              </button>
              <motion.div
                onPanStart={() => setAction(null)}
                onPan={(_, info) => turn.set(turn.get() + info.delta.x)}
                onPanEnd={(_, info) => spinTo(turn.get() + project(info.velocity.x), info.velocity.x)}
                className="flex h-12 flex-1 cursor-ew-resize touch-none items-center justify-center gap-2 rounded-full bg-surface-soft text-sm font-semibold text-ink-soft select-none"
              >
                <Icon name="swap" className="h-4 w-4" />
                돌림판을 밀어 보세요
              </motion.div>
              <button type="button" className={arrow} aria-label="오른쪽으로 돌리기" onClick={() => spinTo(turn.get() + STEP)}>
                <Icon name="chevronRight" />
              </button>
            </div>
          </Card>
          <p className="mt-3 text-sm text-ink-soft tabular-nums">오늘 쓰다듬은 횟수 {pets}번</p>
        </div>

        <div className="mt-8 flex flex-col gap-10 md:mt-0">
          <section aria-labelledby="actions-heading">
            <h2 id="actions-heading" className="text-xl font-bold">부에게 시켜 보기</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {ACTIONS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={action?.id === a.id}
                  onClick={() => act(a)}
                  className={`flex min-h-14 cursor-pointer items-center justify-center rounded-2xl px-3 text-base font-bold transition-transform duration-100 active:scale-[0.97] ${
                    action?.id === a.id ? "bg-primary text-white" : "bg-white text-ink"
                  }`}
                >
                  {a.label}
                </button>
              ))}
              <button
                type="button"
                onClick={fly}
                className="col-span-2 flex min-h-14 cursor-pointer items-center justify-center rounded-2xl bg-primary-tint px-3 text-base font-bold text-primary-dark transition-transform duration-100 active:scale-[0.97]"
              >
                같이 날아 보기
              </button>
            </div>
          </section>

          <section aria-labelledby="story-heading">
            <h2 id="story-heading" className="text-xl font-bold">부는 어떤 친구예요?</h2>
            <Card className="mt-3 flex flex-col gap-3 leading-relaxed">
              <p>부는 한국외대의 상징인 미네르바의 부엉이에서 온 마스코트예요. 조금 맹한 구석이 있지만, 보고 있으면 피식 웃음이 나는 편안한 친구예요.</p>
              <p>지혜의 숲에서 세 부엉이가 하늘색 알을 돌봐 태어났어요. 하늘처럼 온 세상을 잇는 일을 하고 싶어서 외대 캠퍼스로 날아왔어요.</p>
              <p>힘든 날엔 커다랗고 따뜻한 품에 잠깐 기대도 돼요.</p>
              <a
                href="https://www.hufs.ac.kr/hufs/11137/subview.do"
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-primary-dark underline underline-offset-4"
              >
                공식 캐릭터 소개 보기
                <Icon name="arrowUpRight" className="h-4 w-4" />
              </a>
            </Card>
          </section>
        </div>
      </div>
    </Shell>
  );
}
