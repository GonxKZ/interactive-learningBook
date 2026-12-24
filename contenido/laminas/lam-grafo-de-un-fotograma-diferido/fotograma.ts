/**
 * El fotograma del programa del capítulo, pintado otra vez aquí con muy pocos píxeles. Las bolas, el sol y lo que hace
 * cada pase son los suyos (`ejemplos/grafo-del-fotograma/fotograma`). Cambian tres cosas, para que se vea algo en una
 * imagen tan pequeña: la cámara mira solo al trozo donde están las bolas, la oclusión busca más lejos y los brillos se
 * extienden menos.
 */
import { cruz, por, punto, resta, suma, unidad } from '#dominio/montaje/algebra.ts';
import type { V3 } from '#dominio/montaje/montaje.ts';

/** Una textura por filas, con uno o tres números por píxel. */
export interface Textura {
  readonly ancho: number;
  readonly alto: number;
  readonly canales: 1 | 3;
  readonly datos: Float32Array;
}

/** Fuera del borde repite el borde, como en el programa. */
export function leer({ ancho, alto, canales, datos }: Textura, x: number, y: number, canal = 0): number {
  const [dentroX, dentroY] = [Math.min(ancho - 1, Math.max(0, x)), Math.min(alto - 1, Math.max(0, y))];
  return datos[(dentroY * ancho + dentroX) * canales + canal] ?? 0;
}
export const leerTres = (textura: Textura, x: number, y: number): V3 => [
  leer(textura, x, y, 0),
  leer(textura, x, y, 1),
  leer(textura, x, y, 2),
];

function deUno(ancho: number, alto: number, pixel: (x: number, y: number) => number): Textura {
  const datos = new Float32Array(ancho * alto);
  for (let y = 0; y < alto; y += 1) for (let x = 0; x < ancho; x += 1) datos[y * ancho + x] = pixel(x, y);
  return { ancho, alto, canales: 1, datos };
}
function deTres(ancho: number, alto: number, pixel: (x: number, y: number) => V3): Textura {
  const datos = new Float32Array(3 * ancho * alto);
  for (let y = 0; y < alto; y += 1)
    for (let x = 0; x < ancho; x += 1) datos.set(pixel(x, y), 3 * (y * ancho + x));
  return { ancho, alto, canales: 3, datos };
}

interface Bola {
  readonly centro: V3;
  readonly radio: number;
  readonly color: V3;
}
const BOLAS: readonly Bola[] = [
  { centro: [-2.6, 1, 6], radio: 1, color: [0.85, 0.25, 0.2] },
  { centro: [0, 1.3, 7.5], radio: 1.3, color: [0.9, 0.8, 0.3] },
  { centro: [2.5, 0.8, 5.2], radio: 0.8, color: [0.25, 0.45, 0.85] },
  { centro: [0.9, 0.4, 4.2], radio: 0.4, color: [0.95, 0.95, 0.95] },
  { centro: [-1.1, 0.5, 4.4], radio: 0.5, color: [0.3, 0.75, 0.45] },
  { centro: [4.8, 2, 11], radio: 2, color: [0.7, 0.5, 0.8] },
];
const LEJOS = 1000;
const OJO: V3 = [0, 1.6, -1.5];
const SOL = unidad([-0.5, 0.8, -0.45]);

/** Dónde está el mapa de sombras: mira la escena desde el sol. */
const ALTURA_DEL_SOL = 40;
const DE_LADO = unidad(cruz([0, 1, 0], SOL));
const HACIA_ARRIBA = cruz(SOL, DE_LADO);
const EN_MEDIO: V3 = [0.5, 0, 6];
/** La mitad de lo que abarca. */
const MEDIO = 9;

interface Choque {
  readonly lejos: number;
  /** La bola en la que da el rayo. Si no hay, es el suelo o el cielo. */
  readonly bola: Bola | null;
}

