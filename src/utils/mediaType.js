// Shared media type detector for cards & galleries (Image, Video, YouTube, or Text-Only)
import { extractYouTubeId, resolveVideoSource } from './videoPlayer';

const VIDEO_EXT_RE = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i;

export function detectMediaKind(item = {}) {
  if (!item || item.mediaType === 'none') {
    return { kind: 'none', url: '', youtubeId: '', thumbnailUrl: '' };
  }

  const rawUrl = String(item.mediaUrl || item.videoUrl || item.image || '').trim();
  if (!rawUrl) {
    return { kind: 'none', url: '', youtubeId: '', thumbnailUrl: '' };
  }

  const ytId = extractYouTubeId(rawUrl);
  const looksLikeVideo =
    item.mediaType === 'video' ||
    Boolean(ytId) ||
    rawUrl.startsWith('data:video/') ||
    VIDEO_EXT_RE.test(rawUrl);

  if (looksLikeVideo) {
    const resolved = resolveVideoSource({ mediaUrl: rawUrl, youtubeId: ytId });
    return {
      kind: 'video',
      videoKind: resolved.kind,
      url: rawUrl,
      embedUrl: resolved.embedUrl,
      src: resolved.src,
      youtubeId: ytId,
      thumbnailUrl: resolved.thumbnailUrl || (item.image && !VIDEO_EXT_RE.test(item.image) ? item.image : '')
    };
  }

  return {
    kind: 'image',
    url: rawUrl,
    youtubeId: '',
    thumbnailUrl: rawUrl
  };
}

