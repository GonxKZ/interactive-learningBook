/**
 * Lo que cambia en las dos mesas: quién trabaja y qué dice, por dónde va el procesador, las páginas del programa, lo que hay
 * en la SRAM y por dónde pasa cada cosa. Lo que está siempre igual va en `mesas.ts`, y cada estado, en `casos.ts`.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, dePie, enCuesta, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { PASOS, PILA_DE_DIBUJAR, QUIETAS, REGION, REPOSO, SRAM } from './casos.ts';
import type { Casilla, EstadoDeLasDos, Pagina, Rastro, Sitio, Trozo } from './casos.ts';
import {
  altoDe,
  atril,
  ATRILES,
  BYTES_DE_HOJA,
  CANTO,
  FUERA,
  HOJA,
  hueco,
  MESAS,
  monton,
  MONTONES,
  sobre,
  TIRA,
  xDe,
} from './mesas.ts';
import type { Atril } from './mesas.ts';

export { REPOSO };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<EstadoDeLasDos>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<EstadoDeLasDos>;

/* ---- El ordenador ---- */

/** A qué altura asoma de la torre la función que se está usando. */
const FUNCION = { x: -3.7, z: -7.4, y: 4.3, ancho: 5.4, alto: 1.9 } as const;

/** La torre de la biblioteca y, si se usa una función, su hoja encendida y su nombre asomando. */
function torre({ vacios, funcion }: EstadoDeLasDos): readonly Solido[] {
  if (vacios.includes('biblioteca')) return [];
  const [x, , z] = MONTONES.biblioteca.en;
  return [
    ...monton(MONTONES.biblioteca),
    ...(funcion === null
      ? []
      : [
          caja(
            'funcion/hoja',
            'ordenador/biblioteca',
            [x, FUNCION.y + 0.9, z],
            [HOJA.ancho + 0.3, 0.2, HOJA.fondo + 0.3],
            'dato',
            { luz: 1 },
          ),
          dePie(
            'funcion',
            'ordenador/biblioteca',
            sobre('ordenador', FUNCION.x, FUNCION.z, FUNCION.y - 0.5),
            [FUNCION.ancho, FUNCION.alto, 0.2],
            'dato',
            { renglones: [funcion], cuerpo: 1.2, echada: 40, luz: 1 },
          ),
        ]),
  ];
}

/** El centro de cada casilla de la MMU, que es también el de la página que hay delante. */
const CASILLAS: Readonly<Record<Casilla, number>> = { '0': -10.5, '4': -6.2, e: -1.9, f: 2.4 };
/** En qué página de la memoria está cada una de las del programa. */
const EN_LA: Readonly<Record<Pagina, string>> = { '4': '9', e: '7', f: '3' };
const FILA = { z: 2.3, fondo: 2.2, grados: 25 } as const;
const PAGINAS_Z = 6.1;
const ORDEN = ['0', '4', 'e', 'f'] as const;

const tienePagina = (casilla: Casilla, paginas: readonly Pagina[]): casilla is Pagina =>
  paginas.some((una) => una === casilla);

/** Lo que pone en cada casilla: de qué página del programa es y en cuál de la memoria está. */
function casillas({ paginas, trabajan }: EstadoDeLasDos): readonly Solido[] {
  return ORDEN.map((una): Solido => {
    const suya = tienePagina(una, paginas) ? EN_LA[una] : 'nada';
    const [x, y, z] = sobre('ordenador', CASILLAS[una], FILA.z);
    const sube = (FILA.fondo / 2) * Math.sin((FILA.grados * Math.PI) / 180);
    return caja(`casilla/${una}`, 'ordenador/mmu', [x, y + sube, z], [4.1, 0.25, FILA.fondo], 'aluminio', {
      giro: [FILA.grados, 0, 0],
      luz: trabajan.includes(`casilla-${una}`) ? 0.7 : 0,
      tono: suya === 'nada' ? -0.35 : 0.2,
      impresos:
        paginas.length === 0 ? [] : [letra(`${una.toUpperCase()}→${suya}`, suya === 'nada' ? 1 : 1.3)],
      ...FUERA,
    });
  });
}

