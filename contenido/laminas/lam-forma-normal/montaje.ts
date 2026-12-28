/**
 * Una condición que se abre. Los conceptos son cajas de cartón, y lo que lleva cada una sale en el escalón de más abajo.
 * Cuando ya no se puede abrir más queda un taco, que es un átomo. Cada uno es de un color: cobre, gris claro y verde.
 *
 * Delante están las dos maneras de cumplir `Corto`, cada una en su bandeja y con los mismos tacos. En medio, la plantilla de
 * `Entero`, que tiene un solo hueco y es para el de cobre. En una de las bandejas no hay ninguno.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas, Tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly mira?: string;
  /** Hasta dónde se ha abierto: solo el nombre, sus dos partes, las partes de la primera… y así hasta que no quedan. */
  readonly abierto: 0 | 1 | 2 | 3 | 4 | 5;
  /** Cuántas maneras de cumplirlo se han sacado ya. */
  readonly maneras: 0 | 1 | 2;
  /** Si el hueco de la plantilla tiene puesto el taco de la primera bandeja. */
  readonly lleno?: boolean;
  readonly respuestas: 0 | 1 | 2;
}
const [NOMBRE, SUS_PARTES, PARADO, OTRO_CONCEPTO, SIN_ENTERO, SIN_NOMBRES] = [0, 1, 2, 3, 4, 5] as const;

const ANTES = { maneras: 0, respuestas: 0 } as const;
export const REPOSO: Estado = { abierto: SIN_NOMBRES, maneras: 2, respuestas: 2 };
export const estadoDelPaso = pasosDe<Estado>({
  'desmontar-corto': [
    { mira: 'corto', abierto: NOMBRE, ...ANTES },
    { mira: 'y', abierto: SUS_PARTES, ...ANTES },
    { mira: 'tamano', abierto: PARADO, ...ANTES },
    { mira: 'numero', abierto: PARADO, ...ANTES },
    { mira: 'o', abierto: OTRO_CONCEPTO, ...ANTES },
    { mira: 'entero', abierto: SIN_ENTERO, ...ANTES },
    { mira: 'coma', abierto: SIN_NOMBRES, ...ANTES },
  ],
  'comparar-con-entero': [
    { mira: 'primera', abierto: SIN_NOMBRES, maneras: 1, respuestas: 0 },
    { mira: 'rival', abierto: SIN_NOMBRES, maneras: 1, respuestas: 1, lleno: true },
    { mira: 'segunda', abierto: SIN_NOMBRES, maneras: 2, respuestas: 1 },
    { mira: 'rival', abierto: SIN_NOMBRES, maneras: 2, respuestas: 2 },
  ],
}) satisfies EstadoDelPaso<Estado>;

const luzSi = (cierto: boolean, cuanta = 1): number => (cierto ? cuanta : 0);
/** Un poco más de lo que ocupa un nombre de código, con el aire de los lados. */
const loQueOcupa = (texto: string, cuerpo: number): number => texto.length * 0.52 * cuerpo + 1;
const APARTE: Mas = { aparte: [0, 1.2, 0], turno: 0.2 };
const HUELLA = 0.06;

type Placa = Omit<Tarjeta, 'ancho' | 'fondo'> & { readonly mide: readonly [ancho: number, fondo: number] };
/** Una tarjeta que mide lo que se le dice, aunque la letra quede justa. */
function placa(
  id: string,
  pieza: string,
  en: V3,
  { mide: [ancho, fondo], grosor = 0.3, material = 'papel', ...que }: Placa,
  luz = 0,
): Solido {
  const { impresos = [] } = tarjeta(id, pieza, en, que);
  return caja(id, pieza, en, [ancho, grosor, fondo], material, { ...APARTE, luz, impresos });
}

/** Una pieza en su sitio, o la huella que deja mientras no está. */
const pone = (esta: boolean, id: string, pieza: string, en: V3, que: Placa, luz = 0): Solido =>
  esta
    ? placa(id, pieza, en, que, luz)
    : caja(id, pieza, en, [que.mide[0], HUELLA, que.mide[1]], 'carton', { tono: -0.1 });

