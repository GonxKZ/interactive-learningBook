/** De la tira de texto a las páginas: las corta el navegador, a la medida de cada pantalla. */
import type { Diagrama } from '../diagrama.ts';
import type { Hoja } from '../hoja.ts';
import type { Tinta } from '../tema.ts';

/** Lo que lleva el capítulo de mentira: renglones, un dibujo y un programa. El párrafo 12 va con la tinta del libro. */
interface Pieza {
  readonly alto: number;
  readonly dibujar: (hoja: Hoja, x: number, y: number, ancho: number) => void;
}
const renglon = (parte: number, tinta: Tinta = 'firme'): Pieza => ({
  alto: 7,
  dibujar: (hoja, x, y, ancho) => {
    hoja.trazo({
      clase: 'rect',
      zona: { x, y: y + 1.5, ancho: ancho * parte, alto: 2.6 },
      radio: 1.3,
      relleno: tinta,
      borde: null,
      grosor: 0,
      opacidad: tinta === 'acento' ? 1 : 0.62,
    });
  },
});
const hueco: Pieza = { alto: 6, dibujar: () => undefined };
const estampa: Pieza = {
  alto: 34,
  dibujar: (hoja, x, y, ancho) => {
    hoja.trazo({
      clase: 'rect',
      zona: { x: x + 1, y: y + 1, ancho: ancho - 2, alto: 31 },
      radio: 2,
      relleno: 'suave',
      borde: 'acento',
      grosor: 1,
    });
    const medio = x + ancho / 2;
    hoja.trazo({
      clase: 'camino',
      d: `M${medio - 14} ${y + 20}l14 -7l14 7l-14 7zM${medio - 14} ${y + 14}l14 -7l14 7l-14 7z`,
      relleno: 'elevado',
      borde: 'acento',
      grosor: 1,
    });
  },
};
const titulo: Pieza = {
  alto: 12,
  dibujar: (hoja, x, y, ancho) => {
    hoja.trazo({
      clase: 'rect',
      zona: { x, y: y + 2, ancho: ancho * 0.6, alto: 4.6 },
      radio: 1.4,
      relleno: 'tinta',
      borde: null,
      grosor: 0,
    });
  },
};
const parrafo = (cuantos: number, tinta?: Tinta): readonly Pieza[] => [
  ...Array.from({ length: cuantos }, (_, i) => renglon(i === cuantos - 1 ? 0.55 : 1, tinta)),
  hueco,
];
const CAPITULO: readonly Pieza[] = [
  titulo,
  ...parrafo(4),
  ...parrafo(5),
  estampa,
  hueco,
  ...parrafo(3),
  ...parrafo(4, 'acento'),
  ...parrafo(5),
  titulo,
  ...parrafo(4),
  estampa,
  hueco,
  ...parrafo(4),
  ...parrafo(3),
];

/** Reparte el capítulo en trozos que no pasan de un alto. Un dibujo no se parte. */
function enPaginas(alto: number): readonly (readonly Pieza[])[] {
  const paginas: Pieza[][] = [[]];
  let lleva = 0;
  for (const pieza of CAPITULO) {
    if (lleva + pieza.alto > alto) {
      if (pieza === hueco) continue;
      paginas.push([]);
      lleva = 0;
    }
    if (lleva === 0 && pieza === hueco) continue;
    paginas.at(-1)?.push(pieza);
    lleva += pieza.alto;
  }
  return paginas;
}
function escribir(hoja: Hoja, piezas: readonly Pieza[], x: number, y: number, ancho: number): number {
  let bajo = y;
  for (const pieza of piezas) {
    pieza.dibujar(hoja, x, bajo, ancho);
    bajo += pieza.alto;
  }
  return bajo;
}