/** Lo que se ve de una cosa que ocupa cuatro bytes, que a escala sería más fina que un pelo. */
const APENAS = 0.14;
/** Cómo se señala un sitio al que se acaba de llegar. */
const MARCA = { material: 'dato', luz: 1 } as const;

/** El sitio de un byte de una página, a lo ancho de la mesa. */
const enLaPagina = (una: Pagina, byte: number): number =>
  CASILLAS[una] + (byte / BYTES_DE_HOJA - 0.5) * HOJA.ancho;
/** Dónde empiezan `caja` y `quietas` en la página 4, y hasta dónde baja en la E la pila de `dibujar`. */
const EN_LA_CUATRO = { caja: 0x40, quietas: 0x840 } as const;
const BAJA_HASTA = 0x7f0;
/** Lo que hay escrito va al fondo de la hoja. Delante queda sitio para el número de la página. */
const ESCRITO = { z: PAGINAS_Z - 0.65, fondo: 2.5, alto: 0.5, sobre: 0.15 } as const;
const PILA = { material: 'cobre', tono: 0.2 } as const;
/** El letrero que lleva encima un bloque. Si el bloque es más estrecho que `ancho`, el letrero asoma por la izquierda. */
const LETRERO = { fondo: 1.15, grosor: 0.1, ancho: 2.4, margen: 0.1 } as const;

interface Bloque extends Mas {
  readonly id: string;
  readonly pieza: string;
  readonly en: V3;
  readonly mide: V3;
  readonly material: Material;
  readonly pone: string;
}

/** Unos bytes seguidos de la memoria y su nombre, en un letrero echado hacia atrás: tumbado no se leería en un teléfono. */
function conNombre({ id, pieza, en, mide, material, pone, ...mas }: Bloque): readonly Solido[] {
  const suyo = caja(id, pieza, en, mide, material, mas);
  if (pone === '') return [suyo];
  const [[x, y, z], [ancho, alto]] = [en, mide];
  const cuerpo = Math.min(0.95, (Math.max(ancho, LETRERO.ancho) - LETRERO.margen) / anchoDeLetra(pone, 1));
  const suAncho = anchoDeLetra(pone, cuerpo) + LETRERO.margen;
  // A la derecha de `caja` pasan cosas en casi todos los casos, y ahí no puede taparlas.
  const nombre = caja(
    `${id}/nombre`,
    pieza,
    [Math.min(x, x + ancho / 2 - 0.2 - suAncho / 2), y + alto, z + LETRERO.fondo / 2],
    [suAncho, LETRERO.grosor, LETRERO.fondo],
    'papel',
    { ...mas, tono: 0, impresos: [letra(pone, cuerpo)] },
  );
  return [suyo, enCuesta(nombre)];
}

/** Unos bytes seguidos de las páginas, desde un sitio hasta otro de la mesa. */
const bloque = (
  id: string,
  desde: number,
  hasta: number,
  { pone = '', material = 'papel', tono = 0 }: { pone?: string; material?: Material; tono?: number } = {},
): readonly Solido[] =>
  conNombre({
    id: `pagina/${id}`,
    pieza: 'ordenador/memoria',
    en: sobre('ordenador', (desde + hasta) / 2, ESCRITO.z, ESCRITO.sobre),
    mide: [hasta - desde, ESCRITO.alto, ESCRITO.fondo],
    material,
    pone,
    tono,
    aparte: [0, 2, 0],
    turno: 0.3,
  });

/** Las páginas que admite la pila, menos la primera, que es la F: van todas en un montón en el sitio de la E. */
const PAGINAS_DE_PILA = (8 * 1024 * 1024) / BYTES_DE_HOJA - 1;

