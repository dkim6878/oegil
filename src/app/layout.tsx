import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import { Motion } from "@/components/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "외길 — 선택하기 전에 미리 보는 학사 결정",
  description: "졸업요건과 장학금이 내 선택에 따라 어떻게 달라지는지 미리 보여줘요.",
  openGraph: {
    title: "외길 — 선택하기 전에 미리 보는 학사 결정",
    description: "학점포기 전에 졸업요건과 장학금이 어떻게 달라지는지 학교 공지 근거와 함께 보여줘요.",
    locale: "ko_KR",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#146E7A" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full">
        <a href="#main" className="sr-only rounded-xl bg-ink px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50">
          본문으로 건너뛰기
        </a>
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white shadow-sm md:max-w-none md:flex-row md:shadow-none">
          <Motion>{children}</Motion>
        </div>
      </body>
    </html>
  );
}
