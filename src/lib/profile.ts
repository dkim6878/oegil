"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Profile } from "./rules";

// 프로필은 이 기기(브라우저)에만 저장합니다. 서버로 보내지 않습니다.
const KEY = "oegil.profile.v2"; // v2: 과목 목록을 실제 교육과정으로 교체 (이전 저장분은 무시)
const EVENT = "oegil-profile";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function saveProfile(profile: Profile | null) {
  if (profile) localStorage.setItem(KEY, JSON.stringify(profile));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

/** undefined = 아직 읽는 중, null = 저장된 프로필 없음 */
export function useProfile(): Profile | null | undefined {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => undefined);
  return useMemo(() => {
    if (raw === undefined) return undefined;
    try {
      return raw ? (JSON.parse(raw) as Profile) : null;
    } catch {
      return null;
    }
  }, [raw]);
}