/* Los átomos ---------------------------------------------------------------------------------------- */

type Atomo = 'entero' | 'coma' | 'tamano';
interface Taco {
  readonly texto: string;
  readonly cuerpo: number;
  readonly material: Material;
}
const TACOS: Readonly<Record<Atomo, Taco>> = {
  entero: { texto: 'is_integral_v<T>', cuerpo: 1.5, material: 'cobre' },
  coma: { texto: 'is_floating_point_v<T>', cuerpo: 1.42, material: 'oxido' },
  tamano: { texto: 'sizeof(T) <= 4', cuerpo: 1.5, material: 'laca' },
};
const anchoDe = (cual: Atomo): number => loQueOcupa(TACOS[cual].texto, TACOS[cual].cuerpo);
const TACO = { fondo: 2.3, alto: 0.9 } as const;

const taco = (cual: Atomo): Placa => ({
  renglones: [TACOS[cual].texto],
  cuerpo: TACOS[cual].cuerpo,
  mide: [anchoDe(cual), TACO.fondo],
  grosor: TACO.alto,
  material: TACOS[cual].material,
});

/* La cascada ------------------------------------------------------------------------------------------ */

const SUELO = 0.4;
/** Cada escalón, con lo que mide de fondo y de alto. Lo que sale de una caja va en el siguiente. */
const ESCALONES = [
  { z: -11.1, fondo: 3.3, alto: 1.9 },
  { z: -7.5, fondo: 3.3, alto: 1.2 },
  { z: -3, fondo: 5.1, alto: 0.5 },
] as const;
const UNION = 2.9;
const JUNTA = 0.15;

/** De izquierda a derecha en el último: el átomo de `Entero`, el `||` y el de `ConComa`. */
const X = (() => {
  const entero = -17.6 + anchoDe('entero') / 2;
  const o = entero + anchoDe('entero') / 2 + JUNTA + UNION / 2;
  const coma = o + UNION / 2 + JUNTA + anchoDe('coma') / 2;
  const mideNumero = 11.4;
  const y = o + mideNumero / 2 + JUNTA + UNION / 2;
  const tamano = y + UNION / 2 + JUNTA + anchoDe('tamano') / 2;
  return { entero, o, coma, mideNumero, y, tamano };
})();
const [IZQUIERDA, DERECHA] = [-18.2, X.tamano + anchoDe('tamano') / 2 + 0.6];

