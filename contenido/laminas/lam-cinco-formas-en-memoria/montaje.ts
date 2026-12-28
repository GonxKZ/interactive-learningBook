/**
 * Cinco moldes a la misma escala, y un solo humo que pasa de uno a otro. Los bloques de cobre son los siete números que
 * hacen falta para moverlo: en los tres primeros moldes van seguidos, y en los otros dos cada uno cae en su bandeja.
 *
 * La bocanada dice dónde se sabe que es humo. En los tres primeros hay que preguntárselo a cada partícula, y un hilo va de
 * lo que lo dice a la clase que toca. En los otros está a la entrada, porque dentro no hay nada más que humo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, flechaConCodos, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Seguido = 'objeto' | 'fila' | 'variant';
type Repartido = 'arrays' | 'ecs';
type Molde = Seguido | Repartido;
type Clase = 'chispa' | 'humo' | 'metralla';
/** Lo que se le hace a este humo en el ECS en un fotograma. Con `antes` no se le ha hecho nada. */
type Sistema = 'antes' | 'caer' | 'frenar' | 'avanzar' | 'rebotar';
export interface Estado {
  /** En qué molde está el humo. En reposo hay uno en cada uno. */
  readonly en: Molde | 'todos';
  /** La pieza de la que se habla. */
  readonly habla: string | null;
  /** Lo que hay en la fila y en el variant. Si no se dice, un humo. */
  readonly clase?: Clase;
  /** Un número mal escrito en la fila: el de la metralla o uno que no es de ninguna clase. */
  readonly escrito?: 2 | 3;
  /** Lo que hay que leer para moverlo sube, y lo demás se queda abajo. */
  readonly seLee?: true;
  /** La línea de la `x` sube entera, porque de la memoria llega entera. */
  readonly linea?: true;
  readonly sistema?: Sistema;
  /** Se quita del ECS: todavía está, ha dejado su hueco o lo ha tapado el último. */
  readonly seApaga?: 'esta' | 'hueco' | 'tapado';
  /** Se quita de los arrays olvidándose del de las `y`: todavía está, el último lo ha tapado o ya ha nacido otro. */
  readonly olvido?: 'esta' | 'tapado' | 'nace';
}
export const REPOSO: Estado = { en: 'todos', habla: null };
export const estadoDelPaso = pasosDe<Estado>({
  'de-la-suelta-a-la-repartida': [
    { en: 'objeto', habla: 'objeto/tabla' },
    { en: 'objeto', habla: 'objeto/movimiento', seLee: true },
    { en: 'fila', habla: 'fila/clase', seLee: true },
    { en: 'fila', habla: 'fila/union/sobra' },
    { en: 'variant', habla: 'variant/indice' },
    { en: 'arrays', habla: 'arrays/x/este' },
    { en: 'arrays', habla: 'arrays/x', linea: true },
    { en: 'ecs', habla: 'ecs/freno' },
  ],
  'una-fila-para-las-tres': [
    { en: 'fila', habla: 'fila/clase', clase: 'chispa' },
    { en: 'fila', habla: 'fila/union/volumen', clase: 'humo' },
    { en: 'fila', habla: 'fila/union', clase: 'metralla' },
    { en: 'variant', habla: 'variant/humo', clase: 'metralla' },
  ],
  'un-tres-en-la-tabla': [
    { en: 'fila', habla: 'fila/clase' },
    { en: 'fila', habla: 'fila/clase', escrito: 3 },
    { en: 'fila', habla: 'fila/clase', escrito: 2 },
    { en: 'variant', habla: 'variant/indice' },
    { en: 'objeto', habla: 'objeto/tabla' },
  ],
  'lo-que-se-lee': [
    { en: 'objeto', habla: 'objeto/movimiento', seLee: true },
    { en: 'fila', habla: 'fila/datos', seLee: true },
    { en: 'arrays', habla: 'arrays/otros', seLee: true },
    { en: 'ecs', habla: 'ecs/velocidad', seLee: true },
  ],
  'un-fotograma-del-ecs': [
    { en: 'ecs', habla: null, sistema: 'antes' },
    { en: 'ecs', habla: 'ecs/velocidad', sistema: 'caer' },
    { en: 'ecs', habla: 'ecs/freno', sistema: 'frenar' },
    { en: 'ecs', habla: 'ecs/posicion', sistema: 'avanzar' },
    { en: 'ecs', habla: null, sistema: 'rebotar' },
  ],
  'se-apaga-un-humo': [
    { en: 'ecs', habla: 'ecs/entidad', seApaga: 'esta' },
    { en: 'ecs', habla: null, seApaga: 'hueco' },
    { en: 'ecs', habla: 'ecs/entidad', seApaga: 'tapado' },
  ],
  'olvidar-un-array': [
    { en: 'arrays', habla: 'arrays/x/este', olvido: 'esta' },
    { en: 'arrays', habla: 'arrays/otros', olvido: 'tapado' },
    { en: 'arrays', habla: 'arrays/otros', olvido: 'nace' },
  ],
}) satisfies EstadoDelPaso<Estado>;