/** Lo que hay en la pila: poca cosa, una pantalla entera que ocupa dos páginas o todo lo que admite Linux. */
function laPila(pila: EstadoDeLasDos['pila']): readonly Solido[] {
  const [abajo, arriba] = [enLaPagina('f', 0), enLaPagina('f', BYTES_DE_HOJA)];
  if (pila === 'poca') return bloque('pila', arriba - APENAS, arriba, PILA);
  // La pantalla va partida, porque en la memoria las dos páginas no están seguidas.
  if (pila === 'pantalla')
    return [
      ...bloque('pila/e', enLaPagina('e', BAJA_HASTA), enLaPagina('e', BYTES_DE_HOJA), PILA),
      ...bloque('pila', abajo, arriba, { ...PILA, pone: 'pantalla' }),
    ];
  return [
    ...bloque('pila', abajo, arriba, PILA),
    {
      ...caja(
        'pagina/e/monton',
        'ordenador/memoria',
        sobre('ordenador', CASILLAS.e, PAGINAS_Z, ESCRITO.sobre),
        [HOJA.ancho, HOJA.grosor, HOJA.fondo],
        PILA.material,
        { tono: PILA.tono },
      ),
      copias: { cuantas: [1, PAGINAS_DE_PILA, 1], paso: [1, HOJA.paso, 1] },
    },
  ];
}

/** Las páginas del programa, cada una delante de su casilla. Donde no hay, se ve el hueco. */
function paginas({ paginas: puestas, nuevas, pila, quietas }: EstadoDeLasDos): readonly Solido[] {
  const [caja4, quietas4] = [enLaPagina('4', EN_LA_CUATRO.caja), enLaPagina('4', EN_LA_CUATRO.quietas)];
  return [
    ...ORDEN.flatMap((una): readonly Solido[] => {
      const [x, y, z] = sobre('ordenador', CASILLAS[una], PAGINAS_Z);
      const suelo = caja(`pagina/${una}/hueco`, 'ordenador/memoria', [x, y, z], [4.1, 0.04, 4.1], 'laca', {
        tono: -0.5,
      });
      if (!tienePagina(una, puestas)) return [suelo];
      const nueva = nuevas.includes(una);
      return [
        suelo,
        caja(
          `pagina/${una}`,
          'ordenador/memoria',
          [x, y + 0.05, z],
          [HOJA.ancho, 0.1, HOJA.fondo],
          nueva ? 'dato' : 'papel',
          {
            luz: nueva ? 0.6 : 0,
            impresos: [
              letra(`pág. ${EN_LA[una]}`, 1.12, [0, 1.33], { letra: 'interfaz' }),
              // La que Linux añade a la pila más tarde llega a cero. A las otras las llena él al empezar.
              ...(nueva && una === 'e' ? [letra('ceros', 1.1, [0, -0.3], { letra: 'interfaz' })] : []),
            ],
            aparte: [0, 2, 0],
            turno: 0.3,
          },
        ),
      ];
    }),
    ...(tienePagina('4', puestas)
      ? [
          ...bloque('caja', caja4, quietas4, { pone: 'caja' }),
          ...(quietas === 'ordenador'
            ? [
                caja(
                  'pagina/quietas',
                  'ordenador/memoria',
                  sobre('ordenador', quietas4 + APENAS / 2, ESCRITO.z, ESCRITO.sobre),
                  [APENAS, 0.6, ESCRITO.fondo - 0.2],
                  MARCA.material,
                  { luz: MARCA.luz },
                ),
              ]
            : []),
        ]
      : []),
    ...(tienePagina('f', puestas) ? laPila(pila) : []),
  ];
}

/* ---- El chip ---- */

/** Lo que mide de hondo lo que se apoya en la tira de la SRAM. */
const HONDO = 3.4;

const DE_QUE: Readonly<Record<Trozo['id'], Pick<Solido, 'material' | 'tono'>>> = {
  variables: { material: 'papel' },
  tabla: { material: 'papel' },
  pila: PILA,
};

const TESELAS = { cuantas: 20, filas: 4 } as const;
/** El alto de cada tesela del ruido, de 0 a 1. Sale siempre igual para el mismo encendido. */
const ruidoDe = (tesela: number, encendido: number): number => {
  const revuelto = Math.imul(tesela + 1 + 97 * encendido, 0x9e3779b1) >>> 0;
  return ((Math.imul(revuelto ^ (revuelto >>> 15), 0x85ebca6b) >>> 0) % 1000) / 1000;
};

