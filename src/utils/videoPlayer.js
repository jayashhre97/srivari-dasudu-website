// Shared video source resolver for YouTube and Cloudflare R2 / direct MP4 videos
export function extractYouTubeId(input = '') {
  const val = String(input || '').trim();
  if (!val) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(val)) return val;

  // Try structured URL parsing first (handles ?si=...&v=..., /live/, /shorts/, /embed/, /v/, youtu.be/)
  try {
    const withProto = /^https?:\/\//i.test(val) ? val : `https://${val}`;
    const url = new URL(withProto);
    const host = url.hostname.toLowerCase();
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const parts = url.pathname.split('/').filter(Boolean);
      for (let i = 0; i < parts.length - 1; i += 1) {
        if (['embed', 'shorts', 'live', 'v'].includes(parts[i]) && /^[a-zA-Z0-9_-]{11}$/.test(parts[i + 1])) {
          return parts[i + 1];
        }
      }
    } else if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const id = url.pathname.split('/').filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return id;
    }
  } catch {
    // Fall back to regex matching below
  }

  const patterns = [
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/|youtube-nocookie\.com\/embed\/)([a-zA-Z0-9_-]{11})/
  ];
  for (const re of patterns) {
    const match = val.match(re);
    if (match && match[1]) return match[1];
  }
  return '';
}

export function resolveVideoSource({
  youtubeId = '',
  youtubeUrl = '',
  videoUrl = '',
  mediaUrl = ''
} = {}, autoplay = false) {
  const candidate = String(videoUrl || mediaUrl || youtubeUrl || youtubeId || '').trim();

  const ytId =
    extractYouTubeId(youtubeId) ||
    extractYouTubeId(youtubeUrl) ||
    extractYouTubeId(videoUrl) ||
    extractYouTubeId(mediaUrl) ||
    extractYouTubeId(candidate);
  if (ytId) {
    return {
      kind: 'youtube',
      uid: ytId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1${autoplay ? '&autoplay=1' : ''}`,
      externalUrl: youtubeUrl || `https://youtu.be/${ytId}`,
      thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
      src: candidate
    };
  }

  if (candidate) {
    return {
      kind: 'video',
      uid: '',
      embedUrl: '',
      externalUrl: candidate,
      thumbnailUrl: '',
      src: candidate
    };
  }

  return {
    kind: 'none',
    uid: '',
    embedUrl: '',
    externalUrl: '',
    thumbnailUrl: '',
    src: ''
  };
}