// — Lo que se guarda, en palabras de cuatro bytes ——————————————————————————————————————————————————————————————

/** Lo que lleva un humo, sea cual sea el molde. */
export const DATOS = {
  id: { palabras: 1, material: 'ceramica', tono: 0.1 },
  x: { palabras: 1, material: 'cobre', tono: 0.1 },
  y: { palabras: 1, material: 'cobre', tono: 0.1 },
  vx: { palabras: 1, material: 'cobre', tono: 0.1 },
  vy: { palabras: 1, material: 'cobre', tono: 0.1 },
  fx: { palabras: 1, material: 'cobre', tono: 0.1 },
  fy: { palabras: 1, material: 'cobre', tono: 0.1 },
  // Su nombre no cabe en una palabra. Lleva una bombilla.
  brillo: { palabras: 1, material: 'cobre', tono: 0.1 },
  color: { palabras: 2, material: 'carton', tono: -0.35 },
  bulto: { palabras: 2, material: 'oxido', tono: -0.1 },
} as const satisfies Readonly<
  Record<string, { readonly palabras: number; readonly material: Material; readonly tono: number }>
>;
type Dato = keyof typeof DATOS;
/** Lo que cada clase tiene de suyo: el número que le toca, lo que ocupa y cómo se ve. El nombre de la estela no cabe. */
export const CLASES = {
  chispa: { numero: 0, texto: '', palabras: 1, material: 'oro', tono: 0.1 },
  humo: { numero: 1, ...DATOS.bulto, texto: 'bulto' },
  metralla: { numero: 2, texto: 'forma', palabras: 4, material: 'resina', tono: 0.35 },
} as const satisfies Readonly<Record<Clase, Bloque & { readonly numero: number }>>;
const LA_MAYOR = Math.max(...Object.values(CLASES).map(({ palabras }) => palabras));
/** Los siete números del movimiento, en su orden. */
export const MUEVEN = ['x', 'y', 'vx', 'vy', 'fx', 'fy', 'brillo'] as const satisfies readonly Dato[];

/** Un hueco de un molde: para un dato del humo, para algo que solo tiene ese molde o para nada. */
interface Hueco {
  readonly pieza: string;
  readonly texto: string;
  readonly palabras: number;
  readonly dato?: Dato;
  readonly sobra?: true;
  /** De quién es lo que lleva, si es lo suyo de una clase. */
  readonly de?: Clase;
}
const de = (pieza: string, datos: readonly Dato[]): readonly Hueco[] =>
  datos.map((dato) => ({ pieza, texto: dato, palabras: DATOS[dato].palabras, dato }));
const propio = (pieza: string, texto: string, palabras: number): Hueco => ({ pieza, texto, palabras });
/** Lo suyo de una clase y, detrás, lo que falta hasta la mayor. */
function loSuyo(clase: Clase, pieza: string, deMas: string): readonly Hueco[] {
  const { texto, palabras } = CLASES[clase];
  const falta = LA_MAYOR - palabras;
  return [
    { pieza, texto, palabras, dato: 'bulto', de: clase },
    ...(falta === 0 ? [] : [{ pieza: deMas, texto: 'sobra', palabras: falta, sobra: true } as const]),
  ];
}

/** Un molde en el que todo va seguido. Lo que hay antes de cada hueco es lo que imprime `sitios.cpp`. */
export function moldeDe(
  molde: Seguido,
  clase: Clase = 'humo',
  numero: number = CLASES[clase].numero,
): readonly Hueco[] {
  if (molde === 'objeto')
    return [
      propio('objeto/tabla', 'tabla', 2),
      ...de('objeto/id', ['id']),
      ...de('objeto/movimiento', MUEVEN),
      ...de('objeto/dibujo', ['color']),
      ...de('objeto/volumen', ['bulto']),
    ];
  if (molde === 'fila')
    return [
      ...de('fila/datos', ['id', ...MUEVEN, 'color']),
      propio('fila/clase', String(numero), 1),
      ...loSuyo(clase, 'fila/union/volumen', 'fila/union/sobra'),
    ];
  return [
    ...de('variant/humo', ['id', ...MUEVEN, 'color']),
    ...loSuyo(clase, 'variant/humo', 'variant/sobra'),
    propio('variant/indice', String(numero), 1),
  ];
}
/** Los tres, con un humo. */
export const MOLDES: Readonly<Record<Seguido, readonly Hueco[]>> = {
  objeto: moldeDe('objeto'),
  fila: moldeDe('fila'),
  variant: moldeDe('variant'),
};
const empieza = (huecos: readonly Hueco[], cual: number): number =>
  huecos.slice(0, cual).reduce((suma, { palabras }) => suma + palabras, 0);
/** En qué palabra empieza un hueco, con un humo dentro. */
export const dondeEmpieza = (molde: Seguido, cual: number): number => empieza(MOLDES[molde], cual);
/** Lo que hay ahora en un molde: el nuestro o, si lo dice el estado, uno de otra clase. */
const loQueHay = ({ clase = 'humo', escrito }: Estado, molde: Seguido): readonly Hueco[] =>
  moldeDe(molde, molde === 'objeto' ? 'humo' : clase, molde === 'fila' ? escrito : undefined);