function cascada({ mira, abierto, maneras }: Estado): readonly Solido[] {
  const [arriba, medio, abajo] = ESCALONES;
  const ancho = DERECHA - IZQUIERDA;
  const centro = (DERECHA + IZQUIERDA) / 2;
  const luz = (cual: string): number => luzSi(mira === cual);
  /** Los que están en la bandeja de la que se habla se notan también aquí. */
  const seUsa = (cual: Atomo): number =>
    luzSi(
      (mira === 'primera' && cual !== 'coma') || (mira === 'segunda' && maneras === 2 && cual !== 'entero'),
      0.45,
    );
  const [hayPartes, hayMas] = [abierto >= SUS_PARTES, abierto >= OTRO_CONCEPTO];
  const enElMedio = SUELO + medio.alto;
  const enElUltimo = SUELO + abajo.alto;
  const union = (id: 'y' | 'o', texto: string, en: V3, esta: boolean): Solido =>
    pone(
      esta,
      id,
      id,
      en,
      { renglones: [texto], cuerpo: 1.6, mide: [UNION, 2.3], grosor: 0.6, material: 'resina' },
      luz(id),
    );
  /** Cerrada, la caja con el nombre. Abierta, el taco que tenía dentro y delante la tapa. */
  const conTapa = (
    cual: 'entero' | 'coma',
    nombre: string,
    x: number,
    esAtomo: boolean,
  ): readonly Solido[] => [
    pone(
      hayMas,
      cual,
      cual,
      [x, enElUltimo, abajo.z - 0.95],
      esAtomo
        ? taco(cual)
        : {
            renglones: [nombre],
            cuerpo: 1.5,
            mide: [anchoDe(cual), TACO.fondo],
            grosor: 1.2,
            material: 'carton',
          },
      Math.max(luz(cual), seUsa(cual)),
    ),
    pone(
      hayMas && esAtomo,
      `tapa-${cual}`,
      cual,
      [x, enElUltimo, abajo.z + 1.5],
      { renglones: [nombre], cuerpo: 1.35, mide: [8.6, 1.7], grosor: 0.25, material: 'carton' },
      0,
    ),
  ];
  return [
    ...ESCALONES.map(({ z, fondo, alto }, i) =>
      caja(`escalon-${String(i)}`, null, [centro, 0, z], [ancho, SUELO + alto, fondo], 'carton', {
        tono: 0.12 * i,
      }),
    ),
    pone(
      true,
      'corto',
      'corto',
      [X.y, SUELO + arriba.alto, arriba.z],
      { renglones: ['Corto<T>'], cuerpo: 1.7, mide: [11.4, 2.5], grosor: 1.2, material: 'carton' },
      luz('corto'),
    ),
    pone(
      hayPartes,
      'numero',
      'numero',
      [X.o, enElMedio, medio.z],
      { renglones: ['Numero<T>'], cuerpo: 1.6, mide: [X.mideNumero, 2.4], grosor: 1.2, material: 'carton' },
      luz('numero'),
    ),
    union('y', '&&', [X.y, enElMedio, medio.z], hayPartes),
    pone(
      hayPartes,
      'tamano',
      'tamano',
      [X.tamano, enElMedio, medio.z],
      // Hasta que se mira no se sabe si se puede abrir.
      abierto >= PARADO ? taco('tamano') : { ...taco('tamano'), material: 'papel', grosor: 0.6 },
      Math.max(luz('tamano'), seUsa('tamano')),
    ),
    union('o', '||', [X.o, enElUltimo, abajo.z - 0.95], hayMas),
    ...conTapa('entero', 'Entero<T>', X.entero, abierto >= SIN_ENTERO),
    ...conTapa('coma', 'ConComa<T>', X.coma, abierto >= SIN_NOMBRES),
    ...flecha(
      'se-abre-corto',
      'y',
      [X.y, SUELO + arriba.alto + 0.8, arriba.z + 1.25],
      [X.y, enElMedio + 0.7, medio.z - 0.95],
      { radio: 0.16, arco: 0.5, tendida: hayPartes },
      { ...APARTE, luz: luz('y') },
    ),
    ...flecha(
      'se-abre-numero',
      'o',
      [X.o, enElMedio + 0.8, medio.z + 1.2],
      [X.o, enElUltimo + 0.7, abajo.z - 1.9],
      { radio: 0.16, arco: 0.5, tendida: hayMas },
      { ...APARTE, luz: luz('o') },
    ),
  ];
}

/* Las dos maneras, y la plantilla ------------------------------------------------------------------------ */

const DELANTE = { atomo: 3.3, tamano: 5.9, rotulo: 8.4 } as const;
const BANDEJA = 0.35;
const MANERAS = [
  { id: 'primera', atomo: 'entero', x: -19.9, ancho: 15, rotulo: 'entero y corto' },
  { id: 'segunda', atomo: 'coma', x: 18.1, ancho: 18.6, rotulo: 'con coma y corto' },
] as const;
const PLANTILLA = { x: -1.8, ancho: 14.8 } as const;