/** El primer sitio donde da un rayo. */
function choca([ox, oy, oz]: V3, [dx, dy, dz]: V3): Choque {
  let lejos = dy < -1e-5 && oy > 0 ? Math.min(LEJOS, -oy / dy) : LEJOS;
  let cual: Bola | null = null;
  for (const bola of BOLAS) {
    const { centro, radio } = bola;
    const [x, y, z] = [ox - centro[0], oy - centro[1], oz - centro[2]];
    const b = x * dx + y * dy + z * dz;
    const d = b * b - (x * x + y * y + z * z) + radio * radio;
    if (d < 0) continue;
    const aqui = -b - Math.sqrt(d);
    if (aqui > 1e-3 && aqui < lejos) [lejos, cual] = [aqui, bola];
  }
  return { lejos, bola: cual };
}

/** El objetivo: cuánto abre y cuánto se inclina hacia abajo. */
const ABRE = 0.36;
const BAJA = -0.1;

const NEGRO: V3 = [0, 0, 0];
const mayor = ([r, g, b]: V3): number => Math.max(r, g, b);

/** La media de lo que hay alrededor de un píxel, con lo que se le haga a cada uno. */
function media(
  textura: Textura,
  [x, y]: readonly [number, number],
  { radio, salto = 1 }: { readonly radio: number; readonly salto?: number },
  hazle: (color: V3) => V3 = (color) => color,
): V3 {
  let total = NEGRO;
  for (let j = -radio; j <= radio; j += 1)
    for (let i = -radio; i <= radio; i += 1)
      total = suma(total, hazle(leerTres(textura, x + i * salto, y + j * salto)));
  return por(total, 1 / (2 * radio + 1) ** 2);
}

export interface Fotograma {
  /** Lo que hay del sol a lo primero que toca cada rayo. */
  readonly sombras: Textura;
  readonly profundidad: Textura;
  readonly color: Textura;
  /** De 0 a 1, como se guardan: la normal partida por dos y con un medio sumado. */
  readonly normales: Textura;
  readonly material: Textura;
  readonly oclusion: Textura;
  readonly suave: Textura;
  readonly luz: Textura;
  readonly enfocada: Textura;
  readonly brillos: Textura;
  readonly imagen: Textura;
  readonly lisa: Textura;
}

