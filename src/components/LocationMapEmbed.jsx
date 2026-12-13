import React from 'react';

export const GOOGLE_MAPS_EMBED_URL =
  'https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d237.23469964002268!2d83.39301393053837!3d17.943568552459602!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTfCsDU2JzM3LjAiTiA4M8KwMjMnMzUuMiJF!5e0!3m2!1sen!2sin!4v1797160481837!5m2!1sen!2sin';

export const GOOGLE_MAPS_DIRECTIONS_URL =
  'https://www.google.com/maps?q=17.943568552459602,83.39301393053837';

export default function LocationMapEmbed({
  title = 'Srivari Dasudu Adyatmika Kuteer Map',
  height = '100%'
}) {
  return (
    <iframe
      title={title}
      src={GOOGLE_MAPS_EMBED_URL}
      width="100%"
      height={height}
      style={{ border: 0, display: 'block' }}
      allowFullScreen=""
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