/** Las dos hojas de la SRAM: lo que hay escrito en cada byte y, donde nadie ha escrito, el ruido. */
function sram({ sram: trozos, corriente, encendidos, pisada, quietas }: EstadoDeLasDos): readonly Solido[] {
  const de = 'chip/sram';
  const largo = (TIRA.bytes / 4096) * HOJA.ancho;
  const alto = 0.12;
  const paso = largo / TESELAS.cuantas;
  const libre = (x: number): boolean =>
    trozos.every(({ desde, bytes }) => x < xDe(desde) || x > xDe(desde + bytes));
  return [
    {
      ...caja(
        'sram/hojas',
        de,
        sobre('chip', TIRA.x + HOJA.ancho / 2, TIRA.z),
        [HOJA.ancho - 0.05, 0.1, HOJA.fondo],
        'silicio',
        { tono: corriente ? 0.1 : -0.7 },
      ),
      copias: { cuantas: [2, 1, 1], paso: [HOJA.ancho, 1, 1] },
    },
    ...(corriente
      ? Array.from({ length: TESELAS.cuantas * TESELAS.filas }, (_, i) => {
          const x = TIRA.x + ((i % TESELAS.cuantas) + 0.5) * paso;
          const z = TIRA.z + (Math.floor(i / TESELAS.cuantas) - (TESELAS.filas - 1) / 2) * 0.88;
          const ruido = ruidoDe(i, encendidos);
          return { x, solido: tesela(i, x, z, ruido) };
        }).flatMap(({ x, solido }) => (libre(x) ? [solido] : []))
      : []),
    ...trozos.flatMap(({ id, desde, bytes, pone }) => {
      const [a, b] = [xDe(desde), xDe(desde + bytes)];
      const ancho = Math.max(APENAS, b - a);
      const x = id === 'pila' ? b - ancho / 2 : a + ancho / 2;
      return conNombre({
        id: `sram/${id}`,
        pieza: de,
        en: sobre('chip', x, TIRA.z, alto),
        mide: [ancho, 0.5, HONDO],
        ...DE_QUE[id],
        pone,
      });
    }),
    ...(pisada ? [marcaEnLaSram('pisada', PILA_ACABA + 6)] : []),
    ...(quietas === 'chip' ? [marcaEnLaSram('quietas', QUIETAS + 2)] : []),
  ];
}

/** Hasta dónde llega la pila de `dibujar`: 12 bytes por debajo del final de las variables. */
const PILA_ACABA = SRAM - PILA_DE_DIBUJAR;

const marcaEnLaSram = (cual: string, byte: number): Solido =>
  caja(
    `sram/${cual}`,
    'chip/sram',
    sobre('chip', xDe(byte), TIRA.z, 0.12),
    [APENAS, 0.62, HONDO + 0.4],
    MARCA.material,
    { luz: MARCA.luz },
  );

const tesela = (i: number, x: number, z: number, ruido: number): Solido =>
  caja(
    `sram/ruido/${String(i)}`,
    'chip/sram',
    sobre('chip', x, z, 0.1),
    [0.34, 0.06 + ruido * 0.32, 0.74],
    'silicio',
    {
      tono: ruido * 1.4 - 0.7,
    },
  );

/** El circuito de la MPU, atravesado como la MMU, y la franja que prohíbe. */
const mpu = ({ region }: EstadoDeLasDos): readonly Solido[] => [
  caja('mpu/barra', 'chip/mpu', sobre('chip', -4.05, FILA.z), [17.1, 0.4, 0.7], 'aluminio', {
    tono: region === 'sin-poner' ? -0.45 : 0.2,
    luz: region === 'salta' ? 0.7 : 0,
    ...FUERA,
  }),
  ...(region === 'sin-poner'
    ? []
    : [
        caja(
          'mpu/region',
          'chip/mpu',
          sobre('chip', xDe(REGION) + APENAS / 2 + 0.02, (FILA.z + TIRA.z + HONDO / 2) / 2),
          [APENAS, 1.2, TIRA.z + HONDO / 2 - FILA.z],
          region === 'salta' ? 'dato' : 'aluminio',
          { luz: region === 'salta' ? 1 : 0 },
        ),
      ]),
];

