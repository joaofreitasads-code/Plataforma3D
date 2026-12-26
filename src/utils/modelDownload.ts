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

// confirm=t pula a tela em inglês "Google Drive can't scan this file for viruses",
// que aparece em arquivos grandes e os membros confundem com pedido de autorização.
function driveDownload(id: string) {
  return `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
}

export function hasModelAccess(model: ModelItem) {
  return model.id !== 'produto-vip-vitalicio-cadeado' && model.driveUrl !== '#' && Boolean(model.driveUrl || model.downloadUrl);
}

export function isFolder(url: string) {
  return url.includes('/folders/');
}

// Never replace a multi-part folder with only its first file.
export function modelDownload(model: ModelItem) {
  if (hasModelAccess(model) && model.stlFiles?.length === 1 && model.stlFiles[0].url) {
    return fileDownload(model.stlFiles[0].url);
  }
  if (isFolder(model.driveUrl) && !model.stlFiles?.length && model.downloadUrl?.startsWith('https://drive.google.com/uc?')) {
    return fileDownload(model.downloadUrl);
  }
  return fileDownload(model.driveUrl || model.downloadUrl || '');
}

export function archiveFormat(model: ModelItem) {
  if (model.driveUrl === "#" || (model.stlFiles?.length ?? 0) > 1) return undefined;
  const name = model.stlFiles?.length === 1 ? model.stlFiles[0].name : model.driveUrl || '';
  return name.match(/\.(zip|rar|7z)$/i)?.[1].toUpperCase()
    || (/^(ZIP|RAR|7Z)$/i.test(model.badge || '') ? model.badge?.toUpperCase() : undefined);
}
