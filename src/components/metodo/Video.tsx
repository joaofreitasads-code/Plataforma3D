import React from 'react';

/** Converte link do YouTube, Vimeo, Google Drive ou .mp4 em player. */
export const VideoEmbed: React.FC<{ url: string; title: string }> = ({ url, title }) => {
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  const gd = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  const src = yt
    ? `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1`
    : vm
      ? `https://player.vimeo.com/video/${vm[1]}`
      : gd
        ? `https://drive.google.com/file/d/${gd[1]}/preview`
        : '';
  return (
    <div className="aspect-video w-full rounded-3xl overflow-hidden bg-black shadow-[0_30px_60px_-30px_rgba(15,23,42,0.6)]">
      {src ? (
        <iframe src={src} title={title} className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <video src={url} controls playsInline className="w-full h-full" />
      )}
    </div>
  );
};
