import { ExternalLink, Video } from 'lucide-react';

import { isDirectVideoUrl } from '@/features/assignments/material-video';
import { getSafeVideoEmbed } from '@/lib/video-embed';

type Props = {
  fileId: string | null;
  fileName: string | null;
  materialVideoUrl: string | null;
  locale: string;
};

export function AssignmentMaterial({ fileId, fileName, materialVideoUrl, locale }: Props) {
  const en = locale.startsWith('en');
  const title = en ? 'Assignment material' : 'Tài liệu giao bài';
  const externalUrl = materialVideoUrl?.trim() ?? '';
  const embedUrl = externalUrl ? getSafeVideoEmbed(externalUrl) : null;
  const source = fileId ? `/api/files/${fileId}` : externalUrl;
  const directVideo = fileId || (externalUrl && isDirectVideoUrl(externalUrl));

  if (!source) return null;

  return (
    <section className="overflow-hidden rounded-[30px] border border-gela-green/20 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-gela-green/10 bg-[#e8f5e1]/60 px-6 py-4 text-sm font-extrabold text-slate-800">
        <Video className="h-5 w-5 text-gela-green-dark" />
        {title}
      </div>
      <div className="p-4 sm:p-5">
        {directVideo ? (
          <video controls preload="metadata" className="aspect-video w-full rounded-2xl bg-slate-950" src={source}>
            {fileName || title}
          </video>
        ) : embedUrl ? (
          <>
            <iframe
              className="aspect-video w-full rounded-2xl bg-slate-950"
              src={embedUrl}
              title={title}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
            <a href={externalUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-[#397a21] transition hover:border-gela-green">
              <span>{en ? 'Open on the video provider' : 'Mở trực tiếp trên nền tảng video'}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </>
        ) : (
          <a href={externalUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-bold text-[#397a21] transition hover:border-gela-green">
            <span>{en ? 'Open the assigned video' : 'Mở video được giao'}</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>
    </section>
  );
}