const PALABRAS = { x: -0.7, z: -8.1, ancho: 4, fondo: 2.2, cuerpo: 0.79 } as const;

/** Lo que hay grabado en la primera hoja de la flash, y las dos palabras con las que empieza. */
function grabado({ grabado: que, trabajan }: EstadoDeLasDos): readonly Solido[] {
  const [x, y, z] = MONTONES.flash.en;
  const encima = y + altoDe(MONTONES.flash.bytes);
  const sube = (PALABRAS.fondo / 2) * Math.sin((FILA.grados * Math.PI) / 180);
  const hondo = que === 'tabla' ? HOJA.fondo : (HOJA.fondo * 212) / 4096;
  const mas = { aparte: [0, 4.5, 0], turno: 0 } as const;
  return [
    ...(que === 'nada'
      ? []
      : [
          caja(
            'flash/programa',
            'chip/flash',
            [x, encima, z + (HOJA.fondo - hondo) / 2],
            [HOJA.ancho, 0.05, hondo],
            'papel',
            { luz: trabajan.includes('flash') ? 0.8 : 0, aparte: [0, 3.6, 0], turno: 0.15 },
          ),
        ]),
    caja(
      'dos-palabras',
      'chip/dos-palabras',
      [sobre('chip', PALABRAS.x, 0)[0], encima + 0.05 + sube, PALABRAS.z],
      [PALABRAS.ancho, 0.16, PALABRAS.fondo],
      'papel',
      {
        giro: [FILA.grados, 0, 0],
        luz: trabajan.includes('dos-palabras') ? 0.6 : 0,
        impresos:
          que === 'nada'
            ? []
            : [letra('20002000', PALABRAS.cuerpo, [0, -0.48]), letra('0800008D', PALABRAS.cuerpo, [0, 0.48])],
        ...mas,
      },
    ),
  ];
}

const PATA = { x: 12.35, z: -0.9 } as const;

/** La luz que hay en la pata 5. */
const luzDeLaPata = (encendida: boolean): readonly Solido[] => [
  {
    id: 'pata/pie',
    pieza: 'chip/perifericos',
    forma: 'cilindro',
    en: sobre('chip', PATA.x, PATA.z),
    mide: [1.1, 0.5, 1.1],
    material: 'aluminio',
  },
  {
    id: 'pata/luz',
    pieza: 'chip/perifericos',
    forma: 'esfera',
    en: sobre('chip', PATA.x, PATA.z, 0.45),
    mide: [1, 1, 1],
    material: encendida ? 'oro' : 'vidrio',
    tono: encendida ? 0.6 : 0,
  },
];

/* ---- Lo que va de un lado a otro ---- */

/** El canto de detrás, el de delante y los dos lados de un atril. */
function cantosDe(cual: Atril): readonly V3[] {
  const { maquina, x, z, ancho } = ATRILES[cual];
  return [
    sobre(maquina, x, z - CANTO.medio, CANTO.alto + 0.15),
    sobre(maquina, x, z + CANTO.medio, 0.15),
    sobre(maquina, x - ancho / 2, z, CANTO.alto / 2 + 0.1),
    sobre(maquina, x + ancho / 2, z, CANTO.alto / 2 + 0.1),
  ];
}

const esAtril = (sitio: Sitio): sitio is Atril => Object.hasOwn(ATRILES, sitio);

const ladosDelMonton = ({ en: [x, y, z], bytes }: (typeof MONTONES)['disco' | 'flash']): readonly V3[] => {
  const alto = y + altoDe(bytes);
  return [
    [x - HOJA.ancho / 2, alto, z],
    [x + HOJA.ancho / 2, alto, z],
    [x, alto, z - HOJA.fondo / 2],
  ];
};

const deLaCasilla = (una: Casilla): readonly V3[] => [
  sobre('ordenador', CASILLAS[una], FILA.z - 1.05, 1.3),
  sobre('ordenador', CASILLAS[una], FILA.z + 1, 0.15),
];
/** El byte de cada página al que se va: `quietas`, lo más bajo de la pila de `dibujar` y, en la F, el del medio. */
const deLaPagina = (una: Pagina, byte: number): readonly V3[] => [
  sobre('ordenador', enLaPagina(una, byte), ESCRITO.z - 0.8, 0.7),
];
const enLaSram = (byte: number, z: number, y: number): readonly V3[] => [
  sobre('chip', xDe(byte), TIRA.z + z, y),
];

