/**
 * El tambor, con doce páginas alrededor y su cabeza, que no se mueve. Va girando hacia la derecha, y por la cabeza pasan
 * primero la página 1, luego la 2 y así hasta la 12. Las que están ocupadas sobresalen, y las libres llevan su número.
 *
 * Todo lo que gira tiene su `en` en el eje. Así, al pasar de un paso a otro, cada página recorre la vuelta de verdad: si
 * se diera el sitio de cada una, cortaría por en medio del tambor.
 */
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Hoja, Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { POR_VUELTA, SEGMENTOS } from './casos.ts';
import type { Estado, Pagina } from './casos.ts';

const PIEZA = 'maquina/tambor';
/** El cilindro, las tapas y hasta dónde sobresale una página ocupada. */
const RADIO = 1.46;
const DE_LA_TAPA = 1.58;
const OCUPADA = 1.6;
const LIBRE = 1.5;
const ALTO = 1.4;
const TAPA = 0.15;
/** Dónde empieza una página y lo que mide de alto. */
const ALZA = 0.2;
const PAGINA = 1;

const PASO = 360 / POR_VUELTA;
/** La página que llega mira hacia delante, y la cabeza está en su borde, entre ella y la que acaba de pasar. */
const CABEZA = PASO / 2;
const gradosDe = (cual: number, llega: number): number => PASO * (llega - cual);

/** Hacia dónde está quien mira, en grados: la lámina se enseña un poco de lado. */
export const QUIEN_MIRA = -14;
/** Lo que está muy de lado no se lee, y va sin letra. */
function deLado(grados: number): boolean {
  const desdeElla = Math.abs(((((grados - QUIEN_MIRA + 180) % 360) + 360) % 360) - 180);
  return desdeElla > 55 && desdeElla < 125;
}

const enElBorde = (radio: number, grados: number): readonly [x: number, z: number] => {
  const angulo = (grados * Math.PI) / 180;
  return [radio * Math.sin(angulo), radio * Math.cos(angulo)];
};

/** Una página vista desde arriba: un trozo de anillo. */
const TROZO: Hoja = {
  contorno: [
    ...[-13, -6.5, 0, 6.5, 13].map((grados) => enElBorde(RADIO, grados)),
    ...[13, 6.5, 0, -6.5, -13].map((grados) => enElBorde(OCUPADA, grados)),
  ],
};
/** Las que guardan cosas de las que no se habla. */
const DE_OTROS = [1, 2, 4, 6, 10, 12] as const;

/** Una página en la que puede haber algo escrito: un taco que sale del eje y asoma por fuera. */
const taco = (
  id: string,
  [x, y, z]: V3,
  { grados, radio, material, tono }: { grados: number; radio: number; material: Material; tono: number },
  impresos: readonly Impreso[],
): Solido =>
  caja(id, PIEZA, [x, y + ALZA + PAGINA / 2, z], [0.72, radio, PAGINA], material, {
    giro: [90, grados, 0],
    tono,
    turno: 0,
    impresos,
  });
/** El número va arriba, y el nombre del segmento, debajo. */
const numero = (cual: number): Impreso => letra(String(cual), 0.42, [0, -0.27]);
const conNombre = (nombre: string, cual: number): readonly Impreso[] => [
  numero(cual),
  letra(nombre, 0.62, [0, 0.19]),
];

const enElTambor = (pagina: Pagina | undefined): pagina is Pagina => pagina?.de === 'tambor';

/** El tambor entero. `eje` es el centro de su base. */
export function tambor(estado: Estado, eje: V3): readonly Solido[] {
  const { donde, llega, suelos, averiado = false, seDesmonta = false } = estado;
  const [x, y, z] = eje;
  const oscuro = averiado ? -0.75 : 0;
  // Con el suelo del nivel 1 puesto, lo que lleva escrito asomaría a medias por la rendija.
  const sinLetra = averiado || (suelos > 1 && !seDesmonta);
  const redondo = (id: string, radio: number, desde: number, alto: number, tono: number): Solido => ({
    id,
    pieza: PIEZA,
    forma: 'cilindro',
    en: [x, y + desde, z],
    mide: [2 * radio, alto, 2 * radio],
    material: 'oxido',
    tono: tono + oscuro,
    turno: 0,
  });
  const guardados = SEGMENTOS.flatMap((nombre) => {
    const pagina = donde[nombre];
    return enElTambor(pagina) ? [{ nombre, cual: pagina.cual }] : [];
  });
  const libres = Array.from({ length: POR_VUELTA }, (_, i) => i + 1).filter(
    (cual) => !DE_OTROS.some((uno) => uno === cual) && !guardados.some((uno) => uno.cual === cual),
  );
  const [cabezaX, cabezaZ] = enElBorde(OCUPADA + 0.2, CABEZA);
  return [
    redondo('tambor-base', DE_LA_TAPA, 0, TAPA, -0.15),
    redondo('tambor', RADIO, TAPA, ALTO - 2 * TAPA, 0),
    redondo('tambor-tapa', DE_LA_TAPA, ALTO - TAPA, TAPA, 0.1),
    ...DE_OTROS.map((cual): Solido => ({
      id: `pagina-${String(cual)}`,
      pieza: PIEZA,
      forma: 'hoja',
      en: [x, y + ALZA, z],
      hoja: TROZO,
      grosor: PAGINA,
      giro: [0, gradosDe(cual, llega), 0],
      material: 'cobre',
      tono: averiado ? -0.6 : -0.1,
      turno: 0,
    })),
    ...guardados.map(({ nombre, cual }) => {
      const grados = gradosDe(cual, llega);
      return taco(
        `segmento-${nombre}`,
        eje,
        { grados, radio: OCUPADA + 0.04, material: 'cobre', tono: 0.35 },
        sinLetra || deLado(grados) ? [] : conNombre(nombre, cual),
      );
    }),
    ...libres.map((cual) => {
      const grados = gradosDe(cual, llega);
      return taco(
        `pagina-${String(cual)}`,
        eje,
        { grados, radio: LIBRE, material: 'carton', tono: averiado ? -0.4 : 0.2 },
        sinLetra || deLado(grados) ? [] : [numero(cual)],
      );
    }),
    // Llega hasta la mitad de una página, para que se siga leyendo el número de la que acaba de pasar.
    caja('cabeza', PIEZA, [x + cabezaX, y, z + cabezaZ], [0.18, ALZA + PAGINA / 2, 0.3], 'aluminio', {
      giro: [0, CABEZA, 0],
      turno: 0,
    }),
  ];
}
