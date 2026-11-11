"use client";

import { motion, useAnimationControls, type TargetAndTransition } from "framer-motion";
import Image from "next/image";
import { useState } from "react";
import { BOO_POSES, BOO_TIPS, type BooMoment, type BooMotion } from "@/lib/boo";
import { spring, springBouncy } from "@/lib/motion";

const loop = (duration: number) => ({ duration, repeat: Infinity, ease: "easeInOut" as const });

const ENTER: Record<BooMotion, TargetAndTransition> = {
  float: { opacity: 0, x: -40 },
  tilt: { opacity: 0, scale: 0.9 },
  bob: { opacity: 0 },
  wobble: { opacity: 0 },
  pop: { opacity: 0, scale: 0.4 },
  fade: { opacity: 0 },
  peek: { opacity: 0, x: 60 },
  drop: { opacity: 0, y: -40 },
};

const IDLE: Record<BooMotion, TargetAndTransition> = {
  float: { y: [0, -6, 0], scale: [1, 1.02, 1], transition: loop(3.2) },
  tilt: { rotate: [-3, 3, -3], transition: loop(2.6) },
  bob: { y: [0, -3, 0], transition: loop(1.4) },
  wobble: { rotate: [-2, 2, -2], x: [-2, 2, -2], transition: loop(0.9) },
  pop: { y: [0, -4, 0], transition: loop(2.4) },
  fade: {},
  peek: { x: [0, -4, 0], transition: loop(3) },
  drop: { y: [0, -3, 0], transition: loop(3) },
};

type Props = {
  moment: BooMoment;
  size?: number; // 250px 이하로 써야 선명해요
  bubble?: string;
  bubbleSide?: "right" | "bottom" | "float"; // float: 부 아래에 떠서 주변 배치를 밀지 않아요
};

export function Boo({ moment, size = 160, bubble, bubbleSide = "bottom" }: Props) {
  const pose = BOO_POSES[moment];
  const bounce = useAnimationControls();
  const [tip, setTip] = useState<number | null>(null);
  const text = tip === null ? bubble : BOO_TIPS[tip];

  const onTap = () => {
    setTip((t) => ((t ?? -1) + 1) % BOO_TIPS.length);
    bounce.start({ y: [0, -14, 0], transition: { duration: 0.4, ease: "easeOut" } });
  };

  return (
    <div className={`relative flex items-center gap-3 ${bubbleSide === "bottom" ? "flex-col" : ""}`}>
      <motion.button
        type="button"
        onClick={onTap}
        animate={bounce}
        whileTap={{ scale: 0.94 }}
        aria-label={`${pose.alt}. 누르면 팁을 알려줘요`}
        className="shrink-0 cursor-pointer rounded-full [touch-action:manipulation]"
        style={{ width: size, height: size }}
      >
        <motion.div
          key={moment}
          initial={ENTER[pose.motion]}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          transition={pose.motion === "pop" ? springBouncy : spring}
        >
          <motion.div animate={size >= 120 ? IDLE[pose.motion] : undefined}>
            <Image src={pose.src} alt="" width={500} height={500} priority draggable={false} className="h-auto w-full select-none" />
          </motion.div>
        </motion.div>
      </motion.button>
      {text && (
        <motion.p
          key={text}
          role="status"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={spring}
          className={`rounded-2xl bg-boo-tint px-4 py-3 text-[15px] leading-snug font-medium text-ink ${
            bubbleSide === "float" ? "absolute top-full right-0 z-10 mt-2 w-60 origin-top-right shadow-lg shadow-ink/10" : ""
          }`}
        >
          {text}
        </motion.p>
      )}
    </div>
  );
}

/** 동그란 프로필 사진 자리에 넣는 부. 그림을 자르지 않고 전체가 보이게 넣어요. */
export function BooFace({ moment = "greeting" }: { moment?: BooMoment }) {
  return <Image src={BOO_POSES[moment].src} alt="" width={200} height={200} draggable={false} className="h-full w-full object-contain p-1 select-none" />;
}

const CONFETTI = ["#146E7A", "#8D7150", "#8FD3F4", "#002D56", "#146E7A", "#8FD3F4", "#8D7150", "#8FD3F4", "#146E7A", "#8D7150"];

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 flex justify-center">
      {CONFETTI.map((color, i) => {
        const angle = (i / CONFETTI.length) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute h-2.5 w-2.5 rounded-sm"
            style={{ background: color }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(angle) * 130, y: Math.sin(angle) * 110 + 30, opacity: 0, rotate: 220 }}
            transition={{ duration: 1.1, ease: "easeOut", delay: 0.15 }}
          />
        );
      })}
    </div>
  );
}
