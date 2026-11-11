// 판정 결과를 쉬운 말로 풀어 주는 문장. 화면과 정답표가 같은 문장을 씁니다.
import { CAMPUS_BASE, CAMPUS_MERIT, NATIONAL_MIN_CREDITS, NATIONAL_MIN_SCORE, NATIONAL_WARN_SCORE, type ForfeitPreview, type Status } from "./rules";

export const STATUS_LABEL: Record<Status, string> = { ok: "충족", warn: "주의", fail: "미충족", check: "확인 필요", info: "참고" };

/** 국가장학금(Ⅰ유형) 판정을 설명하는 문장 */
export function nationalText(p: ForfeitPreview, score: number | undefined): string {
  const { reason, creditsAfter } = p.national;
  const kept = score === undefined ? "" : ` 성적(${score}점)은 그대로 포함돼요.`;
  switch (reason) {
    case "met":
      return `최소 ${NATIONAL_MIN_CREDITS}학점 기준을 계속 채워요.${kept}`;
    case "credits":
      return p.national.before === "fail"
        ? `포기하기 전에도 최소 ${NATIONAL_MIN_CREDITS}학점 기준에 못 미쳐요. 포기하면 ${NATIONAL_MIN_CREDITS - creditsAfter}학점이 모자라요.`
        : `최소 ${NATIONAL_MIN_CREDITS}학점 기준에 ${NATIONAL_MIN_CREDITS - creditsAfter}학점 모자라요. 포기한 과목의 학점은 빠져요.${kept}`;
    case "score":
      return `학교 산출 성적이 ${NATIONAL_WARN_SCORE}점 미만이라 성적 기준에 못 미쳐요.`;
    case "scoreBand":
      return `성적이 ${NATIONAL_WARN_SCORE}점 이상 ${NATIONAL_MIN_SCORE}점 미만이에요. 학자금 지원구간과 C학점 경고제 사용 횟수에 따라 달라서 판정하지 않았어요.`;
    case "noScore":
      return "학교가 산출한 100점 만점 성적이 있어야 판정할 수 있어요. 4.5 평점을 임의로 환산하지 않아요.";
    case "pastSemester":
      return "직전 학기 과목이 아니에요. 포기 전 성적으로 이미 장학 심사를 받았다면 달라지지 않지만, 내 경우가 맞는지는 장학팀에 확인해 주세요.";
    case "finalSemester":
      return "다음 학기가 졸업학기(정규 8학기) 이후예요. 최소 이수학점 예외 같은 별도 기준이 적용돼서 판정하지 않았어요.";
    case "fGrade":
      return "F학점 과목은 별도 규정이 적용돼서 판정하지 않았어요.";
  }
}

export const CAMPUS_LINES = [
  { key: "base", label: `면학·학생활동 등 최소 기준 (${CAMPUS_BASE.credits}학점 · 평점 ${CAMPUS_BASE.gpa.toFixed(1)})` },
  { key: "merit", label: `성적우수 최소 기준 (${CAMPUS_MERIT.credits}학점 · 평점 ${CAMPUS_MERIT.gpa.toFixed(1)})` },
] as const;
