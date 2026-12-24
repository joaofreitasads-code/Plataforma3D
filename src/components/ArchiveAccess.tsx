import React, { useEffect, useRef, useState } from 'react';
import { proxy, wrap } from 'comlink';
import type { ModelItem } from '../data/catalogMeta';
import { isFolder, modelDownload } from '../utils/modelDownload';

type Entry = { path: string; size: number; type: string };
type Reader = {
  open(file: File, ready: () => void): void;
  listFiles(): Entry[];
  extractSingleFile(path: string): Entry & { fileData: Uint8Array };
};
const limit = 160 * 1024 * 1024;
const fallback = 'No computador, use o 7-Zip ou o Keka para extrair o pacote.';
const extensions = /\.(stl|3mf|obj)$/i;

export function ArchiveAccess({ model, format, record }: {
  model: ModelItem; format?: string; record?: (model: ModelItem) => void;
}) {
  const url = modelDownload(model);
  const folder = isFolder(url);
  const [status, setStatus] = useState('');
  const [links, setLinks] = useState<{ path: string; url: string }[]>([]);
  const cleanup = useRef(() => {});
  useEffect(() => () => cleanup.current(), []);

  async function select(file: File) {
    cleanup.current();
    setLinks([]);
    if (file.size > limit) return setStatus('Pacote acima de 160 MB. ' + fallback);
    if (!/\.(zip|rar|7z)$/i.test(file.name)) return setStatus('Selecione um arquivo ZIP, RAR ou 7Z.');
    setStatus('Abrindo o pacote…');
    const urls: string[] = [];
    let active = true;
    let worker: Worker | undefined;
    let timer: number | undefined;
    cleanup.current = () => {
      active = false;
      clearTimeout(timer);
      worker?.terminate();
      urls.forEach(url => URL.revokeObjectURL(url));
    };
    const fail = () => {
      if (!active) return;
      cleanup.current();
      setStatus('Não foi possível extrair. Confira se o download terminou. ' + fallback);
    };
    try {
      worker = new Worker('/extractor/worker-bundle.js', { type: 'module' });
      worker.onerror = fail;
      timer = window.setTimeout(fail, 120000);
      const Client = wrap<new (ready: () => void) => Reader>(worker);
      let ready!: () => void;
      const initialized = new Promise<void>(resolve => { ready = resolve; });
      const reader = await new Client(proxy(ready));
      await initialized;
      await new Promise<void>((resolve, reject) => reader.open(file, proxy(() => resolve())).catch(reject));
      const entries = (await reader.listFiles()).filter(e =>
        e.type === 'FILE' && extensions.test(e.path) && !/(^|\/)__MACOSX\/|(^|\/)\._/.test(e.path));
      if (!active) return;
      if (!entries.length) return setStatus('Nenhum STL, 3MF ou OBJ encontrado. ' + fallback);
      if (entries.length > 80 || entries.some(e => e.size <= 0 || e.size > limit) ||
          entries.reduce((n, e) => n + e.size, 0) > limit) {
        return setStatus('Este pacote precisa de mais memória. ' + fallback);
      }
      for (const entry of entries) {
        if (!active) return;
        clearTimeout(timer);
        timer = window.setTimeout(fail, 120000);
        setStatus(`Extraindo peça ${urls.length + 1} de ${entries.length}…`);
        const result = await reader.extractSingleFile(entry.path);
        if (!active) return;
        if (result.path !== entry.path || result.fileData.byteLength !== entry.size) throw Error();
        const blob = new Blob([new Uint8Array(result.fileData)], { type: 'application/octet-stream' });
        urls.push(URL.createObjectURL(blob));
      }
      setLinks(entries.map(({ path }, i) => ({ path, url: urls[i] })));
      setStatus('Salve cada peça abaixo antes de fechar esta janela.');
    } catch { fail(); }
    finally { clearTimeout(timer); worker?.terminate(); }
  }

  return (
    <section className="space-y-3 rounded-xl border border-neon/30 bg-panel p-3 text-sm text-neutral-200">
      <h3 className="font-bold text-white">Como obter as peças do modelo</h3>
      <details onToggle={({ currentTarget }) => {
        if (currentTarget.open) currentTarget.scrollIntoView({ block: 'center' });
        else currentTarget.querySelector('video')?.pause();
      }}>
        <summary className="cursor-pointer font-semibold text-neon">▶ Passo a passo em vídeo · 3min22s</summary>
        <video controls playsInline preload="none" poster="/guia-stl-capa.jpg" className="mx-auto mt-2 aspect-[9/16] max-h-[60vh] max-w-full rounded-lg bg-black" src="/guia-stl.mp4?v=2" aria-label="Como baixar e extrair os arquivos STL" />
      </details>
      <a className="block rounded-lg bg-neon p-3 text-center font-bold text-black" href={url}
        target="_blank" rel="noopener noreferrer" onClick={() => record?.(model)}>
        1. {folder ? 'Abrir pasta no Drive' : format ? 'Baixar pacote ' + format : 'Baixar arquivo'} {model.fileSize && `· ${model.fileSize}`}
      </a>
      {isFolder(model.driveUrl) && !folder && (
        <a className="block text-center text-neon underline" href={model.driveUrl} target="_blank" rel="noopener noreferrer">Ver pasta completa no Drive</a>
      )}
      {folder && <p>Na pasta, baixe os arquivos desejados. Se houver várias peças, salve cada uma.</p>}
      {!format && <p><b>Recebeu um STL, OBJ ou 3MF?</b> Abra direto no fatiador. Use a etapa 2 apenas para ZIP, RAR ou 7Z.</p>}
      <p>Se o Google pedir confirmação, confira o nome e toque em Baixar. No iPhone, salve em Arquivos → Downloads e volte aqui.</p>
      <label className="relative block cursor-pointer rounded-lg border border-neon p-3 text-center font-bold text-neon focus-within:ring-2">
        2. Selecionar pacote e extrair
        <input type="file" className="absolute inset-0 size-full cursor-pointer opacity-0" onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void select(file);
        }} />
      </label>
      <p className="text-xs text-neutral-400">Escolha o pacote que acabou de baixar. A extração é local, sem enviar o arquivo. Limite de 160 MB para o pacote e para as peças juntas.</p>
      <p role="status">{status}</p>
      {links.map(({ path, url }) => (
        <a key={url} href={url} download={path.split(/[\\/]/).pop()}
          className="block break-all rounded-lg bg-forest p-3 font-semibold text-neon">Salvar {path}</a>
      ))}
      <details>
        <summary className="cursor-pointer text-neon">Outra opção de extração online</summary>
        <p className="mt-2">Escolha o formato para abrir o ezyZip em outra aba. Selecione o pacote no site e salve as peças. A Central 3D não envia seu arquivo nem o link do Drive.</p>
        <div className="mt-2 flex gap-2">
          {['ZIP', 'RAR', '7Z'].map(ext => (
            <a key={ext} href={`https://www.ezyzip.com/descompactar-ficheiros-${ext.toLowerCase()}-online.html`}
              target="_blank" rel="noopener noreferrer" className="flex-1 rounded-lg bg-forest py-3 text-center font-bold text-neon">{ext}</a>
          ))}
        </div>
      </details>
      <p><b>3. Abra o modelo no fatiador.</b> No computador, importe as peças no Bambu Studio, Cura ou PrusaSlicer. Selecione sua impressora e o material antes de fatiar.</p>
      <details>
        <summary className="cursor-pointer text-neon">Apareceu “tipo de arquivo incompatível”?</summary>
        <p className="mt-2">O Drive pode não mostrar a prévia. Abra esta página no Safari ou Chrome e use o botão 1. No app Drive, toque em ⋯ → Abrir em ou Enviar uma cópia → Salvar em Arquivos.</p>
        <p className="mt-2">Para pacotes grandes, use <a className="underline" href="https://www.7-zip.org/" target="_blank" rel="noopener noreferrer">7-Zip (Windows)</a> ou <a className="underline" href="https://www.keka.io/" target="_blank" rel="noopener noreferrer">Keka (Mac)</a>. Extraia para uma pasta e procure os arquivos .stl.</p>
        {!isFolder(model.driveUrl) && model.driveUrl.startsWith("https://drive.google.com/") && <a className="mt-2 block underline" href={model.driveUrl} target="_blank" rel="noopener noreferrer">Abrir original no Drive</a>}
      </details>
    </section>
  );
}
