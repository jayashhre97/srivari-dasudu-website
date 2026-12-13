import React, { useState } from 'react';
import { detectMediaKind } from '../utils/mediaType';
import { resolveVideoSource } from '../utils/videoPlayer';

export default function MediaDisplay({
  item,
  alt = '',
  className = '',
  fit = '',
  style = {},
  controls = true,
  autoPlay = false,
  muted = false,
  showVideoOverlay = true
}) {
  const [isPlaying, setIsPlaying] = useState(Boolean(autoPlay));
  const media = detectMediaKind(item);
  if (media.kind === 'none') return null;

  const resolvedFit = fit || item?.mediaFit || 'cover';
  const imageFit = resolvedFit === 'contain' ? 'contain' : 'cover';
  const videoFit = resolvedFit === 'cover' ? 'cover' : 'contain';

  if (media.kind === 'video') {
    const showOverlay = showVideoOverlay && !isPlaying;

    if (showOverlay) {
      return (
        <div
          className="media-video-poster-wrap"
          role="button"
          tabIndex={0}
          aria-label={`Play video: ${alt || 'Video'}`}
          onClick={(e) => {
            e.stopPropagation();
            setIsPlaying(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              setIsPlaying(true);
            }
          }}
        >
          {media.videoKind === 'youtube' && media.thumbnailUrl ? (
            <img
              src={media.thumbnailUrl}
              alt={alt || 'Video thumbnail'}
              loading="lazy"
              className={className}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                ...style
              }}
            />
          ) : (
            <video
              src={`${media.src}${media.src.includes('#') ? '' : '#t=0.1'}`}
              muted
              playsInline
              preload="metadata"
              className={className}
              style={{
                width: '100%',
                height: resolvedFit === 'auto' ? 'auto' : '100%',
                objectFit: videoFit,
                background: '#0b1411',
                display: 'block',
                ...style
              }}
            />
          )}

          <div className="media-video-scrim" aria-hidden="true" />
          <span className="media-video-badge" aria-hidden="true">
            ▶ VIDEO
          </span>
          <span className="media-video-play-btn" aria-hidden="true">
            ▶
          </span>
        </div>
      );
    }

    if (media.videoKind === 'youtube') {
      const resolvedEmbed = resolveVideoSource(
        { mediaUrl: media.url, youtubeId: media.youtubeId },
        isPlaying || autoPlay
      );
      return (
        <iframe
          src={resolvedEmbed.embedUrl || media.embedUrl}
          title={alt || 'Video'}
          className={className}
          style={{
            width: '100%',
            height: '100%',
            border: 0,
            display: 'block',
            ...style
          }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      );
    }

    return (
      <video
        src={media.src}
        controls={controls}
        autoPlay={isPlaying || autoPlay}
        muted={muted}
        playsInline
        preload="metadata"
        className={className}
        style={{
          width: '100%',
          height: resolvedFit === 'auto' ? 'auto' : '100%',
          objectFit: videoFit,
          background: '#000',
          display: 'block',
          ...style
        }}
      />
    );
  }

  return (
    <img
      src={media.url}
      alt={alt}
      loading="lazy"
      className={className}
      style={{
        width: '100%',
        height: resolvedFit === 'auto' ? 'auto' : '100%',
        objectFit: imageFit,
        display: 'block',
        ...style
      }}
    />
  );
}
