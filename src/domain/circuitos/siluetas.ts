/** Las otras puertas de cartulina: un inversor, una Y y las cajas cerradas con su valor encima. */
import type { Hoja, Solido } from '../montaje/montaje.ts';
import type { DeQuien, Punto } from './en-relieve.ts';

const TROZOS = 12;

const TRIANGULO: Hoja = {
  contorno: [
    [-1.6, -1.5],
    [1.4, 0],
    [-1.6, 1.5],
  ],
};

/** Una Y: recta por donde entra, redonda por donde sale y sin burbuja, que es lo que la distingue de la NAND. */
const DE_UNA_Y: Hoja = {
  contorno: [
    [-2.6, -2.2],
    [0, -2.2],
    ...Array.from({ length: TROZOS - 1 }, (_, i): Punto => {
      const angulo = (Math.PI * (i + 1)) / TROZOS - Math.PI / 2;
      return [2.2 * Math.cos(angulo), 2.2 * Math.sin(angulo)];
    }),
    [0, 2.2],
    [-2.6, 2.2],
  ],
  impresos: [{ texto: 'Y', en: [-0.4, 0], cuerpo: 1.4 }],
};

/** Por dónde entra y por dónde sale un inversor puesto en ese punto. */
export const patasDeInversor = ([x, z]: Punto): { readonly entra: Punto; readonly sale: Punto } => ({
  entra: [x - 1.6, z],
  sale: [x + 2.2, z],
});

export function inversor(
  id: string,
  [x, z]: Punto,
  altura: number,
  da: number,
  quien: DeQuien,
): readonly Solido[] {
  return [
    {
      ...quien,
      id,
      forma: 'hoja',
      en: [x, altura, z],
      hoja: TRIANGULO,
      grosor: 0.35,
      material: 'carton',
    },
    {
      ...quien,
      id: `${id}-burbuja`,
      forma: 'esfera',
      en: [x + 1.8, altura - 0.2, z],
      mide: [0.8, 0.8, 0.8],
      material: 'papel',
      luz: da,
    },
  ];
}

export const puertaY = (id: string, [x, z]: Punto, altura: number, quien: DeQuien): Solido => ({
  ...quien,
  id,
  forma: 'hoja',
  en: [x, altura, z],
  hoja: DE_UNA_Y,
  grosor: 0.35,
  material: 'carton',
});

/** Una caja cerrada: su nombre, lo que vale y, si vale 1, encendida. */
export function caja(
  id: string,
  { rotulo, vale }: { readonly rotulo: string; readonly vale: number | string },
  {
    en: [x, z],
    mide: [ancho, fondo],
    altura = 0.5,
  }: { readonly en: Punto; readonly mide: Punto; readonly altura?: number },
  quien: DeQuien,
): Solido {
  return {
    ...quien,
    id,
    forma: 'caja',
    en: [x, altura, z],
    mide: [ancho, 1.4, fondo],
    material: 'papel',
    luz: vale === 1 ? 1 : 0,
    impresos: [
      { texto: rotulo, en: [0, -fondo * 0.22], cuerpo: Math.min(1.25, (ancho * 1.5) / rotulo.length) },
      { texto: String(vale), en: [0, fondo * 0.24], cuerpo: 1.4, tinta: 'acento', letra: 'codigo' },
    ],
  };
}
