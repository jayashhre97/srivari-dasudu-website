// Shared video source resolver for YouTube and Cloudflare R2 / direct MP4 videos
export function extractYouTubeId(input = '') {
  const val = String(input || '').trim();
  if (!val) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(val)) return val;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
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

  const ytId = extractYouTubeId(youtubeId || youtubeUrl || candidate);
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
