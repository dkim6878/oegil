/**
 * 사진 속 글자를 이 기기 안에서 읽어요. 사진은 어디로도 보내지 않아요.
 * 읽는 엔진은 버튼을 눌렀을 때만 내려받아요 (엔진과 한국어·영어 글자 자료, 처음 한 번 약 10MB).
 */
// shortcut: 엔진 파일을 공개 CDN(jsdelivr)에서 받아요. 학교망에서 막히거나 네이버클라우드로 옮길 때는 public/에 넣고 경로를 지정하세요.
export async function readImage(file: File, onProgress: (ratio: number) => void): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const bitmap = await createImageBitmap(file);
  // 시간표 칸 속의 작은 흰 글씨는 2배로 키워야 잘 읽혀요 (너무 큰 사진은 4000px까지만)
  const scale = Math.min(2, 4000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const worker = await createWorker(["kor", "eng"], 1, {
    logger: (m) => {
      if (m.status === "recognizing text") onProgress(m.progress);
    },
  });
  try {
    return (await worker.recognize(canvas)).data.text;
  } finally {
    await worker.terminate();
  }
}
