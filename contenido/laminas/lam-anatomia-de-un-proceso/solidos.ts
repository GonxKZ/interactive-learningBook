/**
 * Las medidas del dibujo y los papeles con los que se monta.
 *
 * Detrás, sobre un escalón, lo que un programa toca por su cuenta. Delante, sobre el oro, lo que apunta el núcleo. A la
 * izquierda está `hola`, el proceso 6. A la derecha, el sitio de su hijo, el 7. En la columna de en medio, lo que usan los
 * dos: el procesador, la terminal, el archivo abierto y, ya fuera del oro, el archivo.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Pieza = string | null;

/* ---- Alturas ---- */

/** La cara de arriba del escalón en el que está la memoria. */
export const ESCALON = 2.6;
export const ORO = 0.25;
/** Lo que miden de alto los papeles de la ficha, uno encima de otro: el tablero, la tarjeta y lo que lleva encima. */
export const GRUESO = 0.35;
export const EN_EL_TABLERO = ORO + GRUESO;
export const EN_LA_TARJETA = EN_EL_TABLERO + GRUESO;

/* ---- Lo que se aparta cada cosa ---- */

/** Lo que está unido por un hilo sube lo mismo, para que ninguno se suelte. */
const VUELO = 3.2;
export const JUNTO: V3 = [0, VUELO, 0];
/** Lo que va encima de otra cosa sube un poco más que ella. */
export const ENCIMA: V3 = [0, VUELO + 0.7, 0];
export const TABLERO: V3 = [0, 1, 0];
export const EN_SU_SITIO: V3 = [0, 0, 0];

/* ---- Letra ---- */

export const rotulo = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'],
  tinta: Impreso['tinta'] = 'tinta',
): Impreso => ({ texto, en, cuerpo, tinta, letra: 'interfaz' });
export const codigo = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'] = [0, 0],
  tinta: Impreso['tinta'] = 'tinta',
): Impreso => ({ texto, en, cuerpo, tinta, letra: 'codigo' });

/** Lo que ocupa a lo ancho una letra de código, en veces su cuerpo. Los puntos suspensivos ocupan dos. */
const DE_CODIGO = 0.43;
export const anchoDelCodigo = (texto: string, cuerpo: number): number =>
  Array.from(texto.replaceAll('…', '..')).length * DE_CODIGO * cuerpo;
/** El cuerpo más grande, sin pasar de `mayor`, con el que un texto cabe en ese ancho. */
export const paraQueQuepa = (texto: string, ancho: number, mayor: number): number =>
  Math.min(mayor, ancho / anchoDelCodigo(texto, 1));

/* ---- Formas ---- */

const redondo =
  (forma: 'cilindro' | 'esfera') =>
  (id: string, pieza: Pieza, en: V3, mide: V3, material: Material, mas: Mas = {}): Solido => ({
    id,
    ...(pieza !== null && { pieza }),
    forma,
    en,
    mide,
    material,
    ...mas,
  });
export const cilindro = redondo('cilindro');
export const esfera = redondo('esfera');

const PARED = 0.18;
/** Un cajón sin tapa: el fondo y sus cuatro paredes. */
export function cajon(
  id: string,
  pieza: Pieza,
  [x, y, z]: V3,
  [ancho, alto, fondo]: V3,
  material: Material,
  mas: Mas = {},
): readonly Solido[] {
  const [alLado, alFondo] = [(ancho - PARED) / 2, (fondo - PARED) / 2];
  const pared = (cual: string, en: V3, mide: V3): Solido =>
    caja(`${cual}-${id}`, pieza, en, mide, material, mas);
  return [
    caja(id, pieza, [x, y, z], [ancho, 0.12, fondo], material, mas),
    pared('detras', [x, y, z - alFondo], [ancho, alto, PARED]),
    pared('izquierda', [x - alLado, y, z], [PARED, alto, fondo - 2 * PARED]),
    pared('derecha', [x + alLado, y, z], [PARED, alto, fondo - 2 * PARED]),
    pared('delante', [x, y, z + alFondo], [ancho, alto, PARED]),
  ];
}

/** Un papelito que se pone y se quita encima de una tarjeta. */
export const papelito = (
  id: string,
  pieza: Pieza,
  en: V3,
  [ancho, fondo]: readonly [ancho: number, fondo: number],
  impresos: readonly Impreso[],
  mas: Mas = {},
): Solido =>
  caja(id, pieza, en, [ancho, 0.28, fondo], 'papel', {
    tono: 0.35,
    aparte: ENCIMA,
    turno: 0.3,
    impresos,
    ...mas,
  });

