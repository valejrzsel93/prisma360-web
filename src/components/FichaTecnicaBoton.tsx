'use client';
import { useState } from 'react';

type Props = {
  nombre: string; slug: string; marca?: string; descripcion?: string; imagenUrl?: string;
  filas: [string, string][]; variantes?: string[]; fichaOficialUrl?: string | null; sitio: string;
};

/** "Descargar ficha técnica": enlaza la ficha oficial si existe; si no, genera una ficha comercial de Prisma 360 (PDF) con la información publicada. */
export function FichaTecnicaBoton(p: Props) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function generar() {
    setCargando(true); setError('');
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const doc = await PDFDocument.create();
      const pag = doc.addPage([595, 842]);
      const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
      const grafito = rgb(0.05, 0.05, 0.05), gris = rgb(0.4, 0.4, 0.4), naranja = rgb(1, 0.478, 0);
      // franja de marca (turquesa · violeta · naranja)
      pag.drawRectangle({ x: 0, y: 832, width: 200, height: 10, color: rgb(0, 0.7, 0.72) });
      pag.drawRectangle({ x: 200, y: 832, width: 200, height: 10, color: rgb(0.48, 0.25, 1) });
      pag.drawRectangle({ x: 400, y: 832, width: 195, height: 10, color: naranja });
      pag.drawText('PRISMA 360 SOLUCIONES', { x: 40, y: 800, size: 13, font: fb, color: grafito });
      pag.drawText('Equipos de protección personal para empresas', { x: 40, y: 785, size: 9, font: f, color: gris });
      pag.drawText('FICHA COMERCIAL', { x: 595 - 40 - fb.widthOfTextAtSize('FICHA COMERCIAL', 10), y: 800, size: 10, font: fb, color: naranja });

      const envolver = (t: string, w: number, size: number, font: typeof f) => {
        const out: string[] = []; let cur = '';
        for (const palabra of t.replace(/\s+/g, ' ').split(' ')) {
          const prueba = cur ? `${cur} ${palabra}` : palabra;
          if (font.widthOfTextAtSize(prueba, size) > w && cur) { out.push(cur); cur = palabra; } else cur = prueba;
        }
        if (cur) out.push(cur); return out;
      };
      let y = 745;
      for (const l of envolver(p.nombre, 515, 18, fb)) { pag.drawText(l, { x: 40, y, size: 18, font: fb, color: grafito }); y -= 22; }
      if (p.marca) { pag.drawText(`Marca: ${p.marca}`, { x: 40, y, size: 10, font: f, color: gris }); y -= 18; }
      y -= 6;

      // foto (se convierte a JPEG con fondo blanco)
      let xTabla = 40;
      if (p.imagenUrl) {
        try {
          const blob = await (await fetch(p.imagenUrl)).blob(); const bmp = await createImageBitmap(blob);
          const c = document.createElement('canvas'); c.width = 600; c.height = 600; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 600);
          const k = Math.min(560 / bmp.width, 560 / bmp.height); g.drawImage(bmp, (600 - bmp.width * k) / 2, (600 - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
          const jpg = await doc.embedJpg(await (await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/jpeg', 0.9))).arrayBuffer());
          pag.drawRectangle({ x: 40, y: y - 200, width: 200, height: 200, borderColor: rgb(0.88, 0.88, 0.87), borderWidth: 1 });
          pag.drawImage(jpg, { x: 40, y: y - 200, width: 200, height: 200 }); xTabla = 260;
        } catch { /* sin foto: la ficha se genera igual */ }
      }
      let yt = y - 12;
      pag.drawText('Especificaciones', { x: xTabla, y: yt, size: 12, font: fb, color: grafito }); yt -= 8;
      for (const [k, v] of p.filas) {
        yt -= 6; pag.drawLine({ start: { x: xTabla, y: yt + 4 }, end: { x: 555, y: yt + 4 }, thickness: 0.5, color: rgb(0.85, 0.85, 0.85) });
        pag.drawText(k, { x: xTabla, y: yt - 8, size: 9, font: fb, color: grafito });
        const ls = envolver(v, 555 - xTabla - 110, 9, f); ls.forEach((l, i) => pag.drawText(l, { x: xTabla + 110, y: yt - 8 - i * 11, size: 9, font: f, color: grafito }));
        yt -= 10 + Math.max(0, ls.length - 1) * 11 + 8;
      }
      y = Math.min(y - 215, yt - 10);
      if (p.variantes?.length) {
        pag.drawText('Variantes disponibles', { x: 40, y, size: 12, font: fb, color: grafito }); y -= 15;
        for (const l of envolver(p.variantes.join(' · '), 515, 9, f)) { pag.drawText(l, { x: 40, y, size: 9, font: f, color: grafito }); y -= 12; }
        y -= 8;
      }
      if (p.descripcion) {
        pag.drawText('Descripción', { x: 40, y, size: 12, font: fb, color: grafito }); y -= 15;
        for (const l of envolver(p.descripcion, 515, 10, f)) { pag.drawText(l, { x: 40, y, size: 10, font: f, color: grafito }); y -= 13; }
        y -= 8;
      }
      const aviso = 'Ficha comercial elaborada por Prisma 360 con información publicada en su catálogo. No constituye una certificación ni una ficha técnica oficial del fabricante. Los datos no informados están pendientes de verificación. Para precios y disponibilidad, solicita una cotización.';
      const ya = envolver(aviso, 515, 8, f);
      ya.forEach((l, i) => pag.drawText(l, { x: 40, y: 92 - i * 10, size: 8, font: f, color: gris }));
      pag.drawLine({ start: { x: 40, y: 60 }, end: { x: 555, y: 60 }, thickness: 1, color: naranja });
      pag.drawText(`prisma360spa@gmail.com  ·  WhatsApp +56 9 6263 4806  ·  ${p.sitio.replace(/^https?:\/\//, '')}/catalogo/${p.slug}`, { x: 40, y: 44, size: 8, font: f, color: grafito });

      const bytes = await doc.save();
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' })); a.download = `ficha-${p.slug}.pdf`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { console.error(e); setError('No se pudo generar la ficha. Inténtalo de nuevo.'); }
    setCargando(false);
  }

  const clase = 'btn-ghost !py-2.5';
  return (
    <div>
      {p.fichaOficialUrl
        ? <a className={clase} href={p.fichaOficialUrl} target="_blank" rel="noopener noreferrer" download>Descargar ficha técnica</a>
        : <button type="button" className={clase} onClick={generar} disabled={cargando}>{cargando ? 'Generando…' : 'Descargar ficha técnica'}</button>}
      {!p.fichaOficialUrl && <p className="mt-1 text-xs text-grafito/60">Ficha comercial de Prisma 360 (no reemplaza la ficha oficial del fabricante).</p>}
      {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
