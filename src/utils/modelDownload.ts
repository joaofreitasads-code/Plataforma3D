import type { ModelItem } from '../data/catalogMeta';

export function fileDownload(url: string) {
  const id = url.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)(?:\/|$)/)?.[1];
  if (id) return driveDownload(id);
  if (url.startsWith('https://drive.google.com/uc?')) {
    const queryId = new URL(url).searchParams.get('id');
    if (queryId && /^[\w-]+$/.test(queryId)) return driveDownload(queryId);
  }
  return url;
}

function driveDownload(id: string) {
  return `https://drive.usercontent.google.com/download?id=${id}&export=download`;
}

// Keep folders intact: a single file may be just one part of a model.
export function modelDownload(model: ModelItem) {
  if (model.driveUrl !== "#" && archiveFormat(model) && model.stlFiles?.length === 1) {
    return fileDownload(model.stlFiles[0].url);
  }
  return fileDownload(model.driveUrl || model.downloadUrl || '');
}

export function archiveFormat(model: ModelItem) {
  if (model.driveUrl === "#" || (model.stlFiles?.length ?? 0) > 1) return undefined;
  const name = model.stlFiles?.length === 1 ? model.stlFiles[0].name : '';
  return name.match(/\.(zip|rar|7z)$/i)?.[1].toUpperCase()
    || (/^(ZIP|RAR|7Z)$/i.test(model.badge || '') ? model.badge?.toUpperCase() : undefined);
}