/** Los puntos a los que se puede llegar en cada sitio que no es un atril. Se usa el que quede más a mano. */
const PUNTOS: Readonly<Record<Exclude<Sitio, Atril>, readonly V3[]>> = {
  'casilla-0': deLaCasilla('0'),
  'casilla-4': deLaCasilla('4'),
  'casilla-e': deLaCasilla('e'),
  'casilla-f': deLaCasilla('f'),
  'pagina-4': deLaPagina('4', EN_LA_CUATRO.quietas + 70),
  'pagina-e': deLaPagina('e', BAJA_HASTA),
  'pagina-f': deLaPagina('f', BYTES_DE_HOJA / 2),
  'monton-del-disco': ladosDelMonton(MONTONES.disco),
  'monton-de-la-flash': ladosDelMonton(MONTONES.flash),
  funcion: [
    sobre('ordenador', FUNCION.x, FUNCION.z, FUNCION.y - 0.5),
    sobre('ordenador', FUNCION.x + FUNCION.ancho / 2, FUNCION.z - 0.6, FUNCION.y + 0.2),
  ],
  'dos-palabras': [
    sobre('chip', PALABRAS.x - PALABRAS.ancho / 2 - 0.15, PALABRAS.z, 2.2),
    sobre('chip', PALABRAS.x + PALABRAS.ancho / 2 + 0.15, PALABRAS.z, 2.2),
  ],
  pasillo: [sobre('ordenador', 3.5, 1, 1.35)],
  'pasillo-del-chip': [sobre('chip', 3.8, -0.9, 0.5)],
  'junto-al-disco': [sobre('ordenador', -4.5, -3.2, 1.4)],
  'esquina-del-programa': [sobre('ordenador', -4.9, 1.05, 1.3)],
  'detras-de-linux': [sobre('ordenador', 3.2, -9.8, 2.6)],
  cable: [[0, 2.4, -10.2]],
  'sram-abajo': enLaSram(700, -HONDO / 2, 0.75),
  'sram-arriba': enLaSram(8160, -HONDO / 2, 0.75),
  quietas: enLaSram(2050, -0.9, 0.75),
  region: enLaSram(REGION + 96, -HONDO / 2 - 0.6, 1.6),
  'detras-de-la-sram': enLaSram(8192 + 900, -1, 0.15),
};

const entre = ([ax, ay, az]: V3, [bx, by, bz]: V3): number => Math.hypot(bx - ax, by - ay, bz - az);
/** Menos que esto no se vería: entre dos atriles vecinos, el rastro salta por detrás. */
const DEMASIADO_CERCA = 1;

/** De los puntos de dos sitios, los dos que quedan más a mano. */
function losMasCercanos(unos: readonly V3[], otros: readonly V3[]): readonly [V3, V3] {
  let mejor: readonly [V3, V3] = [unos[0] ?? [0, 0, 0], otros[0] ?? [0, 0, 0]];
  let menos = Infinity;
  for (const a of unos)
    for (const b of otros) {
      const cuanto = entre(a, b);
      const cuenta = cuanto < DEMASIADO_CERCA ? cuanto + 100 : cuanto;
      if (cuenta < menos - 1e-9) [mejor, menos] = [[a, b], cuenta];
    }
  return mejor;
}

const puntosDe = (sitio: Sitio): readonly V3[] => (esAtril(sitio) ? cantosDe(sitio) : PUNTOS[sitio]);

/** De quién es el rastro que acaba en un sitio. */
function duenoDe(sitio: Sitio): string {
  if (esAtril(sitio)) return ATRILES[sitio].pieza;
  if (sitio.startsWith('casilla')) return 'ordenador/mmu';
  if (sitio.startsWith('pagina')) return 'ordenador/memoria';
  if (sitio === 'funcion') return 'ordenador/biblioteca';
  if (sitio === 'monton-de-la-flash') return 'chip/flash';
  return 'chip/sram';
}

