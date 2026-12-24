/**
 * Dos montones de memoria, a la misma escala que los punteros. En el de la izquierda todo está en una pieza de 32 bytes:
 * la cuenta y la partícula. En el de la derecha hay dos piezas, de 16 y de 24. Detrás de cada montón están los dueños, que
 * llegan a los dos sitios. Delante está el que solo mira, que únicamente llega a la cuenta. Los contadores dicen siempre
 * cuántos hay.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que mide un byte. */
const BYTE = 0.7;
const SUELO = 0.4;
const ALTO = 1.1;
const FONDO = 4;

export interface Estado {
  /** `naciendo`: `make_shared` ya ha contado un dueño y todavía no lo ha devuelto. */
  readonly junto: { readonly duenos: 0 | 1 | 2; readonly mira: boolean; readonly naciendo?: boolean };
  readonly aparte: { readonly objeto: boolean; readonly bloque: boolean };
  readonly luz: readonly string[];
}

const DE_PIE: Estado = {
  junto: { duenos: 1, mira: false },
  aparte: { objeto: true, bloque: true },
  luz: [],
};
export const REPOSO: Estado = { ...DE_PIE, junto: { duenos: 2, mira: true } };

export const estadoDelPaso = pasosDe<Estado>({
  'nacer-y-morir': [
    { ...DE_PIE, junto: { duenos: 1, mira: false, naciendo: true }, luz: ['junto/objeto', 'junto'] },
    { ...DE_PIE, junto: { duenos: 1, mira: false }, luz: ['shared-1'] },
    { ...DE_PIE, junto: { duenos: 2, mira: false }, luz: ['junto/duenos', 'shared-2'] },
    { ...DE_PIE, junto: { duenos: 2, mira: true }, luz: ['junto/observadores', 'weak'] },
    { ...DE_PIE, junto: { duenos: 0, mira: true }, luz: ['junto/duenos'] },
    { ...DE_PIE, junto: { duenos: 0, mira: false }, luz: ['junto/tabla', 'junto/observadores'] },
  ],
  'dos-peticiones': [
    { ...DE_PIE, aparte: { objeto: true, bloque: false }, luz: ['aparte/objeto'] },
    { ...DE_PIE, luz: ['aparte/bloque', 'shared-new'] },
    { ...DE_PIE, luz: ['aparte/objeto', 'aparte/bloque'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

interface Trozo {
  readonly id: string;
  readonly pieza: string;
  readonly bytes: number;
  readonly renglones: readonly string[];
  /** Con un cuerpo mayor que `LETRA`, el primer renglón es un número y el segundo dice de qué. */
  readonly cuerpo?: number;
  readonly luz?: number;
  readonly material?: Solido['material'];
}

const LETRA = 1.15;
/** El nombre de un número tiene que caber en cuatro bytes. */
const NOMBRE = 0.9;

/**
 * Lo que se mueve al separar la lámina. Cada puntero se lleva sus hilos, y el bloque queda libre: sube un poco, y la
 * partícula más, para que se vea el sitio que ocupa.
 */
const DUENO: Mas = { aparte: [0, 4.4, -2.5], turno: 0 };
const MIRON: Mas = { aparte: [0, 1.5, 3], turno: 0 };
const SUBE: Mas = { aparte: [0, 1.8, 0], turno: 0.5 };

/** Varias cosas seguidas, cada una del ancho de sus bytes. */
function seguidas(trozos: readonly Trozo[], [x, y, z]: V3, mas: Mas = {}): readonly Solido[] {
  const total = trozos.reduce((suma, { bytes }) => suma + bytes, 0);
  return trozos.map(({ id, pieza, bytes, renglones, cuerpo = LETRA, luz = 0, material = 'papel' }, i) => {
    const antes = trozos.slice(0, i).reduce((suma, uno) => suma + uno.bytes, 0);
    const centro = x + (antes + bytes / 2 - total / 2) * BYTE;
    // Un número grande con su nombre debajo se reparte de otra manera que dos palabras seguidas.
    const esNumero = cuerpo > LETRA;
    const paso = esNumero ? 1.7 : 1.45;
    return caja(id, pieza, [centro, y, z], [bytes * BYTE - 0.12, ALTO, FONDO], material, {
      luz,
      impresos: renglones.map((texto, renglon) =>
        letra(
          texto,
          renglon > 0 && esNumero ? NOMBRE : cuerpo,
          [0, (renglon - (renglones.length - 1) / 2) * paso],
          {
            letra: 'interfaz',
          },
        ),
      ),
      ...mas,
    });
  });
}

const IZQUIERDA = -12.1;
const DERECHA = 14.3;
const ANCHO_JUNTO = 32 * BYTE;
const Z_PUNTEROS = -5.4;
const Z_BLOQUE = 0.6;
const Z_DELANTE = 6.9;

const hayLuz = ({ luz }: Estado, id: string): number => (luz.includes(id) ? 1 : 0);
/** El borde de un sólido, por arriba: el de delante, o el de detrás con un −1. Así el hilo no cruza lo que lleva escrito. */
const encimaDe = (solidos: readonly Solido[], id: string, corre = 0, haciaDelante = 1): V3 => {
  const solido = solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return [solido.en[0] + corre, solido.en[1] + ALTO, solido.en[2] + haciaDelante * (FONDO / 2 - 0.35)];
};

/** Un puntero de 16 bytes: a la izquierda la dirección del objeto y a la derecha la del bloque. */
function puntero(id: string, pieza: string, nombre: string, en: V3, estado: Estado): readonly Solido[] {
  const luz = hayLuz(estado, id);
  const detras = en[2] < 0;
  const mas = detras ? DUENO : MIRON;
  const mitad = (cual: 'objeto' | 'bloque'): Trozo => ({
    id: `${id}/${cual}`,
    pieza: pieza === 'puntero' ? `puntero/${cual}` : pieza,
    bytes: 8,
    renglones: [`al ${cual}`],
    cuerpo: 1.28,
    luz,
  });
  return [
    ...seguidas([mitad('objeto'), mitad('bloque')], en, mas),
    tarjeta(
      `${id}/nombre`,
      pieza,
      [en[0], en[1], en[2] + (detras ? -1 : 1) * (FONDO / 2 + 0.95)],
      { renglones: [nombre], cuerpo: 1.35, ancho: 16 * BYTE - 0.12, fondo: 1.9, grosor: ALTO },
      mas,
    ),
  ];
}

const particula = (id: string, en: V3, ancho: number, luz: number, mas: Mas): Solido =>
  caja(id, id, en, [ancho, 1.9, FONDO - 0.4], 'resina', {
    luz,
    impresos: [letra('Partícula', 1.3, [0, -0.6], { letra: 'interfaz' }), letra('x     y', 1.05, [0, 0.95])],
    ...mas,
  });

function conMakeShared(estado: Estado): readonly Solido[] {
  const { duenos, mira, naciendo = false } = estado.junto;
  // Mientras quede algún dueño, entre todos cuentan como un observador más.
  const observadores = (mira ? 1 : 0) + (duenos > 0 ? 1 : 0);
  const viva = duenos > 0;
  // Al devolverlo sale del montón y se queda en la mesa, delante del sitio que deja.
  const devuelto = observadores === 0;
  const en: V3 = devuelto ? [IZQUIERDA, 0, Z_DELANTE] : [IZQUIERDA, SUELO, Z_BLOQUE];
  const bloque = seguidas(
    [
      {
        id: 'junto/tabla',
        pieza: 'junto/tabla',
        bytes: 8,
        renglones: ['cómo se', 'destruye'],
        luz: hayLuz(estado, 'junto/tabla'),
        material: 'cobre',
      },
      {
        id: 'junto/duenos',
        pieza: 'junto/duenos',
        bytes: 4,
        renglones: [String(duenos), 'dueños'],
        cuerpo: 1.8,
        luz: hayLuz(estado, 'junto/duenos'),
      },
      {
        id: 'junto/observadores',
        pieza: 'junto/observadores',
        bytes: 4,
        renglones: [String(observadores), 'miran'],
        cuerpo: 1.8,
        luz: hayLuz(estado, 'junto/observadores'),
      },
    ],
    [en[0] - 8 * BYTE, en[1], en[2]],
    SUBE,
  );
  const enElObjeto: V3 = [en[0] + 8 * BYTE, en[1], en[2]];
  const objeto = [
    caja('junto/sitio-del-objeto', 'junto/objeto', enElObjeto, [16 * BYTE - 0.12, 0.25, FONDO], 'carton', {
      tono: -0.25,
      impresos: viva
        ? []
        : [
            letra('16 bytes', 1.3, [0, -0.8], { letra: 'interfaz' }),
            letra('sin partícula', 1.1, [0, 0.8], { letra: 'interfaz' }),
          ],
      ...SUBE,
    }),
    ...(viva
      ? [
          particula(
            'junto/objeto',
            [enElObjeto[0], enElObjeto[1] + 0.25, enElObjeto[2]],
            16 * BYTE - 0.5,
            hayLuz(estado, 'junto/objeto'),
            { ...SUBE, aparte: [0, 4, 0] },
          ),
        ]
      : []),
  ];
  const tiene = duenos > 0 && !naciendo;
  const punteros = [
    ...(tiene
      ? puntero('shared-1', 'puntero', 'shared_ptr p', [IZQUIERDA - 6, SUELO, Z_PUNTEROS], estado)
      : []),
    ...(duenos > 1
      ? puntero('shared-2', 'puntero', 'shared_ptr q', [IZQUIERDA + 6, SUELO, Z_PUNTEROS], estado)
      : []),
    ...(mira
      ? puntero('weak', 'junto/observadores', 'weak_ptr w', [IZQUIERDA - 6.8, SUELO, Z_DELANTE + 0.1], estado)
      : []),
  ];
  const quienes = [
    ...(tiene ? ['shared-1'] : []),
    ...(duenos > 1 ? ['shared-2'] : []),
    ...(mira ? ['weak'] : []),
  ];
  const llega = (id: string, cual: 'objeto' | 'bloque', a: V3): readonly Solido[] => {
    const suya = flecha(
      `${id}/${cual}/flecha`,
      id === 'weak' ? 'junto/observadores' : `puntero/${cual}`,
      encimaDe(punteros, `${id}/${cual}`, 0, id === 'weak' ? -1 : 1),
      a,
      { arco: id === 'weak' ? 0.7 : cual === 'objeto' ? 1.1 : 1.6 },
      { ...(id === 'weak' ? MIRON : DUENO), luz: Math.max(0.15, hayLuz(estado, id)) },
    );
    // La punta es del puntero entero, y así al mirarlo se ve también adónde llega.
    return id === 'weak'
      ? suya
      : suya.map((uno) => (uno.forma === 'esfera' ? { ...uno, pieza: 'puntero' } : uno));
  };
  return [
    caja(
      'junto/monton',
      'junto',
      [IZQUIERDA, 0, Z_BLOQUE + 0.6],
      [ANCHO_JUNTO + 1.6, SUELO, FONDO + 2.4],
      'carton',
      {
        tono: -0.35,
        luz: 0,
        impresos: [
          devuelto
            ? letra('32 bytes libres', 1.8, [0, 0], { letra: 'interfaz' })
            : letra('32 bytes de una vez', 1.45, [4.7, 2.25], { letra: 'interfaz' }),
        ],
      },
    ),
    ...bloque,
    ...objeto,
    ...punteros,
    ...quienes.flatMap((id, i) => [
      ...(id === 'weak' || !viva
        ? []
        : llega(id, 'objeto', [IZQUIERDA + BYTE + i * 1.4, en[1] + 2.15, en[2] - 1.5])),
      ...llega(id, 'bloque', [
        IZQUIERDA - 15 * BYTE + (id === 'weak' ? 0 : i * 1.2),
        en[1] + ALTO,
        en[2] + (id === 'weak' ? 1.7 : -1.7),
      ]),
    ]),
  ];
}

function conNew(estado: Estado): readonly Solido[] {
  const { bloque: hayBloque } = estado.aparte;
  // La partícula asoma por la izquierda del bloque, y así el hilo que va derecho a ella no lo cruza.
  const enObjeto: V3 = [DERECHA - 4.6, SUELO, Z_BLOQUE + FONDO + 1.2];
  const enBloque: V3 = [DERECHA, SUELO, Z_BLOQUE];
  const bloque = seguidas(
    [
      { id: 'aparte/tabla', bytes: 8, renglones: ['cómo se', 'destruye'], material: 'cobre' as const },
      { id: 'aparte/duenos', bytes: 4, renglones: ['1', 'dueño'], cuerpo: 1.8 },
      { id: 'aparte/observadores', bytes: 4, renglones: ['1', 'mira'], cuerpo: 1.8 },
      { id: 'aparte/direccion', bytes: 8, renglones: ['qué', 'liberar'] },
    ].map((uno) => ({ ...uno, pieza: 'aparte/bloque', luz: hayLuz(estado, 'aparte/bloque') })),
    enBloque,
    SUBE,
  );
  const suPuntero = puntero(
    'shared-new',
    'aparte/puntero',
    'shared_ptr r',
    [DERECHA - 7.2, SUELO, Z_PUNTEROS],
    estado,
  );
  const monton = (id: string, [x, , z]: V3, bytes: number, libre: boolean): Solido =>
    caja(id, 'aparte', [x, 0, z], [bytes * BYTE + 1, SUELO, FONDO + 0.8], 'carton', {
      tono: -0.35,
      impresos: libre ? [letra(`${String(bytes)} bytes`, 1.5, [0, 0], { letra: 'interfaz' })] : [],
    });
  const izquierda = enObjeto[0] - 8 * BYTE;
  const baja = (id: string, cual: 'objeto' | 'bloque', corre: number, a: V3): readonly Solido[] =>
    flecha(
      id,
      'aparte/puntero',
      encimaDe(suPuntero, `shared-new/${cual}`, corre),
      a,
      { arco: 1.3 },
      { ...DUENO, luz: 0.15 },
    );
  return [
    monton('aparte/monton-del-objeto', enObjeto, 16, false),
    monton('aparte/monton-del-bloque', enBloque, 24, !hayBloque),
    particula('aparte/objeto', enObjeto, 16 * BYTE - 0.12, hayLuz(estado, 'aparte/objeto'), {}),
    ...(hayBloque
      ? [
          ...bloque,
          ...suPuntero,
          ...baja('shared-new/objeto/flecha', 'objeto', -1.2, [
            izquierda + 0.5,
            SUELO + 1.9,
            enObjeto[2] - 1.5,
          ]),
          ...baja('shared-new/bloque/flecha', 'bloque', -1.8, [
            DERECHA - 12 * BYTE + 0.8,
            SUELO + ALTO,
            Z_BLOQUE - 1.7,
          ]),
          ...flecha(
            'aparte/que-liberar',
            'aparte/bloque',
            encimaDe(bloque, 'aparte/direccion'),
            [izquierda + 16 * BYTE - 0.7, SUELO + 1.9, enObjeto[2] - 0.8],
            { arco: 0.5 },
            { ...SUBE, luz: Math.max(0.15, hayLuz(estado, 'aparte/bloque')) },
          ),
        ]
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [...conMakeShared(estado), ...conNew(estado)];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
