// 움직임 토큰. 기본은 튀지 않는 스프링, 튀는 스프링은 축하·던지는 동작에만 씁니다.
export const spring = { type: "spring", bounce: 0, duration: 0.4 } as const;
export const springBouncy = { type: "spring", bounce: 0.3, duration: 0.5 } as const;