/** Un trozo de un array o de una columna, con unos cuantos humos seguidos. */
interface Bandeja {
  readonly pieza: string;
  /** Cuando el bloque de nuestro humo se explica aparte. */
  readonly laSuya?: string;
  readonly nombre: string;
  /** Lo que hay de cada humo. Sin nada, es lo que el ECS ha sacado del programa: el mismo número en todos. */
  readonly datos: readonly Dato[];
  readonly humos: number;
  /** La misma columna, en la tabla de las chispas. */
  readonly deChispas?: true;
}
const array = (dato: Dato, humos = 8): Bandeja => ({
  pieza: 'arrays/otros',
  nombre: dato,
  datos: [dato],
  humos,
});
const columna = (pieza: string, nombre: string, datos: readonly Dato[] = []): Bandeja => ({
  pieza,
  nombre,
  datos,
  humos: 4,
});
/** Las bandejas de cada molde, fila a fila. En cada fila caben dieciséis palabras, lo mismo que en una línea de caché. */
export const BANDEJAS: Readonly<Record<Repartido, readonly (readonly Bandeja[])[]>> = {
  arrays: [
    [{ ...array('x', 16), pieza: 'arrays/x', laSuya: 'arrays/x/este' }],
    [array('y'), array('vx')],
    [array('vy'), array('fx')],
    [array('fy'), array('brillo')],
  ],
  ecs: [
    [columna('ecs/posicion', 'posición', ['x', 'y']), columna('ecs/velocidad', 'velocidad', ['vx', 'vy'])],
    [
      columna('ecs', 'empuje', ['fx', 'fy']),
      columna('ecs', 'brillo', ['brillo']),
      columna('ecs/entidad', 'entidad', ['id']),
    ],
    [
      columna('ecs', 'peso'),
      columna('ecs', 'rebote'),
      columna('ecs/freno', 'freno'),
      { ...columna('ecs/freno', 'freno'), deChispas: true },
    ],
  ],
};
/** Las dos entidades de cuando se apaga un humo: la nuestra y la última de la tabla. */
const [ESTE, EL_ULTIMO] = ['7', '12'];
/** Qué sitio ocupa este humo en lo que se ve de cada bandeja. */
const EL_NUESTRO = { arrays: 5, ecs: 0 } as const satisfies Record<Repartido, number>;
const palabrasDe = ({ datos, humos }: Bandeja): number => Math.max(1, datos.length) * humos;
/**
 * Cuando se olvida un array hay siete humos, del 0 al 6. Se apaga el 5, que es el nuestro, el último tapa su puesto y
 * después nace el 7. Aquí está quién hay desde el puesto 5: en el array olvidado nadie se ha movido.
 */
const DESDE_EL_5 = {
  esta: { bien: [5, 6], olvidado: [5, 6] },
  tapado: { bien: [6], olvidado: [5, 6] },
  nace: { bien: [6, 7], olvidado: [5, 6, 7] },
} as const satisfies Record<NonNullable<Estado['olvido']>, Record<'bien' | 'olvidado', readonly number[]>>;
export const quienesHay = (olvido: NonNullable<Estado['olvido']>, dato: string): readonly number[] =>
  DESDE_EL_5[olvido][dato === 'y' ? 'olvidado' : 'bien'];
/** Cómo se ve cada uno de los tres. El 5 es el nuestro, y va de cobre como siempre. */
const DE_QUIEN: Readonly<Record<number, { readonly material: Material; readonly tono: number }>> = {
  5: { material: 'cobre', tono: 0.1 },
  6: { material: 'aluminio', tono: 0.2 },
  7: { material: 'oxido', tono: 0.25 },
};

// — Dónde va cada cosa, en centímetros ——————————————————————————————————————————————————————————————————————————

const PALABRA = 3.1;
const ANCHO = 62.7;
const IZQUIERDA = -ANCHO / 2;
const X0 = IZQUIERDA + 8.6;
const enPalabra = (cual: number): number => X0 + cual * PALABRA;
const SUELO = 0.4;
const FONDO_BANDEJA = 0.25;
const BLOQUE = { alto: 0.95, fondo: 2.5 } as const;
/** Los de las bandejas son más bajos y menos hondos. */
const CELDA = { alto: 0.3, fondo: 2.1 } as const;
const PASO_DE_MOLDE = 3.15;
const PASO_DE_BANDEJA = 2.42;
const ENTRE_BANDEJAS = 0.35;
/** La que es de otra tabla se aparta, para que no parezca otra columna del humo. */
const ANTES_DE_LAS_CHISPAS = 2.4;
const TOTAL = 28.1;
const Z = (() => {
  const objeto = -TOTAL / 2 + 1.9;
  const [fila, variant] = [objeto + PASO_DE_MOLDE, objeto + 2 * PASO_DE_MOLDE];
  const arrays = variant + 3.25;
  return { objeto, fila, variant, arrays, ecs: arrays + 3 * PASO_DE_BANDEJA + 3 };
})();
const ARRIBA = SUELO + FONDO_BANDEJA + BLOQUE.alto;