function maneras({ mira, maneras: hechas }: Estado): readonly Solido[] {
  return MANERAS.flatMap(({ id, atomo, x, ancho, rotulo }, i) => {
    const esta = hechas > i;
    const luz = luzSi(mira === id);
    const encima = SUELO + BANDEJA;
    return [
      caja(
        `bandeja-${id}`,
        id,
        [x, SUELO, (DELANTE.atomo + DELANTE.tamano) / 2],
        [ancho, esta ? BANDEJA : HUELLA, 5.7],
        esta ? 'resina' : 'carton',
        { ...APARTE, tono: esta ? 0 : -0.1 },
      ),
      ...(esta
        ? [
            placa(`${id}-${atomo}`, id, [x, encima, DELANTE.atomo], taco(atomo), luz),
            placa(`${id}-tamano`, id, [x, encima, DELANTE.tamano], taco('tamano'), luz),
          ]
        : []),
      pone(
        esta,
        `rotulo-${id}`,
        id,
        [x, SUELO, DELANTE.rotulo],
        { renglones: [rotulo], cuerpo: 1.4, mide: [ancho, 1.9], grosor: 0.3, letra: 'interfaz' },
        luz * 0.3,
      ),
    ];
  });
}

function plantilla({ mira, maneras: hechas, lleno = false, respuestas }: Estado): readonly Solido[] {
  const { x, ancho } = PLANTILLA;
  const esta = hechas > 0;
  const luz = luzSi(mira === 'rival');
  const hueco = anchoDe('entero') + 0.5;
  const enElHueco: V3 = [x, SUELO + BANDEJA, DELANTE.atomo];
  /** Lo que se contesta al mirar cada bandeja, entre ella y la plantilla. */
  const contesta = (
    id: string,
    texto: string,
    suX: number,
    ya: boolean,
    material: Material,
    brilla: number,
  ): Solido =>
    pone(
      ya,
      id,
      'rival',
      [suX, SUELO, DELANTE.tamano],
      { renglones: [texto], cuerpo: 1.45, mide: [2.7, 2.1], grosor: 0.5, material, letra: 'interfaz' },
      brilla,
    );
  const [bordePrimera, bordeSegunda] = [
    MANERAS[0].x + MANERAS[0].ancho / 2,
    MANERAS[1].x - MANERAS[1].ancho / 2,
  ];
  return [
    pone(
      esta,
      'plantilla',
      'rival',
      [x, SUELO, DELANTE.tamano + 0.45],
      { renglones: ['Entero<T>'], cuerpo: 1.55, mide: [ancho, 2.4], grosor: 0.7, material: 'carton' },
      luz * 0.4,
    ),
    caja(
      'marco',
      'rival',
      [x, SUELO, DELANTE.atomo],
      [ancho, esta ? BANDEJA : HUELLA, 3.5],
      esta ? 'cobre' : 'carton',
      { ...APARTE, tono: esta ? 0 : -0.1 },
    ),
    ...(esta
      ? [
          lleno
            ? placa('hueco', 'rival', enElHueco, taco('entero'), luz)
            : placa(
                'hueco',
                'rival',
                enElHueco,
                {
                  renglones: [TACOS.entero.texto],
                  cuerpo: 1.5,
                  mide: [hueco, 2.1],
                  grosor: 0.1,
                  material: 'resina',
                },
                luz * 0.5,
              ),
        ]
      : []),
    ...flecha(
      'lo-tiene',
      'rival',
      [bordePrimera - 0.6, SUELO + BANDEJA + TACO.alto, DELANTE.atomo],
      [x - ancho / 2 + 0.4, SUELO + BANDEJA + 0.5, DELANTE.atomo],
      { radio: 0.17, arco: 0.9, tendida: respuestas > 0 },
      { ...APARTE, luz: luzSi(mira === 'rival' && lleno) },
    ),
    contesta(
      'si',
      'sí',
      (bordePrimera + x - ancho / 2) / 2,
      respuestas > 0,
      'cobre',
      luzSi(mira === 'rival' && lleno),
    ),
    contesta(
      'no',
      'no',
      (x + ancho / 2 + bordeSegunda) / 2,
      respuestas > 1,
      'papel',
      luzSi(mira === 'rival' && !lleno),
    ),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [0, 0, DELANTE.tamano - 0.4], [56, SUELO, 8.9], 'carton', { tono: 0.15 }),
  ...cascada(estado),
  ...maneras(estado),
  ...plantilla(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