const PUNTO = 0.02;
/**
 * Lo que todavía no está, o ya no: tan pequeño que no se ve, sin letrero y sin ser de ninguna pieza. Espera dentro de lo
 * que lo va a tener, y de ahí sale.
 */
export function guardado(uno: Solido, donde: V3 = uno.en): Solido {
  const { pieza: _, ...resto } = uno;
  const comun = { ...resto, en: donde, impresos: [], luz: 0, aparte: EN_SU_SITIO } as const;
  if (comun.forma === 'hilo')
    return { ...comun, hasta: [donde[0], donde[1] + PUNTO, donde[2]], radio: PUNTO / 2, arco: 0 };
  if (comun.forma === 'nube' || comun.forma === 'hoja') return comun;
  const mide: V3 = [PUNTO, PUNTO, PUNTO];
  return comun.copias === undefined
    ? { ...comun, mide }
    : { ...comun, mide, copias: { ...comun.copias, paso: EN_SU_SITIO } };
}
export const siEsta = (esta: boolean, uno: Solido, donde?: V3): Solido => (esta ? uno : guardado(uno, donde));

const estaGuardado = (uno: Solido): boolean =>
  uno.forma === 'hilo' ? uno.radio < PUNTO : 'mide' in uno && uno.mide[0] === PUNTO;

/**
 * Baja lo guardado hasta meterlo en la base que tenga debajo, que es lo único que no se mueve al separar las piezas. Fuera
 * de ella se vería como una mota encima de una tarjeta.
 */
export function esconder(solidos: readonly Solido[]): readonly Solido[] {
  const bases = solidos.flatMap((uno) =>
    uno.forma === 'caja' && uno.aparte === undefined && uno.giro === undefined && uno.mide[1] >= ORO
      ? [{ en: uno.en, mide: uno.mide }]
      : [],
  );
  return solidos.map((uno) => {
    if (!estaGuardado(uno)) return uno;
    const [x, , z] = uno.en;
    const debajo = bases.filter(
      ({ en, mide }) => Math.abs(x - en[0]) < mide[0] / 2 && Math.abs(z - en[2]) < mide[2] / 2,
    );
    if (debajo.length === 0) return uno;
    // Si hay una base encima de otra, dentro de la de más arriba.
    const y = Math.max(...debajo.map(({ en, mide }) => en[1] + mide[1] / 2));
    return uno.forma === 'hilo'
      ? { ...uno, en: [x, y, z], hasta: [x, y + PUNTO, z] }
      : { ...uno, en: [x, y, z] };
  });
}

/* ---- Hilos ---- */

type DeHilo = Pick<Mas, 'luz' | 'aparte' | 'turno' | 'tono'> & {
  readonly radio?: number;
  readonly arco?: number;
};
export const hilo = (id: string, pieza: Pieza, en: V3, hasta: V3, mas: DeHilo = {}): Solido => ({
  id,
  ...(pieza !== null && { pieza }),
  forma: 'hilo',
  en,
  hasta,
  radio: 0.1,
  arco: 0.4,
  material: 'cobre',
  aparte: JUNTO,
  turno: 0.4,
  ...mas,
});

/** Un hilo que dobla en cada punto, para rodear lo que lleva letra. Tiene siempre los mismos tramos, se vea o no. */
export function conCodos(
  id: string,
  pieza: Pieza,
  puntos: readonly V3[],
  tramos: number,
  mas: DeHilo & { readonly punta?: boolean } = {},
): readonly Solido[] {
  const { punta = true, ...de } = mas;
  const radio = de.radio ?? 0.09;
  const [x, y, z] = puntos.at(-1) ?? [0, 0, 0];
  const comun = { ...de, radio, arco: 0 };
  const bola = radio * 4;
  return [
    ...Array.from({ length: tramos }, (_, i): Solido => {
      const [desde, hasta] = [puntos[i], puntos[i + 1]];
      return desde === undefined || hasta === undefined
        ? guardado(hilo(`${id}-${String(i)}`, pieza, [x, y, z], [x, y, z], comun))
        : hilo(`${id}-${String(i)}`, pieza, desde, hasta, comun);
    }),
    ...(punta
      ? [
          siEsta(
            puntos.length > 0,
            esfera(`${id}-punta`, pieza, [x, y - bola / 2, z], [bola, bola, bola], 'cobre', {
              aparte: JUNTO,
              turno: 0.4,
              luz: de.luz ?? 0,
            }),
          ),
        ]
      : []),
  ];
}