const CUERPO = 1.7;
const anchoDe = (texto: string, cuerpo = CUERPO): number => (texto.length * 0.6 + 0.3) * cuerpo;
const letrero = (
  id: string,
  pieza: string | null,
  en: V3,
  texto: string,
  mas: Mas = {},
  cuerpo = CUERPO,
): Solido =>
  caja(id, pieza, en, [anchoDe(texto, cuerpo), 0.04, 1.1 * cuerpo], 'papel', {
    tono: 0.4,
    impresos: [letra(texto, cuerpo)],
    ...mas,
  });
const PAPEL = { tono: 0.1 } as const;
/** Al despiezar, los bloques suben y se acercan a quien mira. Así no tapan el nombre de lo que tienen detrás. */
const SUBE = { aparte: [0, 1.7, 1.05], turno: 0.4 } as const satisfies Mas;

const lleno = ({ en }: Estado, molde: Molde): boolean => en === 'todos' || en === molde;
/** El mismo bloque lleva el mismo nombre en cada molde, y por eso se le ve pasar de uno a otro. */
const nombreDe = ({ en }: Estado, molde: Molde, dato: string): string =>
  en === 'todos' && molde !== 'objeto' ? `${molde}/${dato}` : dato;
const encendida = ({ habla }: Estado, pieza: string, luz = 0.5): Mas => (habla === pieza ? { luz } : {});

interface Bloque {
  readonly texto: string;
  readonly palabras: number;
  readonly material: Material;
  readonly tono: number;
}
/** Un bloque con su nombre encima, puesto en su hueco. */
function bloque(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  { texto, palabras, material, tono }: Bloque,
  [alto, fondo]: readonly [number, number],
  mas: Mas,
): readonly Solido[] {
  const encima: V3 = [x, y + alto, z];
  return [
    caja(id, pieza, [x, y, z], [palabras * PALABRA - 0.12, alto, fondo], material, {
      tono,
      canto: 0.05,
      ...mas,
      ...SUBE,
    }),
    ...(texto === ''
      ? []
      : texto === 'brillo'
        ? [
            {
              id: `${id}/bombilla`,
              pieza,
              forma: 'esfera',
              en: encima,
              mide: [1.1, 1.1, 1.1],
              material: 'oro',
              tono: 0.2,
              ...mas,
              ...SUBE,
            } as const,
          ]
        : [letrero(`${id}/nombre`, pieza, encima, texto, SUBE)]),
  ];
}
const delDato = (dato: Dato): Bloque => ({ texto: dato, ...DATOS[dato] });
const PROPIO = { material: 'laca', tono: 0.2 } as const;
/** Lo que sube un bloque que hay que leer. Con más, taparía la letra de la fila de atrás. */
const AL_LEERLO = 0.9;
/** Lo que se lee al mover: los siete números y lo que solo tiene el molde. El identificador, el color y el bulto, no. */
const seUsa = (dato: Dato | undefined): boolean => dato === undefined || MUEVEN.some((uno) => uno === dato);

/** Un molde en el que todo va seguido: una bandeja con sus huecos, y los bloques puestos si el humo está en él. */
function seguido(estado: Estado, molde: Seguido): readonly Solido[] {
  const huecos = loQueHay(estado, molde);
  const total = empieza(huecos, huecos.length);
  const z = Z[molde];
  const y = SUELO + FONDO_BANDEJA;
  const hay = lleno(estado, molde);
  return [
    caja(
      `bandeja-${molde}`,
      molde,
      [enPalabra(total / 2), SUELO, z],
      [total * PALABRA + 0.4, FONDO_BANDEJA, BLOQUE.fondo + 0.35],
      'carton',
    ),
    ...huecos.flatMap(({ pieza, texto, palabras, dato, sobra: vacio = false, de: clase }, i) => {
      const x = enPalabra(empieza(huecos, i) + palabras / 2);
      const luz = encendida(estado, pieza);
      const puesto = hay && !vacio;
      const sube = estado.seLee === true && seUsa(dato) ? AL_LEERLO : 0;
      return [
        caja(
          `hueco-${molde}-${String(i)}`,
          pieza,
          [x, y, z],
          [palabras * PALABRA - 0.2, 0.05, BLOQUE.fondo - 0.1],
          'papel',
          { tono: vacio ? -0.6 : -0.2, ...(vacio && luz) },
        ),
        // Los nombres de lo que está debajo de un bloque ya los lleva el bloque.
        ...(puesto
          ? bloque(
              dato === undefined ? `propio-${molde}` : nombreDe(estado, molde, dato),
              pieza,
              [x, y + sube, z],
              dato === undefined
                ? { texto, palabras, ...PROPIO }
                : clase === undefined
                  ? delDato(dato)
                  : CLASES[clase],
              [BLOQUE.alto, BLOQUE.fondo],
              luz,
            ).concat(
              clase === 'chispa' ? chispa(`estela-${molde}`, pieza, [x, y + BLOQUE.alto, z], SUBE) : [],
            )
          : texto === 'brillo'
            ? []
            : clase === 'chispa'
              ? chispa(`nombre-${molde}-${String(i)}`, pieza, [x, y + 0.05, z])
              : [
                  letrero(`nombre-${molde}-${String(i)}`, pieza, [x, y + 0.05, z], texto, {
                    tono: vacio ? 0.4 : 0.05,
                  }),
                ]),
      ];
    }),
  ];
}