const COMO_VA = {
  dato: { material: 'dato', luz: 0.7, radio: 0.17 },
  peticion: { material: 'papel', luz: 0, radio: 0.12 },
} as const;

function rastro({ por, clase, pieza }: Rastro, cual: number): readonly Solido[] {
  const ultimo = por.at(-1);
  if (ultimo === undefined) return [];
  const suya = pieza ?? duenoDe(ultimo);
  const { radio, ...aspecto } = COMO_VA[clase];
  const tramos = por.slice(1).map((sitio, i) => losMasCercanos(puntosDe(por[i] ?? sitio), puntosDe(sitio)));
  // El que va de un sitio a otro salta de uno a otro. El que da un rodeo va pegado a la mesa.
  const salto = tramos.length === 1 ? { cada: 0.12, tope: 1.4 } : { cada: 0.04, tope: 0.5 };
  return tramos.flatMap(([en, hasta], i): readonly Solido[] => {
    const id = `rastro/${String(cual)}/${String(i)}`;
    const deAntes = tramos[i - 1]?.[1];
    const [x, y, z] = en;
    return [
      ...(deAntes !== undefined && entre(deAntes, en) < 0.01
        ? [
            {
              id: `${id}/codo`,
              pieza: suya,
              forma: 'esfera',
              en: [x, y - radio, z],
              mide: [2 * radio, 2 * radio, 2 * radio],
              ...aspecto,
            } as const,
          ]
        : []),
      {
        id,
        pieza: suya,
        forma: 'hilo',
        en,
        hasta,
        radio,
        arco: Math.min(salto.tope, entre(en, hasta) * salto.cada),
        ...aspecto,
      },
    ];
  });
}

/** La luz que marca dónde está el procesador, en el canto de detrás del atril de lo que ejecuta. */
function luzDelProcesador(va: EstadoDeLasDos['va']): readonly Solido[] {
  if (va === null) return [];
  const [x, y, z] =
    va === 'dos-palabras'
      ? sobre('chip', PALABRAS.x + PALABRAS.ancho / 2 - 0.5, PALABRAS.z - 1, 2.65)
      : sobre(
          ATRILES[va].maquina,
          ATRILES[va].x + ATRILES[va].ancho / 2 - 0.2,
          ATRILES[va].z - CANTO.medio,
          CANTO.alto + 0.1,
        );
  return [
    { id: 'procesador', forma: 'esfera', en: [x, y, z], mide: [0.85, 0.85, 0.85], material: 'dato', luz: 1 },
  ];
}

/* ---- Todo junto ---- */

const LOS_ATRILES = Object.keys(ATRILES).filter((cual): cual is Atril => Object.hasOwn(ATRILES, cual));

const atriles = (estado: EstadoDeLasDos): readonly Solido[] =>
  LOS_ATRILES.flatMap((cual) => {
    const vacio = estado.vacios.includes(cual) && estado.dice[cual] === undefined;
    const espera = cual === 'programa' && estado.espera;
    const apagado = !estado.corriente && ATRILES[cual].maquina === 'chip';
    const pone = cual === 'pantalla' ? estado.pantalla : estado.dice[cual];
    return atril(cual, {
      ...(pone !== undefined && { pone }),
      vacio,
      tono: vacio ? -0.5 : apagado ? -0.4 : espera ? -0.25 : 0,
      luz: estado.trabajan.includes(cual) ? 0.55 : 0,
    });
  });

export const montaje = (estado: EstadoDeLasDos): Montaje => ({
  metros: 1e-2,
  pose: { mira: [0, 3, 0], distancia: 120, grados: -6, altura: 42 },
  solidos: [
    ...MESAS,
    ...hueco(estado.hueco ? 0.8 : 0),
    ...monton(MONTONES.disco),
    ...torre(estado),
    ...monton(MONTONES.flash),
    ...grabado(estado),
    ...atriles(estado),
    ...casillas(estado),
    ...paginas(estado),
    ...sram(estado),
    ...mpu(estado),
    ...luzDeLaPata(estado.pata),
    ...estado.rastros.flatMap(rastro),
    ...luzDelProcesador(estado.va),
  ],
});
