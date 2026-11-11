"use client";

import { useState } from "react";
import { btnGhost, btnPrimary, Icon, Sheet, StatusBadge } from "@/components/ui";
import { courseType } from "@/lib/data";
import type { CatalogCourse, TakenCourse } from "@/lib/rules";
import { findCourses, type Found } from "@/lib/scan";

type State = { step: "ask" } | { step: "reading"; ratio: number } | { step: "review"; found: Found[] } | { step: "error" };

/**
 * 시간표·학점계산기·성적 화면 캡처에서 과목을 읽어 한꺼번에 담아요.
 * 사진은 이 기기 안에서만 읽고, 학생이 고른 과목만 담아요.
 * catalog: 이 학생이 담을 수 있는 과목 (이미 담은 과목과, 고르지 않은 이중전공 과목은 빠져 있어요)
 */
export function ScanCourses({ catalog, semester, onAdd }: { catalog: CatalogCourse[]; semester: number; onAdd: (courses: TakenCourse[]) => void }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>({ step: "ask" });
  const [checked, setChecked] = useState<string[]>([]);
  const [sem, setSem] = useState(semester);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setState({ step: "reading", ratio: 0 });
    try {
      const { readImage } = await import("@/lib/ocr");
      const text = await readImage(file, (ratio) => setState({ step: "reading", ratio }));
      const found = findCourses(text, catalog);
      setChecked(found.filter((f) => f.sure).map((f) => f.course.id)); // 이름이 그대로 읽힌 과목만 미리 골라 둬요
      setState({ step: "review", found });
    } catch {
      setState({ step: "error" });
    }
  };

  const start = () => {
    setState({ step: "ask" });
    setSem(semester);
    setOpen(true);
  };
  const add = (found: Found[]) => {
    onAdd(found.filter((f) => checked.includes(f.course.id)).map((f) => ({ id: f.course.id, grade: f.grade ?? "B+", semester: sem })));
    setOpen(false);
  };

  const pick = (
    <label className={`${state.step === "review" ? btnGhost : btnPrimary} mt-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary`}>
      <input type="file" accept="image/*" className="sr-only" onChange={(e) => (read(e.target.files?.[0]), (e.target.value = ""))} />
      {state.step === "ask" ? "사진 고르기" : "다른 사진 고르기"}
    </label>
  );

  return (
    <>
      <button type="button" className={`${btnGhost} !min-h-12 !text-base`} onClick={start}>
        <Icon name="plus" />
        사진으로 한꺼번에 담기
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="사진으로 과목 담기">
        {state.step === "ask" && (
          <>
            <p className="leading-relaxed">에브리타임 시간표나 학점계산기, 성적 조회 화면을 캡처해서 올려 주세요. 사진에서 과목 이름을 읽어 드려요.</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">사진은 이 기기 안에서만 읽어요. 어디로도 보내거나 저장하지 않아요. 처음 한 번은 읽는 도구를 내려받느라 조금 걸려요.</p>
            {pick}
          </>
        )}

        {state.step === "reading" && (
          <div role="status" className="py-6 text-center">
            <p className="text-lg font-bold">사진을 읽는 중이에요… {Math.round(state.ratio * 100)}%</p>
            <div aria-hidden className="mx-auto mt-4 h-2 w-full max-w-xs overflow-hidden rounded-full bg-ink/10">
              <div className="h-full origin-left rounded-full bg-primary transition-transform duration-200" style={{ transform: `scaleX(${state.ratio})` }} />
            </div>
          </div>
        )}

        {state.step === "error" && (
          <>
            <p role="alert" className="rounded-3xl bg-fail-tint p-4 font-semibold text-fail">사진을 읽지 못했어요. 인터넷 연결을 확인하고 다시 해 보거나, 과목 이름으로 찾아 담아 주세요.</p>
            {pick}
          </>
        )}

        {state.step === "review" && state.found.length === 0 && (
          <>
            <p className="leading-relaxed">이 사진에서는 새로 담을 과목을 찾지 못했어요. 글자가 또렷한 캡처로 다시 해 보거나, 과목 이름으로 찾아 담아 주세요.</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">지금은 ELLT학과와 경영학부 이중전공 과목만 알아봐요.</p>
            {pick}
          </>
        )}

        {state.step === "review" && state.found.length > 0 && (
          <>
            <p className="leading-relaxed">맞는 과목만 골라 주세요. 읽은 이름이 조금 다른 과목은 골라 두지 않았어요.</p>
            <ul className="mt-3 flex flex-col gap-2">
              {state.found.map(({ course, grade, sure }) => (
                <li key={course.id}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-white px-4 py-2">
                    <input
                      type="checkbox"
                      className="h-5 w-5 shrink-0 accent-primary"
                      checked={checked.includes(course.id)}
                      onChange={(e) => setChecked((ids) => (e.target.checked ? [...ids, course.id] : ids.filter((id) => id !== course.id)))}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{course.name}</span>
                      <span className="text-sm text-ink-soft">
                        {course.credits}학점 · {courseType(course)}
                        {grade && ` · 성적 ${grade}`}
                      </span>
                    </span>
                    {!sure && <StatusBadge status="check" />}
                  </label>
                </li>
              ))}
            </ul>

            <label className="mt-4 flex items-center justify-between gap-3">
              <span className="font-semibold">몇 학기에 들은 과목인가요?</span>
              <select value={sem} onChange={(e) => setSem(Number(e.target.value))} className="h-12 rounded-2xl bg-white px-3 font-semibold">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    {s}학기
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">성적을 읽지 못한 과목은 B+로 담겨요. 담은 뒤에 실제 성적으로 꼭 고쳐 주세요. 목록에 없는 과목은 아직 담을 수 없어요.</p>

            <button type="button" className={`${btnPrimary} mt-4`} disabled={checked.length === 0} onClick={() => add(state.found)}>
              {checked.length}과목 담기
            </button>
            {pick}
          </>
        )}
      </Sheet>
    </>
  );
}
