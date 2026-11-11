import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import { Motion } from "@/components/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "외길 — 선택하기 전에 미리 보는 학사 결정",
  description: "졸업요건과 장학금이 내 선택에 따라 어떻게 달라지는지 미리 보여줘요.",
};

export const viewport: Viewport = { themeColor: "#146E7A" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full">
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white shadow-sm lg:max-w-none lg:flex-row lg:shadow-none">
          <Motion>{children}</Motion>
        </div>
      </body>
    </html>
  );
}
