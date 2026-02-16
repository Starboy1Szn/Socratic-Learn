import { fetchTranscript } from "youtube-transcript-plus";

export interface TranscriptSegment {
  text: string;
  offset: number;
  duration: number;
}

export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export async function getTranscript(
  videoId: string
): Promise<{ segments: TranscriptSegment[]; fullText: string }> {
  const segments = await fetchTranscript(videoId);

  const mapped: TranscriptSegment[] = segments.map((s: { text: string; offset: number; duration: number }) => ({
    text: s.text,
    offset: s.offset,
    duration: s.duration,
  }));

  const fullText = mapped.map((s) => s.text).join(" ");

  return { segments: mapped, fullText };
}
