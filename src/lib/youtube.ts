import { Innertube } from 'youtubei.js';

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

let innertubeSession: Innertube | null = null;
async function getInnertube() {
  if (!innertubeSession) {
    innertubeSession = await Innertube.create();
  }
  return innertubeSession;
}

export async function getTranscript(
  videoId: string
): Promise<{ segments: TranscriptSegment[]; fullText: string }> {
  const yt = await getInnertube();
  const info = await yt.getInfo(videoId);

  if (!info.captions?.caption_tracks?.length) {
    throw new Error(`No transcripts are available for the video with ID "${videoId}".`);
  }

  const track = info.captions.caption_tracks.find(t => t.language_code === 'en') || info.captions.caption_tracks[0];
  
  const response = await fetch(track.base_url);
  if (!response.ok) {
    throw new Error(`Failed to fetch transcript data`);
  }
  
  const text = await response.text();
  
  // YouTube returns 200 OK with 0 bytes when the IP is heavily rate-limited or flagged
  if (text.trim().length === 0) {
    throw new Error(`YouTube returned an empty transcript. This indicates the server's IP has been flagged or rate-limited by YouTube's anti-bot system. Please wait or use a rotating proxy.`);
  }

  const RE_XML_TRANSCRIPT = /<text start="([^"]*)" dur="([^"]*)"[^>]*>([^<]*)<\/text>/g;
  
  const segments: TranscriptSegment[] = [];
  const results = [...text.matchAll(RE_XML_TRANSCRIPT)];
  
  for (const m of results) {
     const decodedText = m[3]
         .replace(/&amp;/g, '&')
         .replace(/&lt;/g, '<')
         .replace(/&gt;/g, '>')
         .replace(/&quot;/g, '"')
         .replace(/&#39;/g, "'")
         .replace(/\\\//g, '/');
     
     segments.push({
         text: decodedText,
         offset: parseFloat(m[1]),
         duration: parseFloat(m[2]),
     });
  }

  if (segments.length === 0) {
     throw new Error(`Failed to parse transcript for video "${videoId}".`);
  }

  const fullText = segments.map((s) => s.text).join(" ");
  return { segments, fullText };
}