/** Un trozo de array o de columna: los demás humos, sin detalle, y el nuestro en su sitio. */
function repartida(
  estado: Estado,
  molde: Repartido,
  una: Bandeja,
  [x0, z]: readonly [number, number],
): readonly Solido[] {
  const { pieza, laSuya = pieza, nombre, datos, humos, deChispas = false } = una;
  const { seLee = false } = estado;
  const seApaga = molde === 'ecs' && !deChispas ? estado.seApaga : undefined;
  const olvido = molde === 'arrays' ? estado.olvido : undefined;
  const cuenta = molde === 'ecs' && !deChispas ? loQueVale(estado, nombre) : undefined;
  const cada = Math.max(1, datos.length);
  const id = `${molde}-${nombre}${deChispas ? '-de-las-chispas' : ''}`;
  const y = SUELO + FONDO_BANDEJA;
  const ancho = palabrasDe(una) * PALABRA;
  const sitio = EL_NUESTRO[molde] * cada;
  const iguales = datos.length === 0;
  const enSuPalabra = (cual: number, alza: number): V3 => [x0 + (cual + 0.5) * PALABRA, y + 0.01 + alza, z];
  const luz = olvido === undefined ? encendida(estado, pieza, 0.35) : { luz: nombre === 'y' ? 0.5 : 0 };
  const enLinea = estado.linea === true && laSuya !== pieza;
  const sube = (seLee && !datos.includes('id')) || enLinea ? AL_LEERLO : 0;
  /** Para quitarlo hay que ver también al último, que es quien ocupa su sitio. */
  const elUltimo = (seApaga === 'tapado' ? 0 : humos - 1) * cada;
  /** Con el último a la vista, el nombre cabe entre los dos. */
  const cuerpo =
    seApaga === undefined
      ? CUERPO
      : Math.min(CUERPO, (((humos - 2) * cada * PALABRA - 0.4) * CUERPO) / anchoDe(nombre));
  /**
   * En los arrays, el nombre va al principio, y si se ha olvidado uno, pegado al puesto 5, que es lo que hay que mirar.
   * En el ECS, detrás del nuestro o de la tarjeta que lleva encima.
   */
  const loPrimero = Math.max(cada * PALABRA, cuenta === undefined ? 0 : anchoDe(cuenta.texto));
  const mitad = anchoDe(nombre, cuerpo) / 2;
  const desde = molde === 'ecs' ? loPrimero + 0.2 + mitad : 0.12 + mitad;
  const xNombre = x0 + (olvido === undefined ? desde : sitio * PALABRA - 0.2 - mitad);
  return [
    caja(
      `bandeja-${id}`,
      molde,
      [x0 + ancho / 2, SUELO, z],
      [ancho + 0.2, FONDO_BANDEJA, CELDA.fondo + 0.2],
      'carton',
    ),
    // La bandeja es del molde entero. El forro es de esta columna, y al tocarla se ve hasta dónde llega.
    ...(pieza === molde || pieza === 'arrays/otros'
      ? []
      : [
          caja(
            `forro-${id}`,
            pieza,
            [x0 + ancho / 2, y, z],
            [ancho + 0.06, 0.02, CELDA.fondo + 0.06],
            'carton',
          ),
        ]),
    ...(deChispas
      ? [
          caja(
            `${id}/vacia`,
            pieza,
            [x0 + ancho / 2, y, z],
            [ancho - 0.1, 0.05, CELDA.fondo - 0.1],
            'papel',
            {
              tono: -0.6,
              ...luz,
            },
          ),
          ...chispa(`${id}/chispa`, pieza, [x0 + PALABRA / 2, y + 0.05, z]),
        ]
      : [
          {
            ...caja(
              `${id}/los-demas`,
              pieza,
              [x0 + (cada * PALABRA) / 2, y + (enLinea ? AL_LEERLO : 0), z],
              [cada * PALABRA - 0.2, CELDA.alto, CELDA.fondo - 0.1],
              iguales ? PROPIO.material : 'papel',
              { tono: iguales ? 0.6 : -0.12, ...luz },
            ),
            copias: {
              cuantas: [olvido === undefined ? humos - (seApaga === 'tapado' ? 1 : 0) : 5, 1, 1],
              paso: [cada * PALABRA, 0, 0],
            },
          } as const,
        ]),
    ...(seApaga === undefined
      ? []
      : bloque(
          `ultimo-${id}`,
          pieza,
          [x0 + (elUltimo + cada / 2) * PALABRA, y + 0.01, z],
          {
            texto: datos.includes('id') ? EL_ULTIMO : '',
            palabras: cada,
            ...(iguales ? PROPIO : { material: 'aluminio', tono: 0.2 }),
          },
          [BLOQUE.alto - 0.25, CELDA.fondo],
          luz,
        )),
    ...(olvido === undefined
      ? []
      : quienesHay(olvido, nombre).flatMap((quien, i) =>
          bloque(
            quien === 5 ? nombre : `el-${String(quien)}-${id}`,
            laSuya,
            enSuPalabra(5 + i, 0),
            { texto: String(quien), palabras: 1, ...(DE_QUIEN[quien] ?? PROPIO) },
            [BLOQUE.alto - 0.1, CELDA.fondo],
            luz,
          ),
        )),
    ...(!lleno(estado, molde) || deChispas || olvido !== undefined || (seApaga ?? 'esta') !== 'esta'
      ? []
      : iguales
        ? bloque(
            `propio-${id}`,
            laSuya,
            enSuPalabra(sitio, sube),
            { texto: '', palabras: 1, ...PROPIO },
            [BLOQUE.alto - 0.1, CELDA.fondo],
            luz,
          )
        : datos.flatMap((dato, i) =>
            bloque(
              nombreDe(estado, molde, dato),
              laSuya,
              enSuPalabra(sitio + i, sube),
              // Debajo de una tarjeta con lo que vale no hace falta el nombre.
              cuenta !== undefined
                ? { ...delDato(dato), texto: '' }
                : dato === 'id' && seApaga !== undefined
                  ? { ...delDato(dato), texto: ESTE }
                  : delDato(dato),
              [BLOQUE.alto - 0.1, CELDA.fondo],
              { ...luz, ...encendida(estado, laSuya) },
            ),
          )),
    ...(cuenta === undefined
      ? []
      : [
          letrero(
            `vale-${nombre}`,
            pieza,
            [x0 + anchoDe(cuenta.texto) / 2, y + 0.01 + BLOQUE.alto - 0.1, z],
            cuenta.texto,
            { luz: cuenta.escribe ? 0.45 : 0 },
          ),
        ]),
    letrero(
      `nombre-${id}`,
      // Los de un molde entero no caben a la vez en un teléfono: el molde ya lleva su título.
      pieza === molde || pieza === 'arrays/otros' ? null : pieza,
      [xNombre, y + (deChispas ? 0.05 : CELDA.alto) + (enLinea ? AL_LEERLO : 0), z],
      nombre,
      {},
      cuerpo,
    ),
  ];
}
/** Las bandejas de un molde, con el sitio donde empieza cada una. */
const puestas = (
  molde: Repartido,
): readonly { readonly una: Bandeja; readonly en: readonly [number, number] }[] =>
  BANDEJAS[molde].flatMap((fila, i) => {
    let x = X0;
    return fila.map((una) => {
      const x0 = x + (una.deChispas === true ? ANTES_DE_LAS_CHISPAS : 0);
      x = x0 + palabrasDe(una) * PALABRA + ENTRE_BANDEJAS;
      return { una, en: [x0, Z[molde] + i * PASO_DE_BANDEJA] };
    });
  });
