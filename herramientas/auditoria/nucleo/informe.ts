/**
 * Lo que la auditoría cuenta al terminar: en la consola, un resumen que se lee de un vistazo; en
 * `reports/visual/index.html`, cada defecto con su imagen, sus selectores, las condiciones en que
 * aparece y cómo se arregla.
 */
import { EXPLICACIONES } from './defectos.ts';
import type { ClaseDeDefecto, Defecto } from './defectos.ts';
import type { ExcepcionDeArchivo } from './excepciones.ts';
import { cifra } from './formato.ts';

export interface Hallazgo {
  readonly pagina: string;
  readonly clase: ClaseDeDefecto;
  /** El mensaje de la primera condición en que apareció. */
  readonly mensaje: string;
  readonly selectores: readonly string[];
  readonly condiciones: readonly string[];
  /** Ruta de la imagen, relativa a la carpeta del informe. */
  readonly recorte: string | null;
}

export interface DefectosDeCondicion {
  readonly pagina: string;
  readonly condicion: string;
  readonly defectos: readonly (Defecto & { readonly recorte: string | null })[];
}

/**
 * Un defecto es el mismo en otra condición si es de la misma clase, en la misma página y con los mismos
 * elementos implicados. Los que no tienen elemento (la consola, la red) se reconocen por su mensaje.
 */
export function agruparHallazgos(resultados: readonly DefectosDeCondicion[]): readonly Hallazgo[] {
  const porClave = new Map<
    string,
    { -readonly [K in keyof Hallazgo]: Hallazgo[K] } & { condiciones: string[] }
  >();
  for (const { pagina, condicion, defectos } of resultados) {
    for (const defecto of defectos) {
      const selectores = defecto.implicados.map(({ selector }) => selector);
      const clave = [
        pagina,
        defecto.clase,
        ...(selectores.length === 0 ? [defecto.mensaje] : selectores),
      ].join('\u0000');
      const ya = porClave.get(clave);
      if (ya === undefined) {
        porClave.set(clave, {
          pagina,
          clase: defecto.clase,
          mensaje: defecto.mensaje,
          selectores,
          condiciones: [condicion],
          recorte: defecto.recorte,
        });
      } else {
        if (!ya.condiciones.includes(condicion)) ya.condiciones.push(condicion);
        ya.recorte ??= defecto.recorte;
      }
    }
  }
  return [...porClave.values()];
}

export interface DeclaracionesDePagina {
  readonly pagina: string;
  readonly declaraciones: readonly {
    readonly selector: string;
    readonly valor: string;
    readonly usada: boolean;
  }[];
}

/**
 * Excepciones que no han perdonado nada en ninguna condición. Solo tiene sentido con todas las
 * condiciones: una que solo hace falta en 1024 px parecería sobrar si no se mira ese ancho.
 */
export function excepcionesSobrantes(
  paginas: readonly DeclaracionesDePagina[],
  archivo: readonly ExcepcionDeArchivo[],
  archivoUsado: ReadonlySet<number>,
): readonly Hallazgo[] {
  const usadas = new Map<string, { pagina: string; selector: string; valor: string; usada: boolean }>();
  for (const { pagina, declaraciones } of paginas) {
    for (const { selector, valor, usada } of declaraciones) {
      const clave = `${pagina}\u0000${selector}\u0000${valor}`;
      const ya = usadas.get(clave);
      usadas.set(clave, { pagina, selector, valor, usada: usada || (ya?.usada ?? false) });
    }
  }
  const hallazgo = (pagina: string, mensaje: string, selectores: readonly string[]): Hallazgo => ({
    pagina,
    clase: 'excepcion',
    mensaje,
    selectores,
    condiciones: [],
    recorte: null,
  });
  return [
    ...[...usadas.values()]
      .filter(({ usada }) => !usada)
      .map(({ pagina, selector, valor }) =>
        hallazgo(pagina, `${selector}: «${valor}» no ha perdonado nada; si el defecto ya no está, bórrala`, [
          selector,
        ]),
      ),
    ...archivo.flatMap((excepcion, i) =>
      archivoUsado.has(i)
        ? []
        : [
            hallazgo(
              excepcion.pagina,
              `La excepción ${i + 1} del archivo (${excepcion.defecto} en ${excepcion.selector ?? `«${excepcion.mensaje ?? ''}»`}) no ha perdonado nada; si el defecto ya no está, bórrala`,
              [],
            ),
          ],
    ),
  ];
}