/** `lado` es el del mapa de sombras. El ancho y el alto tienen que ser pares, porque los brillos van a la mitad. */
export function fotograma(ancho: number, alto: number, lado: number): Fotograma {
  const texel = (2 * MEDIO) / lado;
  const alSol = por(SOL, ALTURA_DEL_SOL);
  const delSol = por(SOL, -1);
  const sombras = deUno(lado, lado, (x, y) => {
    const corrido = suma(
      por(DE_LADO, (x + 0.5) * texel - MEDIO),
      por(HACIA_ARRIBA, (y + 0.5) * texel - MEDIO),
    );
    return choca(suma(suma(EN_MEDIO, alSol), corrido), delSol).lejos;
  });

  const pixeles = Array.from({ length: ancho * alto }, (_, i) => {
    const [x, y] = [i % ancho, Math.floor(i / ancho)];
    const hacia = unidad([((2 * x + 1 - ancho) * ABRE) / alto, ((alto - 2 * y - 1) * ABRE) / alto + BAJA, 1]);
    const choque = choca(OJO, hacia);
    return { ...choque, hacia, donde: suma(OJO, por(hacia, choque.lejos)), nada: choque.lejos >= LEJOS };
  });
  type Pixel = (typeof pixeles)[number];
  const pixel = (x: number, y: number): Pixel => {
    const suyo = pixeles[y * ancho + x];
    if (suyo === undefined) throw new RangeError(`No hay ningún píxel en ${String(x)}, ${String(y)}`);
    return suyo;
  };

  const profundidad = deUno(ancho, alto, (x, y) => pixel(x, y).lejos);
  const color = deTres(ancho, alto, (x, y) => {
    const { nada, bola, donde } = pixel(x, y);
    if (nada) return NEGRO;
    if (bola !== null) return bola.color;
    const oscura = (Math.floor(donde[0]) + Math.floor(donde[2])) % 2 !== 0;
    return por([0.55, 0.52, 0.48], oscura ? 0.7 : 1);
  });
  const normales = deTres(ancho, alto, (x, y) => {
    const { nada, bola, donde } = pixel(x, y);
    if (nada) return NEGRO;
    const normal: V3 = bola === null ? [0, 1, 0] : por(resta(donde, bola.centro), 1 / bola.radio);
    return suma(por(normal, 0.5), [0.5, 0.5, 0.5]);
  });
  const material = deUno(ancho, alto, (x, y) => {
    const { nada, bola } = pixel(x, y);
    if (nada) return 0;
    return bola === null ? 0.1 : 0.7;
  });

  const CERCA = 2.5;
  const oclusion = deUno(ancho, alto, (x, y) => {
    const { nada, lejos } = pixel(x, y);
    if (nada) return 1;
    let delante = 0;
    for (let i = 0; i < 12; i += 1) {
      const [giro, radio] = [i * 2.399, (CERCA * (i + 1)) / 12];
      const vecino = leer(
        profundidad,
        x + Math.round(radio * Math.cos(giro)),
        y + Math.round(radio * Math.sin(giro)),
      );
      if (lejos - vecino > 0.03 && lejos - vecino < 0.8) delante += 1;
    }
    return 1 - delante / 15;
  });
  const suave = deUno(ancho, alto, (x, y) => {
    let total = 0;
    for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) total += leer(oclusion, x + i, y + j);
    return total / 25;
  });

  // Con un mapa más basto que el del programa hace falta más margen, o el suelo se daría sombra a sí mismo.
  const margen = 0.05 + 0.65 * texel;
  const luz = deTres(ancho, alto, (x, y) => {
    const { nada, hacia, donde } = pixel(x, y);
    if (nada) return [0.35, 0.55, 0.95];
    const normal = unidad(resta(por(leerTres(normales, x, y), 2), [1, 1, 1]));
    const q = resta(donde, EN_MEDIO);
    const [u, v] = [
      Math.floor((punto(q, DE_LADO) + MEDIO) / texel),
      Math.floor((punto(q, HACIA_ARRIBA) + MEDIO) / texel),
    ];
    const fuera = Math.min(u, v) < 0 || Math.max(u, v) >= lado;
    const llega = fuera || leer(sombras, u, v) > ALTURA_DEL_SOL - punto(q, SOL) - margen;
    const deCara = Math.max(0, punto(normal, SOL));
    const brillo = Math.max(0, punto(normal, unidad(resta(SOL, hacia)))) ** 60;
    const recibe = (llega ? 2.2 * deCara : 0) + 0.45 * leer(suave, x, y);
    const reflejo = llega ? 6 * leer(material, x, y) * brillo : 0;
    return suma(por(leerTres(color, x, y), recibe), [reflejo, reflejo, reflejo]);
  });
  const enfocada = deTres(ancho, alto, (x, y) => {
    const fuera = Math.min(1, Math.abs(pixel(x, y).lejos - 8) / 8);
    return media(luz, [x, y], { radio: Math.floor(fuera * 3) });
  });
  const brillos = deTres(ancho / 2, alto / 2, (x, y) =>
    media(enfocada, [2 * x, 2 * y], { radio: 2 }, (l) => por(l, Math.min(1, Math.max(0, mayor(l) - 1.2)))),
  );
  const imagen = deTres(ancho, alto, (x, y) => {
    const [r, g, b] = suma(
      por(leerTres(enfocada, x, y), 1.6),
      leerTres(brillos, Math.floor(x / 2), Math.floor(y / 2)),
    );
    const pasa = (v: number): number => (v / (1 + v)) ** (1 / 2.2);
    return [pasa(r), pasa(g), pasa(b)];
  });
  const lisa = deTres(ancho, alto, (x, y) => {
    const suyo = leerTres(imagen, x, y);
    const [izquierda, derecha] = [leerTres(imagen, x - 1, y), leerTres(imagen, x + 1, y)];
    const [encima, debajo] = [leerTres(imagen, x, y - 1), leerTres(imagen, x, y + 1)];
    const verdes = [suyo[1], izquierda[1], derecha[1], encima[1], debajo[1]];
    if (Math.max(...verdes) - Math.min(...verdes) < 24 / 255) return suyo;
    return por(suma(por(suyo, 4), suma(suma(izquierda, derecha), suma(encima, debajo))), 1 / 8);
  });

  return {
    sombras,
    profundidad,
    color,
    normales,
    material,
    oclusion,
    suave,
    luz,
    enfocada,
    brillos,
    imagen,
    lisa,
  };
}