const repartidas = (estado: Estado, molde: Repartido): readonly Solido[] =>
  puestas(molde).flatMap(({ una, en }) => repartida(estado, molde, una, en));

// — Un fotograma en el ECS ———————————————————————————————————————————————————————————————————————————————————————

/** El humo de la cuenta sube a uno por segundo y está a dos del suelo. Lo demás sale de las reglas de `mueve.hpp`. */
const DT = 1 / 128;
const [AL_CAER, FRENADA] = [1 + 0.5 * DT, (1 + 0.5 * DT) * (127 / 128)];
const enCifras = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(4).replace('.', ','));
/** Lo que vale cada cosa cuando un sistema ha terminado, qué columnas lee y en cuál escribe. */
export const SISTEMAS: Readonly<
  Record<Sistema, { vy: number; y: number; brillo: number; lee: readonly string[]; escribe: string | null }>
> = {
  antes: { vy: 1, y: 2, brillo: 1, lee: ['velocidad', 'posición'], escribe: null },
  caer: { vy: AL_CAER, y: 2, brillo: 1, lee: ['empuje', 'peso'], escribe: 'velocidad' },
  frenar: { vy: FRENADA, y: 2, brillo: 1, lee: ['freno'], escribe: 'velocidad' },
  avanzar: { vy: FRENADA, y: 2 + FRENADA * DT, brillo: 1, lee: ['velocidad'], escribe: 'posición' },
  rebotar: { vy: FRENADA, y: 2 + FRENADA * DT, brillo: 127 / 128, lee: ['posición'], escribe: 'brillo' },
};
/** Lo que se escribe encima de este humo en una columna, si el sistema la toca. De lo que tiene x e y, lo de hacia arriba. */
function loQueVale(
  { sistema }: Estado,
  nombre: string,
): { readonly texto: string; readonly escribe: boolean } | undefined {
  if (sistema === undefined) return undefined;
  const { lee, escribe, vy, y, brillo } = SISTEMAS[sistema];
  if (nombre !== escribe && !lee.includes(nombre)) return undefined;
  const textos: Readonly<Record<string, string>> = {
    velocidad: `vy ${enCifras(vy)}`,
    posición: `y ${enCifras(y)}`,
    brillo: enCifras(brillo),
    empuje: 'fy 0',
    peso: '−0,5',
    freno: '127/128',
  };
  return { texto: textos[nombre] ?? '', escribe: nombre === escribe };
}
/**
 * Un hilo desde cada columna que lee un sistema hasta la que escribe. Pasan por la junta entre dos bloques y por el paso
 * que queda detrás del ECS, para no tachar ninguna letra.
 */