export interface Totales {
  readonly paginas: number;
  readonly condiciones: number;
  readonly segundos: number;
  /** Carpeta del informe, tal como se escribe al lector. */
  readonly carpeta: string;
}

const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;

export function resumen(hallazgos: readonly Hallazgo[], totales: Totales): string {
  const donde = `${plural(totales.paginas, 'página', 'páginas')} (${totales.condiciones} condiciones, ${cifra(totales.segundos)} s)`;
  if (hallazgos.length === 0) return `Ningún defecto en ${donde}.`;
  const lineas = [`${plural(hallazgos.length, 'defecto', 'defectos')} en ${donde}:`];
  const paginas = [...new Set(hallazgos.map(({ pagina }) => pagina))];
  for (const pagina of paginas) {
    lineas.push('', pagina);
    for (const h of hallazgos.filter((x) => x.pagina === pagina)) {
      lineas.push(`  ${EXPLICACIONES[h.clase].titulo}: ${h.mensaje}`);
      const detalle = [h.selectores.join(', '), h.condiciones.join(', ')]
        .filter((parte) => parte !== '')
        .join(' · ');
      if (detalle !== '') lineas.push(`    ${detalle}`);
    }
  }
  lineas.push('', `Informe con las imágenes de cada defecto: ${totales.carpeta}/index.html`);
  return lineas.join('\n');
}

const escapar = (texto: string): string =>
  texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** Página HTML autónoma, sin nada que cargar de fuera, que se abre directamente desde el disco. */
export function informeHtml(hallazgos: readonly Hallazgo[], totales: Totales): string {
  const paginas = [...new Set(hallazgos.map(({ pagina }) => pagina))];
  const tarjeta = (h: Hallazgo): string => {
    const explicacion = EXPLICACIONES[h.clase];
    const imagen =
      h.recorte === null
        ? ''
        : `<img src="${escapar(h.recorte)}" alt="Zona del defecto, con los elementos implicados recuadrados">`;
    return `<article>
  <h3>${escapar(explicacion.titulo)}</h3>
  <p class="mensaje">${escapar(h.mensaje)}</p>
  ${imagen}
  <dl>
    ${h.selectores.length === 0 ? '' : `<dt>Elementos</dt><dd>${h.selectores.map((s) => `<code>${escapar(s)}</code>`).join(' ')}</dd>`}
    ${h.condiciones.length === 0 ? '' : `<dt>Condiciones</dt><dd>${escapar(h.condiciones.join(', '))}</dd>`}
    <dt>Qué es</dt><dd>${escapar(explicacion.que)}</dd>
    <dt>Cómo se arregla</dt><dd>${escapar(explicacion.arreglo)}</dd>
  </dl>
</article>`;
  };
  const cuerpo =
    hallazgos.length === 0
      ? '<p>Ningún defecto.</p>'
      : paginas
          .map(
            (pagina) =>
              `<section><h2><code>${escapar(pagina)}</code></h2>${hallazgos
                .filter((h) => h.pagina === pagina)
                .map(tarjeta)
                .join('\n')}</section>`,
          )
          .join('\n');
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Auditoría visual</title>
<style>
  :root { color-scheme: light dark; font: 16px/1.5 system-ui, sans-serif; }
  body { max-width: 72rem; margin: 0 auto; padding: 1.5rem; }
  article { border: 1px solid #8888; border-radius: 6px; padding: 1rem; margin: 1rem 0; }
  h3 { margin: 0 0 0.25rem; font-size: 1.1rem; }
  .mensaje { margin: 0 0 0.75rem; }
  img { display: block; max-width: 100%; height: auto; border: 1px solid #8888; background: repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 16px 16px; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.25rem 1rem; margin: 0.75rem 0 0; }
  dt { font-weight: 600; }
  dd { margin: 0; }
  code { overflow-wrap: anywhere; }
</style>
</head>
<body>
<h1>Auditoría visual</h1>
<p>${escapar(resumen(hallazgos, totales).split('\n')[0] ?? '')}</p>
${cuerpo}
</body>
</html>
`;
}