const diagrama: Diagrama = {
  id: 'paginas',
  cuenta:
    'Cómo se convierte un capítulo en páginas. El capítulo es una sola tira de texto y dibujos, en orden. El navegador la corta en columnas del tamaño de la pantalla. En un portátil se ven dos páginas y la hoja se dobla al pasar. En un teléfono se ve una, y salen más. Un mismo párrafo, el 12, tiene la misma dirección en todas: almohadilla p12.',
  ancho: 920,
  alto: 566,
  dibujar: (hoja) => {
    const total = CAPITULO.reduce((suma, { alto }) => suma + alto, 0);
    // 1. La tira.
    hoja.texto({ x: 40, y: 30, ancho: 190 }, 'Una sola tira', { tamano: 17, cara: 'firme' });
    hoja.texto({ x: 40, y: 54, ancho: 176 }, 'El capítulo, entero y en orden.', { tamano: 14 });
    const tira = { x: 40, y: 102, ancho: 118, alto: total + 20 };
    hoja.trazo({ clase: 'rect', zona: tira, radio: 3, relleno: 'elevado', borde: 'firme', grosor: 1.2 });
    escribir(hoja, CAPITULO, tira.x + 12, tira.y + 12, 94);

    // 2. Cortada.
    hoja.texto({ x: 262, y: 30, ancho: 250 }, 'El navegador la corta', { tamano: 17, cara: 'firme' });
    hoja.texto(
      { x: 262, y: 54, ancho: 220 },
      'En páginas del tamaño de tu pantalla, sin partir los dibujos.',
      { tamano: 14 },
    );
    const paginas = enPaginas(112);
    paginas.slice(0, 4).forEach((piezas, i) => {
      const [x, y] = [262 + (i % 2) * 118, 116 + Math.floor(i / 2) * 156];
      hoja.trazo({
        clase: 'rect',
        zona: { x, y, ancho: 106, alto: 140 },
        radio: 2,
        relleno: 'elevado',
        borde: 'firme',
        grosor: 1.2,
        rayas: '5 3',
      });
      escribir(hoja, piezas, x + 10, y + 14, 86);
    });

    // 3. El libro abierto.
    hoja.texto({ x: 566, y: 30, ancho: 320 }, 'Se leen de dos en dos', { tamano: 17, cara: 'firme' });
    hoja.texto({ x: 566, y: 54, ancho: 314 }, 'La hoja se dobla, sigue al dedo y cae al otro lado.', {
      tamano: 14,
    });
    const [izquierda, medio, derecha, arriba, abajo] = [566, 716, 866, 116, 300];
    hoja.trazo({
      clase: 'rect',
      zona: { x: izquierda, y: arriba + 4, ancho: 300, alto: 184 },
      radio: 3,
      relleno: 'sombra',
      borde: null,
      grosor: 0,
      opacidad: 0.16,
    });
    hoja.trazo({
      clase: 'rect',
      zona: { x: izquierda, y: arriba, ancho: 300, alto: abajo - arriba },
      radio: 3,
      relleno: 'elevado',
      borde: 'firme',
      grosor: 1.2,
    });
    const [una = [], otra = []] = enPaginas(150);
    escribir(hoja, una, izquierda + 16, arriba + 20, 118);
    escribir(hoja, otra, medio + 16, arriba + 20, 118);
    // La hoja que se levanta por la derecha, doblada sobre sí misma.
    hoja.trazo({
      clase: 'camino',
      d: `M${derecha - 62} ${abajo}Q${derecha - 40} ${abajo - 66} ${derecha} ${arriba + 60}L${derecha} ${abajo}Z`,
      relleno: 'hundido',
      borde: null,
      grosor: 0,
    });
    hoja.trazo({
      clase: 'camino',
      d: `M${derecha - 62} ${abajo}Q${derecha - 40} ${abajo - 66} ${derecha} ${arriba + 60}Q${derecha - 30} ${arriba + 74} ${derecha - 66} ${arriba + 66}Q${derecha - 84} ${abajo - 60} ${derecha - 62} ${abajo}Z`,
      relleno: 'papel',
      borde: 'firme',
      grosor: 1.2,
    });
    hoja.trazo({
      clase: 'camino',
      d: `M${medio} ${arriba}V${abajo}`,
      relleno: null,
      borde: 'firme',
      grosor: 1.2,
    });

    // 4. El teléfono.
    const telefono = { x: 566, y: 340, ancho: 100, alto: 186 };
    hoja.trazo({ clase: 'rect', zona: telefono, radio: 13, relleno: 'tinta', borde: null, grosor: 0 });
    hoja.trazo({
      clase: 'rect',
      zona: { x: telefono.x + 6, y: telefono.y + 10, ancho: 88, alto: 166 },
      radio: 6,
      relleno: 'elevado',
      borde: null,
      grosor: 0,
    });
    const conElDoce =
      enPaginas(140).find((piezas) => piezas.some((pieza) => CAPITULO.slice(18, 22).includes(pieza))) ?? [];
    escribir(hoja, conElDoce, telefono.x + 15, telefono.y + 22, 70);
    hoja.texto({ x: 690, y: 346, ancho: 190 }, 'En un teléfono, de una en una', {
      tamano: 17,
      cara: 'firme',
    });
    hoja.texto({ x: 690, y: 396, ancho: 190 }, 'Caben menos renglones y salen más páginas.', { tamano: 14 });
    hoja.trazo({
      clase: 'rect',
      zona: { x: 690, y: 452, ancho: 22, alto: 4 },
      radio: 2,
      relleno: 'acento',
      borde: null,
      grosor: 0,
    });
    hoja.texto({ x: 720, y: 444, ancho: 170 }, 'El párrafo 12 tiene la misma dirección en todas: `#p12`', {
      tamano: 14,
      cara: 'cursiva',
    });

    const flecha = (x: number, y: number, largo: number): void => {
      hoja.trazo({
        clase: 'camino',
        d: `M${x} ${y}h${largo - 8}`,
        relleno: null,
        borde: 'secundaria',
        grosor: 1.6,
      });
      hoja.trazo({
        clase: 'camino',
        d: `M${x + largo} ${y}l-9 -4.6l1.8 4.6l-1.8 4.6Z`,
        relleno: 'secundaria',
        borde: null,
        grosor: 0,
      });
    };
    flecha(184, 208, 52);
    flecha(504, 208, 40);
  },
};
export default diagrama;