function porSistemas({ sistema }: Estado): readonly Solido[] {
  if (sistema === undefined) return [];
  const { lee, escribe } = SISTEMAS[sistema];
  if (escribe === null) return [];
  const donde = (nombre: string): readonly [number, number] =>
    puestas('ecs').find(({ una }) => una.nombre === nombre && una.deChispas !== true)?.en ?? [0, 0];
  const y = SUELO + FONDO_BANDEJA + BLOQUE.alto + 0.12;
  // Por detrás va a ras de la mesa, que más alto taparía el nombre de lo que hay en el último de los arrays.
  const [abajo, detras] = [SUELO + 0.2, Z.ecs - 1.52];
  const [hastaX, hastaZ] = donde(escribe);
  return lee.flatMap((nombre, i) => {
    const [x0, z] = donde(nombre);
    // El segundo de los que leen a la vez va pegado al borde, y así no se juntan.
    const [x, hasta] = [x0 + (i === 0 ? PALABRA : 0.15), hastaX + (i === 0 ? PALABRA : 2 * PALABRA - 0.15)];
    const deFrente = z > hastaZ && x0 === hastaX;
    const puntos: readonly V3[] = deFrente
      ? [
          [x, y, z - 0.75],
          [x, y, hastaZ + 0.95],
        ]
      : [
          [x, y, z - 0.75],
          [x, abajo, detras - 0.3 * i],
          [hasta, abajo, detras - 0.3 * i],
          [hasta, y, hastaZ - 0.95],
        ];
    return flechaConCodos(`lee-${nombre}`, 'ecs', puntos, { radio: 0.11 }, { luz: 0.6 });
  });
}

// — Las tres clases, y dónde se sabe cuál es ——————————————————————————————————————————————————————————————————————

/** Una nube pequeña de humo, de tantas veces su tamaño. */
const bocanada = (id: string, pieza: string, [x, y, z]: V3, veces: number): readonly Solido[] =>
  (
    [
      [-0.46, 0, 0.14, 0.82],
      [0.42, 0, 0.2, 0.74],
      [0, 0.3, -0.06, 1],
      [-0.14, 0, -0.42, 0.7],
      [0.46, 0.4, -0.24, 0.56],
    ] as const
  ).map(([a, b, c, mide], i): Solido => ({
    id: `${id}/${String(i)}`,
    pieza,
    forma: 'esfera',
    en: [x + a * veces, y + b * veces, z + c * veces],
    mide: [mide * veces, mide * veces, mide * veces],
    material: 'papel',
    tono: -0.35 - 0.12 * (i % 3),
  }));
function chispa(id: string, pieza: string, [x, y, z]: V3, mas: Mas = {}): readonly Solido[] {
  return [
    { id, pieza, forma: 'esfera', en: [x, y + 0.15, z], mide: [0.7, 0.7, 0.7], material: 'oro', ...mas },
    ...[0, 60, 120].map((grados) =>
      caja(`${id}/${String(grados)}`, pieza, [x, y + 0.44, z], [1.7, 0.11, 0.11], 'oro', {
        giro: [0, grados, 0],
        ...mas,
      }),
    ),
  ];
}
const metralla = (id: string, pieza: string, [x, y, z]: V3): readonly Solido[] =>
  (
    [
      [-0.42, 0.2, 0.78, 20],
      [0.44, 0.34, 0.56, 50],
      [0.16, -0.46, 0.68, 75],
    ] as const
  ).map(([a, c, lado, grados], i) =>
    caja(`${id}/${String(i)}`, pieza, [x + a, y, z + c], [lado, lado * 0.8, lado * 0.7], 'resina', {
      giro: [0, grados, 0],
    }),
  );

