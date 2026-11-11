// 움직임 토큰. 기본은 튀지 않는 스프링, 튀는 스프링은 축하·던지는 동작에만 씁니다.
export const spring = { type: "spring", bounce: 0, duration: 0.4 } as const;
export const springBouncy = { type: "spring", bounce: 0.3, duration: 0.5 } as const;
export const springSheet = { type: "spring", bounce: 0.15, duration: 0.4 } as const;

/** 손을 뗀 속도(px/s)로 얼마나 더 갈지 미리 계산해요. 던진 방향으로 자연스럽게 이어지게 하려고요. */
export function project(velocity: number, decelerationRate = 0.997) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}
