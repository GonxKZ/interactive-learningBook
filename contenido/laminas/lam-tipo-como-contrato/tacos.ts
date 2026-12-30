/**
 * Cada tipo es una forma. Los enteros tienen esquinas, los que no llevan signo las tienen cortadas, los números con
 * decimales son ovalados y un texto es una barra oscura. Un molde es una placa con un hueco de una de esas formas.
 */
import { PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { Taco, Tipo } from './casos.ts';

/** Lo que avanza una letra, en cuerpos. La de código, lo que mide en su fuente; la de leer, lo que ocupa de media. */
export const DE_CODIGO = 0.5 * PARTE_DE_LETRA;
export const DE_LEER = 0.37;
export const anchoDe = (texto: string, cuerpo: number, cada: number = DE_CODIGO): number =>
  Array.from(texto).length * cada * cuerpo;

/**
 * Un renglón de código a trozos, con su centro en `[x, z]`. La cámara le guarda a cada texto más sitio del que ocupa, y de
 * una vez se lo guardaría también fuera de la mesa. Se corta en los espacios y detrás de cada paréntesis.
 */
export function enPalabras(
  texto: string,
  cuerpo: number,
  [x, z]: Impreso['en'],
  tinta?: Impreso['tinta'],
): readonly Impreso[] {
  const desde = x - anchoDe(texto, cuerpo) / 2;
  return [...texto.matchAll(/[^\s(]*\(|[^\s(]+/gu)].map(({ 0: palabra, index }) =>
    letra(
      palabra,
      cuerpo,
      [desde + anchoDe(texto.slice(0, index), cuerpo) + anchoDe(palabra, cuerpo) / 2, z],
      tinta === undefined ? {} : { tinta },
    ),
  );
}

type Hechura = 'recta' | 'ochavada' | 'ovalada' | 'barra' | 'flecha';
const HECHURAS: Readonly<Record<Tipo, Hechura>> = {
  int: 'recta',
  short: 'recta',
  char: 'recta',
  long: 'recta',
  bool: 'recta',
  unsigned: 'ochavada',
  float: 'ovalada',
  double: 'ovalada',
  texto: 'barra',
  dirección: 'flecha',
};

type Punto = readonly [x: number, z: number];
/** En el sentido de las agujas del reloj, visto desde arriba. */
function contornoDe(hechura: Hechura, ancho: number, fondo: number): readonly Punto[] {
  const [x, z] = [ancho / 2, fondo / 2];
  if (hechura === 'ovalada')
    return Array.from({ length: 36 }, (_, i): Punto => {
      const angulo = (2 * Math.PI * i) / 36;
      return [x * Math.cos(angulo), z * Math.sin(angulo)];
    });
  const chaflan = hechura === 'ochavada' ? 0.55 : 0;
  if (chaflan === 0)
    return [
      [x, -z],
      [x, z],
      [-x, z],
      [-x, -z],
    ];
  return [
    [x, chaflan - z],
    [x, z - chaflan],
    [x - chaflan, z],
    [chaflan - x, z],
    [-x, z - chaflan],
    [-x, chaflan - z],
    [chaflan - x, -z],
    [x - chaflan, -z],
  ];
}

/** El fondo y el alto de un taco. El ancho depende de lo que lleve escrito. */
export const TACO = { fondo: 1.9, alto: 1, menor: 2.5 } as const;
/** En un óvalo la letra necesita más sitio a los lados. */
export const anchoDelTaco = ({ dice, de }: Taco, cuerpo: number): number =>
  Math.max(TACO.menor, anchoDe(dice, cuerpo) + (HECHURAS[de] === 'ovalada' ? 1.25 : 0.8));

export function taco(
  id: string,
  pieza: string,
  suyo: Taco,
  en: V3,
  { cuerpo, ancho = anchoDelTaco(suyo, cuerpo) }: { readonly cuerpo: number; readonly ancho?: number },
  mas: Mas = {},
): Solido {
  const { dice, de, luz = false } = suyo;
  const hechura = HECHURAS[de];
  // Con otra forma es otro taco.
  const suId = `${id}/${hechura}`;
  const comun: Mas = {
    luz: luz ? 0.75 : 0,
    impresos: dice === '' ? [] : enPalabras(dice, cuerpo, [0, 0]),
    ...mas,
  };
  const { fondo, alto } = TACO;
  if (hechura === 'ovalada')
    return {
      ...comun,
      id: suId,
      pieza,
      forma: 'cilindro',
      en,
      mide: [ancho, alto, fondo * 1.08],
      material: 'oro',
    };
  if (hechura === 'ochavada')
    return {
      ...comun,
      id: suId,
      pieza,
      forma: 'hoja',
      en,
      hoja: { contorno: contornoDe(hechura, ancho, fondo) },
      grosor: alto,
      material: 'oro',
    };
  if (hechura === 'recta') return caja(suId, pieza, en, [ancho, alto, fondo], 'oro', comun);
  return caja(
    suId,
    pieza,
    en,
    [ancho, alto * 0.7, fondo * 0.85],
    hechura === 'barra' ? 'plastico' : 'cobre',
    {
      ...comun,
      ...(hechura === 'flecha' && { tono: 0.2 }),
    },
  );
}

export interface Molde {
  /** De qué forma es el hueco. Sin él, la placa está entera. */
  readonly hueco?: Tipo | undefined;
  /** Lo que mide de ancho el taco que tiene que entrar. */
  readonly ancho: number;
  readonly letrero: string;
  readonly cuerpo: number;
  readonly alto?: number;
}
/** Lo que se deja alrededor del hueco, y lo que tiene de fondo el canto que lleva el letrero. */
export const MARCO = { lados: 0.55, detras: 0.45, delante: 0.3, letrero: 1.65, holgura: 0.14 } as const;
export const anchoDelMolde = (ancho: number): number => ancho + MARCO.holgura + 2 * MARCO.lados;

/** Un molde con su letrero delante. `en` es el centro del hueco. */
export function molde(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  { hueco, ancho, letrero, cuerpo, alto = 0.75 }: Molde,
  mas: Mas = {},
): readonly Solido[] {
  const { holgura, detras, delante } = MARCO;
  const [anchoDelHueco, fondoDelHueco] = [ancho + holgura, TACO.fondo + 2 * holgura];
  const entero = anchoDelMolde(ancho);
  const [atras, frente] = [-fondoDelHueco / 2 - detras, fondoDelHueco / 2 + delante];
  return [
    {
      ...mas,
      id,
      pieza,
      forma: 'hoja',
      en: [x, y, z],
      hoja: {
        contorno: [
          [entero / 2, atras],
          [entero / 2, frente],
          [-entero / 2, frente],
          [-entero / 2, atras],
        ],
        ...(hueco !== undefined && {
          huecos: [contornoDe(HECHURAS[hueco], anchoDelHueco, fondoDelHueco)],
        }),
      },
      grosor: alto,
      material: 'resina',
      tono: 0.15,
    },
    caja(
      `${id}/letrero`,
      pieza,
      [x, y, z + frente + MARCO.letrero / 2],
      [entero, alto, MARCO.letrero],
      'resina',
      { tono: 0.15, impresos: letrero === '' ? [] : [letra(letrero, cuerpo)], ...mas },
    ),
  ];
}
