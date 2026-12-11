import { PIECES, renderPiece, type DrawCtx, type Piece } from './designs';

/**
 * "Foto" da embalagem montada: caixa kraft com etiquetas e os cartões
 * espalhados na mesa. Serve de prévia e de imagem para divulgar.
 */
const W = 1600;
const H = 1000;

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function place(c: CanvasRenderingContext2D, img: HTMLCanvasElement, p: Piece, x: number, y: number, width: number, rot: number, after?: (w: number, h: number) => void) {
  const w = width;
  const h = (img.height / img.width) * width;
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.rotate((rot * Math.PI) / 180);
  c.translate(-w / 2, -h / 2);
  c.shadowColor = 'rgba(40,25,10,0.32)';
  c.shadowBlur = 26;
  c.shadowOffsetY = 12;
  if (p.round) {
    c.beginPath();
    c.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
    c.fillStyle = '#fff';
    c.fill();
    c.shadowColor = 'transparent';
    c.save();
    c.clip();
    c.drawImage(img, 0, 0, w, h);
    c.restore();
  } else {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    c.shadowColor = 'transparent';
    c.drawImage(img, 0, 0, w, h);
    // brilho leve do papel
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(255,255,255,0.10)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.05)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  after?.(w, h);
  c.restore();
}

export function renderMockup(d: DrawCtx, k = 8): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d')!;
  const img: Record<string, HTMLCanvasElement> = {};
  const by: Record<string, Piece> = {};
  for (const p of PIECES) {
    img[p.id] = renderPiece(p, d, k);
    by[p.id] = p;
  }

  // mesa
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#efe9df');
  bg.addColorStop(1, '#ddd3c4');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  const r = rand(7);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '90,70,50'},${0.03 + r() * 0.04})`;
    c.fillRect(r() * W, r() * H, 1.4, 1.4);
  }
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(60,40,20,0.18)');
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);

  // caixa kraft
  c.save();
  c.translate(1190, 430);
  c.rotate((3 * Math.PI) / 180);
  c.shadowColor = 'rgba(40,25,10,0.38)';
  c.shadowBlur = 40;
  c.shadowOffsetY = 22;
  c.fillStyle = '#c49a6c';
  rrect(c, -330, -300, 660, 600, 14);
  c.fill();
  c.shadowColor = 'transparent';
  const kg = c.createLinearGradient(-330, -300, 330, 300);
  kg.addColorStop(0, 'rgba(255,240,215,0.22)');
  kg.addColorStop(1, 'rgba(80,50,20,0.18)');
  c.fillStyle = kg;
  rrect(c, -330, -300, 660, 600, 14);
  c.fill();
  const r2 = rand(11);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(90,60,30,${0.05 + r2() * 0.08})`;
    c.fillRect(-330 + r2() * 660, -300 + r2() * 600, 2, 1);
  }
  c.strokeStyle = 'rgba(90,60,30,0.35)';
  c.lineWidth = 2;
  rrect(c, -300, -270, 600, 540, 8);
  c.stroke();
  c.restore();

  // na caixa: etiqueta de envio, redonda e frágil
  place(c, img.envio, by.envio, 960, 290, 440, 1);
  place(c, img.redonda, by.redonda, 1290, 120, 200, 0);
  place(c, img.fragil, by.fragil, 1190, 640, 300, -4);

  // na mesa: cartões, tag e lacre
  place(c, img.agradecimento, by.agradecimento, 90, 90, 600, -5);
  place(c, img.cupom, by.cupom, 160, 470, 540, 4);
  place(c, img.cuidados, by.cuidados, 765, 470, 190, 9, (w) => {
    // fitinha saindo do furo
    c.strokeStyle = 'rgba(160,120,80,0.9)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(w / 2, (7.2 / 50) * w);
    c.bezierCurveTo(w / 2 + 20, -60, w / 2 - 70, -110, w / 2 - 30, -170);
    c.stroke();
  });
  place(c, img.lacre, by.lacre, 120, 820, 420, -2);
  return cv;
}
