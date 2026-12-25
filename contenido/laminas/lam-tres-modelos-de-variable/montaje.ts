/**
 * El mismo programa en C, en Java y en Python, tal como acaba. Una variable es una caja verde, un objeto es una bandeja
 * gris y un nombre de Python, una etiqueta con su cordel.
 *
 * En C los números están dentro de la caja. En Java, en la caja de `p` hay un cordel que lleva al objeto, y en la de `n`,
 * el número. En Python no hay cajas: se atan los cuatro nombres y también los dos campos. Son los tres programas de
 * `ejemplos/nombres-en-python/tres-modelos`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, type Mas, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Solo hay `p`, ya hay `q` o ya se ha escrito el 9. */
type Fase = 'empieza' | 'copia' | 'final';

export interface Estado {
  readonly c: Fase;
  readonly java: Fase;
  /** Entre la copia y el final, el campo `x` ha soltado el 0 y aún no se ha atado al 9. */
  readonly python: Fase | 'suelta';
  /** A qué está atado `m`, en Python. */
  readonly m: 'nada' | 'cinco' | 'seis';
  readonly mira?: string;
}

export const REPOSO: Estado = { c: 'final', java: 'final', python: 'final', m: 'seis' };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'dos-particulas': [
    { ...REPOSO, c: 'empieza', mira: 'p-c' },
    { ...REPOSO, c: 'copia', mira: 'q-c' },
    { ...REPOSO, mira: 'q-c' },
  ],
  'una-en-java': [
    { ...REPOSO, java: 'empieza', mira: 'p-java' },
    { ...REPOSO, java: 'copia', mira: 'q-java' },
    { ...REPOSO, mira: 'objeto-java' },
  ],
  'una-en-python': [
    { ...REPOSO, python: 'empieza', mira: 'p-python' },
    { ...REPOSO, python: 'empieza', mira: 'objeto-python' },
    { ...REPOSO, python: 'copia', mira: 'q-python' },
    { ...REPOSO, python: 'suelta', mira: 'objeto-python' },
    { ...REPOSO, mira: 'nueve' },
  ],
  'un-numero-en-python': [
    { ...REPOSO, m: 'nada', mira: 'n-python' },
    { ...REPOSO, m: 'cinco', mira: 'cinco' },
    { ...REPOSO, mira: 'm-python' },
    { ...REPOSO, mira: 'seis' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const FONDO = 2.8;
const Z = { rotulo: -6.7, p: -3.7, q: -0.1, numeros: 4.5 } as const;
/** Todo lo que está atado se levanta a la vez, con sus cordeles. */
const SUBE: Mas = { aparte: [0, 0.6, 0], turno: 0.4 };
const GRIS = -0.7;

const tablero = (
  id: string,
  dice: string,
  [x0, x1]: readonly [number, number],
  ancho: number,
): readonly Solido[] => [
  caja(`${id}-tablero`, id, [(x0 + x1) / 2, 0, -0.35], [x1 - x0, SUELO, 14.7], 'carton'),
  caja(`${id}-rotulo`, id, [x0 + 0.4 + ancho / 2, SUELO, Z.rotulo], [ancho, 0.35, 1.7], 'resina', {
    impresos: [letra(dice, 1.2, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
  }),
];

const LENGUETA = 1.5;
const PARED = 0.22;

/** Una caja con su nombre a la izquierda. Mientras no se declara, solo está su sitio. */
function variable(
  id: string,
  dice: string,
  [x0, z]: readonly [x0: number, z: number],
  ancho: number,
  { esta = true, mira }: { readonly esta?: boolean; readonly mira: string | undefined },
): readonly Solido[] {
  const x = x0 + LENGUETA + ancho / 2;
  const luz = mira === id ? 1 : 0;
  const alto = esta ? 0.9 : 0.03;
  const pared = (cual: string, en: readonly [number, number], mide: readonly [number, number]): Solido =>
    caja(`${id}-${cual}`, id, [en[0], SUELO, en[1]], [mide[0], alto, mide[1]], 'laca', { luz: luz * 0.6 });
  return [
    caja(`${id}-nombre`, id, [x0 + LENGUETA / 2, SUELO, z], [LENGUETA, esta ? 0.45 : 0.03, FONDO], 'papel', {
      tono: esta ? 0 : -0.3,
      impresos: esta ? [letra(dice, 1.4, [-0.14, 0])] : [],
      luz,
    }),
    caja(`${id}-fondo`, id, [x, SUELO, z], [ancho, 0.02, FONDO], 'laca'),
    pared('detras', [x, z - FONDO / 2 + PARED / 2], [ancho, PARED]),
    pared('delante', [x, z + FONDO / 2 - PARED / 2], [ancho, PARED]),
    pared('izquierda', [x - ancho / 2 + PARED / 2, z], [PARED, FONDO - 2 * PARED]),
    pared('derecha', [x + ancho / 2 - PARED / 2, z], [PARED, FONDO - 2 * PARED]),
  ];
}

const FICHA = { ancho: 2.75, alto: 0.6, fondo: 2.2 } as const;

/** Un valor escrito en una ficha. */
const valor = (
  id: string,
  pieza: string,
  en: V3,
  dice: string,
  luz: number,
  ancho: number = FICHA.ancho,
): Solido =>
  caja(id, pieza, en, [ancho, FICHA.alto, FICHA.fondo], 'papel', {
    impresos: [letra(dice, 1.2)],
    luz,
    aparte: [0, 0.7, 0],
    turno: 0.5,
  });

/** Las cajas de `n` y de `m`, que en C y en Java son iguales: el número está dentro. */
function losNumeros(lengua: 'c' | 'java', x0: number, mira: string | undefined): readonly Solido[] {
  const ANCHO = 2.3;
  return (['n', 'm'] as const).flatMap((nombre, i) => {
    const id = `${nombre}-${lengua}`;
    const desde = x0 + i * (LENGUETA + ANCHO + 0.35);
    return [
      ...variable(id, nombre, [desde, Z.numeros], ANCHO, { mira }),
      valor(
        `${id}-valor`,
        id,
        [desde + LENGUETA + ANCHO / 2, SUELO + 0.02, Z.numeros],
        nombre === 'n' ? '5' : '6',
        0,
        1.7,
      ),
    ];
  });
}

const X_C = -15.65;

function enC({ c: fase, mira }: Estado): readonly Solido[] {
  const ancho = 6.3;
  const enX = (campo: 0 | 1): number => X_C + LENGUETA + ancho / 2 + (campo - 0.5) * (FICHA.ancho + 0.1);
  const y = SUELO + 0.02;
  const hayQ = fase !== 'empieza';
  /** Los dos números de `q` salen de los de `p`. Hasta entonces están metidos en ellos. */
  const deQ = (campo: 0 | 1, dice: string): Solido => ({
    ...valor(`q-c-${String(campo)}`, 'q-c', [enX(campo), y, hayQ ? Z.q : Z.p], dice, mira === 'q-c' ? 1 : 0),
    ...(!hayQ && { mide: [1, 0.3, 1] as const, impresos: [] }),
  });
  return [
    ...tablero('c', 'C', [-16, -7.5], 2),
    ...variable('p-c', 'p', [X_C, Z.p], ancho, { mira }),
    valor('p-c-0', 'p-c', [enX(0), y, Z.p], 'x 0', mira === 'p-c' ? 1 : 0),
    valor('p-c-1', 'p-c', [enX(1), y, Z.p], 'v 3', mira === 'p-c' ? 1 : 0),
    ...variable('q-c', 'q', [X_C, Z.q], ancho, { esta: hayQ, mira }),
    deQ(0, fase === 'final' ? 'x 9' : 'x 0'),
    deQ(1, 'v 3'),
    ...losNumeros('c', X_C, mira),
  ];
}

const X_JAVA = -6.75;

/** De dónde sale un cordel. */
const nudo = (id: string, pieza: string, en: V3, esta: boolean, mas: Mas = {}): Solido => ({
  id,
  pieza,
  forma: 'cilindro',
  en,
  mide: esta ? [0.9, 0.3, 0.9] : [0.9, 0.02, 0.9],
  material: 'cobre',
  ...mas,
});

function enJava({ java: fase, mira }: Estado): readonly Solido[] {
  const ancho = 2.3;
  const x = X_JAVA + LENGUETA + ancho / 2;
  const objeto = { x: 0.3, z: (Z.p + Z.q) / 2, ancho: 3.4, fondo: 5.6 } as const;
  const borde = objeto.x - objeto.ancho / 2 + 0.2;
  const cordel = (cual: 'p' | 'q', hay: boolean): readonly Solido[] => {
    const id = `${cual}-java`;
    const luz = mira === id || (mira === 'objeto-java' && cual === 'q') ? 1 : 0.15;
    return [
      ...variable(id, cual, [X_JAVA, Z[cual]], ancho, { esta: hay, mira }),
      nudo(`${id}-nudo`, id, [x, SUELO + 0.02, Z[cual]], hay, { luz: hay ? luz : 0 }),
      ...flecha(
        `${id}-cordel`,
        id,
        [x, SUELO + 0.3, Z[cual]],
        [borde, SUELO + 0.5, objeto.z + (cual === 'p' ? -0.75 : 0.75)],
        { tendida: hay, arco: 1.1, radio: 0.13 },
        { luz: hay ? luz : 0 },
      ),
    ];
  };
  const luz = mira === 'objeto-java' ? 1 : 0;
  const campo = (cual: 'x' | 'v', dice: string, lado: -1 | 1): Solido =>
    valor(
      `objeto-java-${cual}`,
      'objeto-java',
      [objeto.x + 0.1, SUELO + 0.5, objeto.z + lado * 1.25],
      dice,
      cual === 'x' ? luz : 0,
    );
  return [
    ...tablero('java', 'Java', [-7.1, 2.4], 4.4),
    ...cordel('p', true),
    ...cordel('q', fase !== 'empieza'),
    caja(
      'objeto-java',
      'objeto-java',
      [objeto.x, SUELO, objeto.z],
      [objeto.ancho, 0.5, objeto.fondo],
      'oxido',
      { tono: GRIS, luz: luz * 0.4 },
    ),
    campo('x', fase === 'final' ? 'x 9' : 'x 0', -1),
    campo('v', 'v 3', 1),
    ...losNumeros('java', X_JAVA, mira),
  ];
}

/** Los nombres, a la izquierda, y los enteros, a la derecha. */
const NOMBRES = { x: 4.65, ancho: 2.9, nudo: 5.55, p: -4, q: -1, n: 2.7, m: 5.4 } as const;
const ENTEROS = { x: 13.6, ancho: 4, cero: -6.3, nueve: -3.7, tres: -1, cinco: 2.7, seis: 5.4 } as const;
const BANDEJA = { x: 9, z: -2.5, ancho: 3, fondo: 5.2 } as const;
const BORDE_DEL_ENTERO = ENTEROS.x - ENTEROS.ancho / 2 + 0.25;

/** Una etiqueta con su nudo, y el cordel que lleva al objeto. */
function nombre(
  cual: 'p' | 'q' | 'n' | 'm',
  a: V3,
  { ata, luz, arco = 0.9 }: { readonly ata: boolean; readonly luz: number; readonly arco?: number },
): readonly Solido[] {
  const id = `${cual}-python`;
  const z = NOMBRES[cual];
  return [
    caja(`${id}-etiqueta`, id, [NOMBRES.x, SUELO, z], [NOMBRES.ancho, ata ? 0.25 : 0.03, 2], 'papel', {
      tono: ata ? 0 : -0.3,
      impresos: ata ? [letra(cual, 1.4, [-0.45, 0])] : [],
      luz,
      ...(ata && SUBE),
    }),
    nudo(`${id}-nudo`, id, [NOMBRES.nudo, SUELO + (ata ? 0.25 : 0), z], ata, {
      luz: ata ? Math.max(luz, 0.15) : 0,
      ...(ata && SUBE),
    }),
    ...flecha(
      `${id}-cordel`,
      id,
      [NOMBRES.nudo, SUELO + 0.45, z],
      a,
      { tendida: ata, arco, radio: 0.13 },
      { luz: ata ? Math.max(luz, 0.15) : 0, ...(ata && SUBE) },
    ),
  ];
}

const ALTO_DEL_ENTERO = 0.8;

function entero(
  id: string,
  pieza: string,
  z: number,
  dice: string,
  { luz = 0, esta = true, suelto = false }: { luz?: number; esta?: boolean; suelto?: boolean } = {},
): Solido {
  return caja(
    id,
    pieza,
    [ENTEROS.x, SUELO, z],
    [ENTEROS.ancho, esta ? ALTO_DEL_ENTERO : 0.03, 2.1],
    esta ? 'oxido' : 'carton',
    {
      tono: esta ? (suelto ? -0.35 : GRIS) : -0.3,
      // Un poco a la derecha, que por la izquierda entran los cordeles.
      impresos: esta ? [letra(dice, 1.1, [0.2, 0])] : [],
      luz,
      ...(esta && SUBE),
    },
  );
}

/** Un campo de la partícula, que en Python también es un nombre atado a un objeto. */
function campo(cual: 'x' | 'v', a: V3, { ata, luz }: { ata: boolean; luz: number }): readonly Solido[] {
  const z = BANDEJA.z + (cual === 'x' ? -1.2 : 1.2);
  return [
    caja(`objeto-python-${cual}`, 'objeto-python', [BANDEJA.x, SUELO + 0.5, z], [2.5, 0.35, 2], 'papel', {
      impresos: [letra(cual, 1.3, [-0.5, 0])],
      luz,
      ...SUBE,
    }),
    nudo(`objeto-python-${cual}-nudo`, 'objeto-python', [BANDEJA.x + 0.6, SUELO + 0.85, z], true, {
      luz: Math.max(luz, 0.15),
      ...SUBE,
    }),
    ...flecha(
      `objeto-python-${cual}-cordel`,
      'objeto-python',
      [BANDEJA.x + 0.6, SUELO + 1.05, z],
      a,
      { tendida: ata, arco: 0.9, radio: 0.13 },
      { luz: ata ? Math.max(luz, 0.15) : 0, ...SUBE },
    ),
  ];
}

function enPython({ python: fase, m, mira }: Estado): readonly Solido[] {
  const alEntero = (z: number): V3 => [BORDE_DEL_ENTERO, SUELO + ALTO_DEL_ENTERO, z];
  const aLaBandeja = (z: number): V3 => [BANDEJA.x - BANDEJA.ancho / 2 + 0.15, SUELO + 0.5, z];
  const hayQ = fase !== 'empieza';
  const hayNueve = fase === 'suelta' || fase === 'final';
  const cambia = fase === 'suelta' || mira === 'nueve' ? 1 : 0;
  const alObjeto = mira === 'objeto-python' ? 1 : 0;
  const encendida = (id: string): number => (mira === id ? 1 : 0);
  return [
    ...tablero('python', 'Python', [2.8, 16], 6),
    ...nombre('p', aLaBandeja(BANDEJA.z - 0.8), {
      ata: true,
      luz: encendida('p-python') || (fase === 'empieza' ? alObjeto : 0),
    }),
    ...nombre('q', aLaBandeja(BANDEJA.z + 0.8), { ata: hayQ, luz: encendida('q-python') }),
    caja(
      'objeto-python',
      'objeto-python',
      [BANDEJA.x, SUELO, BANDEJA.z],
      [BANDEJA.ancho, 0.5, BANDEJA.fondo],
      'oxido',
      { tono: GRIS, luz: alObjeto * 0.5, ...SUBE },
    ),
    ...campo('x', alEntero(hayNueve ? ENTEROS.nueve : ENTEROS.cero + 0.4), {
      ata: fase !== 'suelta',
      luz: cambia,
    }),
    ...campo('v', alEntero(ENTEROS.tres), { ata: true, luz: 0 }),
    // El 0 sigue ahí cuando ya no lo tiene nadie de este programa.
    entero('cero', 'nueve', ENTEROS.cero, 'int 0', { suelto: hayNueve }),
    entero('nueve', 'nueve', ENTEROS.nueve, 'int 9', { esta: hayNueve, luz: encendida('nueve') }),
    entero('tres', 'tres', ENTEROS.tres, 'int 3'),
    ...nombre('n', alEntero(ENTEROS.cinco - 0.35), {
      ata: true,
      luz: encendida('n-python') || (mira === 'seis' ? 0.6 : 0),
      arco: 1.4,
    }),
    ...nombre('m', alEntero(m === 'cinco' ? ENTEROS.cinco + 0.55 : ENTEROS.seis), {
      ata: m !== 'nada',
      luz: encendida('m-python') || (mira === 'cinco' ? 0.8 : 0),
      arco: 1.4,
    }),
    entero('cinco', 'cinco', ENTEROS.cinco, 'int 5', {
      luz: encendida('cinco') || encendida('n-python') || (mira === 'seis' ? 0.6 : 0),
    }),
    entero('seis', 'seis', ENTEROS.seis, 'int 6', { esta: m === 'seis', luz: encendida('seis') }),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [...enC(estado), ...enJava(estado), ...enPython(estado)];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