const CLASE = { ancho: 2.3, alto: 0.45, paso: 2.42 } as const;
/** Chispa, humo o metralla. Un hilo sale de lo que dice cuál es y llega a la del humo. */
function clases(estado: Estado, molde: Seguido): readonly Solido[] {
  const huecos = loQueHay(estado, molde);
  const cual = huecos.findIndex(({ dato, sobra: vacio }) => dato === undefined && vacio !== true);
  const { pieza = molde, palabras = 1, texto = '' } = huecos[cual] ?? {};
  /** En la tabla del objeto no hay ningún número: lleva la dirección de la del humo. */
  const numero = molde === 'objeto' ? CLASES.humo.numero : Number(texto);
  const z = Z[molde];
  const hay = lleno(estado, molde);
  const xDe = (i: number): number => enPalabra(15) + 0.25 + CLASE.ancho / 2 + i * CLASE.paso;
  const encima: V3 = [0, SUELO + CLASE.alto, z];
  const deAtras = z - BLOQUE.fondo / 2 + 0.14;
  const sale: V3 = [enPalabra(empieza(huecos, cual) + palabras / 2), ARRIBA + 0.12, deAtras];
  const tuerce: V3 = [enPalabra(15), ARRIBA + 0.12, deAtras];
  const luz = encendida(estado, pieza, 0.8);
  return [
    ...[0, 1, 2].map((i) =>
      caja(
        `clase-${molde}-${String(i)}`,
        pieza,
        [xDe(i), SUELO, z],
        [CLASE.ancho, CLASE.alto, BLOQUE.fondo],
        i === numero && hay ? PROPIO.material : 'carton',
        {
          tono: i === numero && hay ? PROPIO.tono : -0.1,
          ...(i === numero && hay && encendida(estado, pieza)),
        },
      ),
    ),
    ...chispa(`chispa-${molde}`, pieza, [xDe(0), encima[1], z]),
    ...bocanada(`humo-${molde}`, pieza, [xDe(1), encima[1], z + 0.1], 1.25),
    ...metralla(`metralla-${molde}`, pieza, [xDe(2), encima[1], z]),
    ...(hay
      ? [
          {
            id: `pregunta-${molde}`,
            pieza,
            forma: 'esfera',
            en: [sale[0], ARRIBA - 0.08, deAtras],
            mide: [0.4, 0.4, 0.4],
            material: 'cobre',
            ...luz,
          } as const,
          {
            id: `hilo-${molde}`,
            pieza,
            forma: 'hilo',
            en: sale,
            hasta: tuerce,
            radio: 0.1,
            material: 'cobre',
            ...luz,
          } as const,
          ...flecha(
            `elige-${molde}`,
            pieza,
            tuerce,
            [xDe(numero) - 0.5, SUELO + CLASE.alto + 0.15, z - 0.95],
            { arco: 0.35, radio: 0.1 },
            luz,
          ),
        ]
      : []),
    // La tabla se acaba en la metralla. Lo que hay más allá ya no es de la tabla ni está en la mesa.
    ...(hay && numero >= Object.keys(CLASES).length
      ? [
          caja(
            `mas-alla-${molde}`,
            pieza,
            [xDe(numero) + 0.35, 0, z],
            [CLASE.ancho, CLASE.alto, BLOQUE.fondo],
            'resina',
            { impresos: [letra('?', 1.9, [0, 0], { tinta: 'claro' })] },
          ),
        ]
      : []),
  ];
}

/** Lo que hay a la izquierda: cómo se llama cada molde y, en los dos últimos, de qué son todas sus bandejas. */
const titulo = (molde: Molde, texto: string): Solido => {
  const cuerpo = 1.8;
  const x = IZQUIERDA + 0.3 + anchoDe(texto, cuerpo) / 2;
  return letrero(`titulo-${molde}`, molde, [x, SUELO, Z[molde]], texto, PAPEL, cuerpo);
};
function aLaEntrada(estado: Estado, molde: Repartido, veces: number, baja: number): readonly Solido[] {
  const [x, z] = [IZQUIERDA + 3.6, Z[molde] + baja];
  return [
    ...bocanada(`entrada-${molde}`, molde, [x, SUELO, z], veces),
    ...flecha(
      `entra-${molde}`,
      molde,
      [x + veces * 0.95, SUELO + 0.5, z],
      [X0 - 0.5, SUELO + 0.5, z],
      { arco: 0, radio: 0.1 },
      { luz: estado.en === molde ? 0.4 : 0 },
    ),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [0, 0, 0], [ANCHO + 0.4, SUELO, TOTAL], 'papel', PAPEL),
  titulo('objeto', 'objeto'),
  titulo('fila', 'fila'),
  titulo('variant', 'variant'),
  titulo('arrays', 'arrays'),
  titulo('ecs', 'ECS'),
  ...aLaEntrada(estado, 'arrays', 2.6, 1.8 * PASO_DE_BANDEJA),
  ...aLaEntrada(estado, 'ecs', 2.1, 1.45 * PASO_DE_BANDEJA),
  // El sitio de la unión, que es para lo que lleve cualquiera de las tres clases.
  caja(
    'union',
    'fila/union',
    [enPalabra(13), SUELO, Z.fila],
    [4 * PALABRA + 0.1, FONDO_BANDEJA + 0.03, BLOQUE.fondo + 0.6],
    'aluminio',
    encendida(estado, 'fila/union'),
  ),
  ...seguido(estado, 'objeto'),
  ...seguido(estado, 'fila'),
  ...seguido(estado, 'variant'),
  ...clases(estado, 'objeto'),
  ...clases(estado, 'fila'),
  ...clases(estado, 'variant'),
  ...repartidas(estado, 'arrays'),
  ...repartidas(estado, 'ecs'),
  ...porSistemas(estado),
];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose } = conCamara(todo(REPOSO), { grados: 0, altura: 56 });

export const montaje = (estado: Estado): Montaje => ({ metros: 0.01, pose, solidos: todo(estado) });
