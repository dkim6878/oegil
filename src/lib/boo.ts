// BooPose 매핑: 상황 → 공식 포즈 + 움직임. 포즈를 바꾸려면 이 표만 고치면 됩니다.
// 공식 이미지만 사용하고, 그림 자체는 수정하지 않습니다(위치·크기 움직임만).
export type BooMotion = "float" | "tilt" | "bob" | "wobble" | "pop" | "fade" | "peek" | "drop";

export const BOO_POSES = {
  greeting: { src: "/boo/01.png", motion: "float", alt: "노란 후드티를 입고 서 있는 부" },
  explaining: { src: "/boo/09.png", motion: "tilt", alt: "한쪽 날개로 설명하는 부" },
  thinking: { src: "/boo/03.png", motion: "bob", alt: "책상에서 턱을 괴고 생각하는 부" },
  loading: { src: "/boo/05.png", motion: "wobble", alt: "상자를 나르는 부" },
  good: { src: "/boo/06.png", motion: "pop", alt: "고깔모자를 쓰고 케이크를 든 부" },
  problem: { src: "/boo/04.png", motion: "fade", alt: "벤치에서 학생을 위로하는 부" },
  empty: { src: "/boo/10.png", motion: "peek", alt: "기둥 뒤에서 빼꼼 내다보는 부" },
  announcement: { src: "/boo/18.png", motion: "drop", alt: "빈 현수막을 들고 있는 부" },
} as const satisfies Record<string, { src: string; motion: BooMotion; alt: string }>;

export type BooMoment = keyof typeof BOO_POSES;

export const BOO_TIPS = [
  "모르는 말은 눌러 보세요. 쉽게 풀어 드려요.",
  "제가 확실히 모르는 건 '확인 필요'라고 말할게요.",
  "입력한 내용은 이 기기에만 저장돼요.",
  "결과마다 학교 공지 원문을 같이 보여 드려요.",
];
