/**
 * Arriba, la lambda tal como se escribe; un escalón más abajo, la clase que escribe el compilador, y en la mesa, la memoria.
 * Cada variable tiene su columna y su color, y a la derecha va lo de la función, que en el objeto no está. Un byte mide una
 * unidad de ancho: el objeto de dos capturas ocupa las dos columnas, y el de una lambda que no captura nada es una astilla.
 *
 * Delante del objeto están las variables de quien crea la lambda. Un hilo quiere decir siempre «sabe dónde está»: sale de lo
 * que se captura por referencia y, mientras dura una llamada, va también de la función al objeto con el que se la ha llamado.
 * En la pizarra va el programa, renglón a renglón, con lo que devuelve cada llamada. El número con el que se llama viaja de
 * la pizarra a la función, el tope llega allí desde donde esté, y lo que se suma cae en su sitio.
 */
import { tamanoDeLetra } from '#dominio/grabado/letra.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, flechaConCodos, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  alLlegar,
  compila,
  esLlamada,
  loQueDevuelve,
  loQueVe,
  mundoTras,
  pasaDelTope,
  SITUACIONES,
} from './situaciones.ts';
import type { Captura, Cual, Dentro, Lambda, Llamada, Mundo, Situacion, Variable } from './situaciones.ts';

/** Cuántas de las dos capturas se han hecho ya, o si está todo. */
type Hasta = 0 | 1 | 2 | 'todo';

export interface Estado extends Situacion {
  /** Lo que lleva escrito el compilador. */
  readonly clase: Hasta;
  /** Lo que tiene el objeto. Mientras se compila, y en lo que no compila, no hay objeto. */
  readonly objeto: Hasta | null;
  /** Cuántos renglones del programa se han ejecutado. */
  readonly hechos: 0 | 1 | 2 | 3;
  /** Lo que se ha hecho ya de la llamada siguiente. */
  readonly va: 'no' | 'llega' | 'entra' | 'compara';
  readonly mira: string | null;
}

const HECHA = { clase: 'todo', objeto: 'todo', va: 'no' } as const;
export const REPOSO: Estado = { ...SITUACIONES['tope-nuevo'], ...HECHA, hechos: 1, mira: null };

type Paso = readonly [mira: string, hechos: Estado['hechos'], va?: Estado['va']];
const pasos = (cual: Cual, ...suyos: readonly Paso[]): readonly Estado[] =>
  suyos.map(([mira, hechos, va = 'no']) => ({ ...SITUACIONES[cual], ...HECHA, hechos, va, mira }));
const alCompilar = (mira: string, clase: Hasta, cual: 'compilarla' | 'olvidada' = 'compilarla'): Estado => ({
  ...SITUACIONES[cual],
  ...{ clase, objeto: null, hechos: 0, va: 'no', mira },
});
const alCrear = (mira: string, objeto: Hasta): Estado => ({
  ...SITUACIONES.crearla,
  ...{ clase: 'todo', objeto, hechos: 0, va: 'no', mira },
});

export const estadoDelPaso = pasosDe<Estado>({
  compilarla: [
    alCompilar('lambda', 0),
    alCompilar('clase/miembro-copia', 1),
    alCompilar('clase/miembro-referencia', 2),
    alCompilar('clase/operador', 'todo'),
  ],
  crearla: [
    alCrear('lambda', 0),
    alCrear('objeto/copia', 1),
    alCrear('objeto/direccion', 2),
    alCrear('objeto', 'todo'),
  ],
  llamarla: pasos(
    'llamarla',
    ['llamada', 0, 'llega'],
    ['clase/operador', 0, 'entra'],
    ['objeto/copia', 0, 'compara'],
    ['total', 1],
    ['clase/operador', 1, 'compara'],
    ['llamada', 2],
  ),
  'tope-nuevo': pasos('tope-nuevo', ['tope', 2], ['clase/operador', 2, 'compara'], ['total', 3]),
  'por-referencia': pasos(
    'por-referencia',
    ['lambda/copia', 1],
    ['tope', 2],
    ['clase/operador', 2, 'compara'],
    ['llamada', 3],
  ),
  'por-copia': pasos('por-copia', ['lambda/referencia', 0], ['clase/operador', 0, 'compara'], ['llamada', 1]),
  olvidada: [
    alCompilar('lambda/copia', 0, 'olvidada'),
    alCompilar('clase/miembro-copia', 2, 'olvidada'),
    ...pasos('olvidada', ['clase/operador', 0, 'compara'], ['llamada', 1]),
  ],
  'con-mutable': pasos(
    'con-mutable',
    ['lambda/parametros', 0],
    ['clase/operador', 0, 'compara'],
    ['objeto/direccion', 1],
    ['total', 3],
  ),
  'un-valor-nuevo': pasos(
    'un-valor-nuevo',
    ['lambda/copia', 0],
    ['clase/operador', 0, 'compara'],
    ['llamada', 1],
  ),
  copiarla: pasos('copiarla', ['objeto', 1], ['total', 2], ['clase/operador', 2, 'compara'], ['llamada', 3]),
  'copiar-la-mutable': pasos('copiar-la-mutable', ['objeto', 1], ['objeto/direccion', 2], ['llamada', 3]),
  'sin-capturas': pasos('sin-capturas', ['lambda', 0], ['objeto', 1], ['clase/operador', 2]),
  'demasiado-tarde': pasos(
    'demasiado-tarde',
    ['total', 2],
    ['llamada', 2, 'llega'],
    ['clase/operador', 2, 'compara'],
    ['total', 3],
  ),
}) satisfies EstadoDelPaso<Estado>;

/* Las medidas ------------------------------------------------------------------------------------------ */

const [IZQUIERDA, DERECHA] = [-21.9, 19.1];
const Y = { mesa: 0.5, bandeja: 0.8, clase: 2.3, lambda: 4.1 } as const;
/** Los bordes de los escalones, de atrás adelante, y dónde va cada fila. */
const BORDE = { fondo: -12.4, lambda: -6.4, clase: -2.1, mesa: 10 } as const;
const FILA = { lambda: -9.4, clase: -4.25, objeto: 0.75, camino: 3.5, fuera: 6.9 } as const;
/** Una unidad por byte: un `double` y una dirección miden ocho. */
const OCHO = 8;
const X = { tope: -17.3, total: -8.9 } as const;
/** De lo del primer objeto a lo mismo de su copia. */
const A_LA_COPIA = 23.1;
/** Lo de la función, a la derecha: debajo, una sola ficha, y encima, los parámetros y el cuerpo. */
const FUNCION = { izquierda: -4.5, ancho: 23.1 } as const;
const PARAMETROS = 8.8;
const CUERPO = FUNCION.ancho - PARAMETROS - 0.3;
const enLaFuncion = (desde: number, ancho: number): number => FUNCION.izquierda + desde + ancho / 2;
const BANDEJA = { x: (X.tope + X.total) / 2, ancho: 17.2 } as const;
const PIZARRA = { x: BANDEJA.x + A_LA_COPIA, ancho: 17.2, fondo: 5.7 } as const;
const ALTO = 0.7;

/** El cuerpo de la letra y lo que hay de un renglón al siguiente. */
const SE_LEE = 1.7;
/** Lo de las paredes, un poco más, porque se mira de refilón. */
const EN_LA_PARED = 1.73;
const RENGLON = 1.75;

const ARRIBA: Mas = { aparte: [0, 3, -1.6], turno: 0 };
const EN_MEDIO: Mas = { aparte: [0, 1.5, -0.6], turno: 0.4 };

/* La letra ---------------------------------------------------------------------------------------------- */

interface Renglon {
  readonly dice: string;
  readonly letra: NonNullable<Impreso['letra']>;
}
const codigo = (dice: string): Renglon => ({ dice, letra: 'codigo' });
const palabras = (dice: string): Renglon => ({ dice, letra: 'interfaz' });
/** Lo que avanza una letra de código. Es de ancho fijo, y todas ocupan la mitad de lo que miden de alto. */
const AVANCE = tamanoDeLetra(1) / 2;

/** Unos renglones, uno debajo de otro y en medio de su cara. */
const escritos = (
  renglones: readonly Renglon[],
  [x, z]: readonly [number, number] = [0, 0],
): readonly Impreso[] =>
  renglones.map((uno, i) =>
    letra(uno.dice, SE_LEE, [x, z + (i - (renglones.length - 1) / 2) * RENGLON], { letra: uno.letra }),
  );
/** Un programa de varios renglones, que empiezan todos en el mismo lado y llevan su sangría. */
function sangrados(renglones: readonly (readonly [sangria: number, dice: string])[]): readonly Impreso[] {
  const ancho = Math.max(...renglones.map(([sangria, dice]) => sangria + dice.length));
  return renglones.map(([sangria, dice], i) =>
    letra(dice, SE_LEE, [
      (sangria + (dice.length - ancho) / 2) * AVANCE * SE_LEE,
      (i - (renglones.length - 1) / 2) * RENGLON,
    ]),
  );
}

interface Ficha {
  readonly mide: V3;
  readonly material?: Material;
  readonly impresos?: readonly Impreso[];
}
const ficha = (
  id: string,
  pieza: string | null,
  en: V3,
  { mide, material = 'papel', impresos = [] }: Ficha,
  mas: Mas = {},
): Solido => caja(id, pieza, en, mide, material, { impresos, ...mas });

/** Lo que se enciende: la pieza de la que se habla y lo que tiene dentro. */
const luzDe =
  ({ mira }: Estado) =>
  (pieza: string): number =>
    mira !== null && (pieza === mira || pieza.startsWith(`${mira}/`)) ? 1 : 0;

/** El color dice de qué variable se trata, esté donde esté. */
const COLOR: Readonly<Record<Variable, readonly [Material, tono: number]>> = {
  tope: ['laca', 1],
  total: ['oxido', 0],
};
const deColor = (cual: Variable): { readonly material: Material; readonly tono: number } => {
  const [material, tono] = COLOR[cual];
  return { material, tono };
};

const LAS_DOS = ['tope', 'total'] as const;
const yaEsta = (hasta: Hasta | null, cual: Variable): boolean =>
  hasta === 'todo' || (hasta !== null && LAS_DOS.indexOf(cual) < hasta);
const PIEZA_DE: Readonly<Record<'lambda' | 'clase' | 'objeto', Readonly<Record<Variable, string>>>> = {
  lambda: { tope: 'lambda/copia', total: 'lambda/referencia' },
  clase: { tope: 'clase/miembro-copia', total: 'clase/miembro-referencia' },
  objeto: { tope: 'objeto/copia', total: 'objeto/direccion' },
};

/* Los dos escalones de arriba --------------------------------------------------------------------------- */

interface Escalon {
  readonly alto: number;
  readonly desde: number;
  readonly borde: number;
  readonly rotulo: string;
  /** Dónde va el rótulo: el centro y lo que ocupa. */
  readonly x: number;
  readonly ancho: number;
  readonly tono: number;
}
/** Un escalón, con lo que hay en él escrito en la pared que da a quien mira. */
const escalon = (pieza: string, { alto, desde, borde, rotulo, x, ancho, tono }: Escalon, mas: Mas) => [
  caja(
    pieza,
    pieza,
    [(IZQUIERDA + DERECHA) / 2, desde, (BORDE.fondo + borde) / 2],
    [DERECHA - IZQUIERDA, alto - desde, borde - BORDE.fondo],
    'carton',
    { tono, ...mas },
  ),
  caja(`${pieza}/rotulo`, pieza, [x, (alto + desde) / 2 + 0.05, borde], [ancho, 0.05, EN_LA_PARED], 'carton', {
    tono,
    giro: [90, 0, 0],
    impresos: [letra(rotulo, EN_LA_PARED, [0, 0], { letra: 'interfaz' })],
    ...mas,
  }),
];
const ESCALONES: readonly Solido[] = [
  ...escalon(
    'lambda',
    {
      ...{ alto: Y.lambda, desde: Y.clase, borde: BORDE.lambda, tono: 0.2 },
      ...{ rotulo: 'escribes tú', x: BANDEJA.x, ancho: 8 },
    },
    ARRIBA,
  ),
  ...escalon(
    'clase',
    {
      ...{ alto: Y.clase, desde: Y.mesa, borde: BORDE.clase, tono: -0.05 },
      ...{ rotulo: 'escribe el compilador', x: enLaFuncion(0.4, 14.2), ancho: 14.2 },
    },
    EN_MEDIO,
  ),
  caja(
    'mesa',
    null,
    [(IZQUIERDA + DERECHA) / 2, 0, (BORDE.fondo + BORDE.mesa) / 2],
    [DERECHA - IZQUIERDA, Y.mesa, BORDE.mesa - BORDE.fondo],
    'carton',
    { tono: -0.45 },
  ),
];

/** Lo que se pone entre los corchetes para llevarse una variable, y qué quiere decir. Si es la única, abre y cierra. */
function entreCorchetes(cual: Variable, como: Captura, sola: boolean): readonly Renglon[] {
  const [abre, cierra] = [cual === 'tope' || sola ? '[' : '', cual === 'tope' ? ',' : ']'];
  if (typeof como === 'object')
    return [codigo(`${abre}${cual} =`), codigo(`${como.vale.toFixed(1)}${cierra}`), palabras('un valor')];
  return [
    codigo(`${abre}${como === 'referencia' ? '&' : ''}${cual}${cierra}`),
    palabras(como === 'referencia' ? 'la de fuera' : 'una copia'),
  ];
}

const FONDO = { lambda: 5.6, clase: 3.8 } as const;
/** El sitio de una captura que se ha olvidado. */
const elHueco = (pieza: string, en: V3, fondo: number, dice: string, mas: Mas): Solido =>
  caja(`${pieza}/hueco`, pieza, en, [OCHO, 0.05, fondo], 'carton', {
    ...{ tono: -0.7, impresos: dice === '' ? [] : escritos([palabras(dice)]) },
    ...mas,
  });
/** Las de abajo son más finas, para que no tapen lo que pone en la pared que tienen detrás. */
const GROSOR = { lambda: 0.5, clase: 0.35 } as const;

function escrita(estado: Estado): readonly Solido[] {
  const { lambda } = estado;
  const luz = luzDe(estado);
  const una = (pieza: string, x: number, ancho: number, impresos: readonly Impreso[], id = pieza): Solido =>
    ficha(
      id,
      pieza,
      [x, Y.lambda, FILA.lambda],
      { mide: [ancho, GROSOR.lambda, FONDO.lambda], impresos },
      { ...ARRIBA, tono: 0.2, luz: luz(pieza) },
    );
  const { ancho } = BANDEJA;
  const conMutable = lambda?.mutable === true ? [codigo('mutable')] : [];
  return [
    ...(lambda === null
      ? [
          una(
            'lambda',
            BANDEJA.x,
            ancho - 0.8,
            escritos([codigo('[]'), palabras('no captura nada')]),
            'lambda/corchetes',
          ),
        ]
      : LAS_DOS.map((cual) => {
          const [pieza, como] = [PIEZA_DE.lambda[cual], lambda[cual]];
          return como === null
            ? elHueco(pieza, [X[cual], Y.lambda, FILA.lambda], FONDO.lambda, `falta ${cual}`, {
                ...{ ...ARRIBA, luz: luz(pieza) },
              })
            : una(pieza, X[cual], OCHO, escritos(entreCorchetes(cual, como, lambda.tope === null)));
        })),
    una(
      'lambda/parametros',
      enLaFuncion(0, PARAMETROS),
      PARAMETROS,
      escritos([codigo('(double x)'), ...conMutable]),
    ),
    una(
      'lambda/cuerpo',
      enLaFuncion(PARAMETROS + 0.3, CUERPO),
      CUERPO,
      lambda === null
        ? sangrados([
            [0, '{ return'],
            [4, 'x > 10; }'],
          ])
        : sangrados([
            [0, '{ if (x > tope)'],
            [4, 'total += x;'],
            [2, 'return total; }'],
          ]),
    ),
  ];
}

/** La llamada que se está haciendo, si hay alguna en marcha. */
function enMarcha({ sucesos, hechos, va }: Estado): Llamada | null {
  const suceso = sucesos[hechos];
  return va !== 'no' && esLlamada(suceso) ? suceso : null;
}
const mundoDe = ({ lambda, objeto, sucesos, hechos }: Estado): Mundo | null =>
  lambda !== null && objeto !== null && compila(lambda) ? mundoTras(lambda, sucesos.slice(0, hechos)) : null;

/** Lo que se lee al final de la función mientras dura una llamada: si el número pasa del tope, o si no se puede sumar. */
function loQueContesta(
  { va, lambda }: Estado,
  mundo: Mundo | null,
  llamada: Llamada | null,
): readonly Renglon[] {
  if (va === 'llega' || llamada === null) return [];
  if (va === 'entra') return [palabras('¿pasa?')];
  if (mundo === null) return [palabras(lambda?.tope === null ? 'no está' : 'no puede')];
  return [palabras(pasaDelTope(alLlegar(mundo, llamada), llamada) ? 'pasa' : 'no pasa')];
}

function generada(estado: Estado): readonly Solido[] {
  const { lambda, clase } = estado;
  const luz = luzDe(estado);
  /** Lo que aún no se ha escrito espera dentro de lo que hay encima, de donde va a salir. */
  const una = (
    pieza: string,
    { x, ancho, escrita: ya = true, arriba = [x, ancho] }: EnLaClase,
    impresos: readonly Impreso[],
    id = pieza,
  ): Solido =>
    ficha(
      id,
      pieza,
      ya ? [x, Y.clase, FILA.clase] : [arriba[0], Y.lambda, FILA.lambda],
      {
        mide: ya ? [ancho, GROSOR.clase, FONDO.clase] : [arriba[1] - 0.6, GROSOR.clase, FONDO.clase],
        impresos: ya ? impresos : [],
      },
      { ...(ya ? EN_MEDIO : ARRIBA), tono: 0.2, luz: ya ? luz(pieza) : 0 },
    );
  const contesta = loQueContesta(estado, mundoDe(estado), enMarcha(estado));
  const conConst = lambda?.mutable === true ? '' : ' const';
  return [
    ...(lambda === null
      ? [
          una(
            'clase',
            { x: BANDEJA.x, ancho: BANDEJA.ancho - 0.8 },
            escritos([palabras('sin miembros')]),
            'clase/sin-miembros',
          ),
        ]
      : LAS_DOS.map((cual) => {
          const [pieza, ya] = [PIEZA_DE.clase[cual], yaEsta(clase, cual)];
          return lambda[cual] === null
            ? elHueco(pieza, [X[cual], Y.clase, FILA.clase], FONDO.clase, ya ? 'sin miembro' : '', {
                ...{ ...EN_MEDIO, luz: luz(pieza) },
              })
            : una(
                pieza,
                { x: X[cual], ancho: OCHO, escrita: ya },
                escritos([codigo(lambda[cual] === 'referencia' ? 'double&' : 'double'), codigo(`${cual};`)]),
              );
        })),
    una(
      'clase/operador',
      {
        x: enLaFuncion(0, FUNCION.ancho),
        ancho: FUNCION.ancho,
        escrita: clase === 'todo',
        arriba: [enLaFuncion(PARAMETROS + 0.3, CUERPO), CUERPO],
      },
      [
        letra(`operator()(double x)${conConst}`, 1.55, [0, -1.05]),
        ...escritos(contesta, [FUNCION.ancho / 2 - 3, 0.95]),
      ],
    ),
  ];
}
interface EnLaClase {
  readonly x: number;
  readonly ancho: number;
  readonly escrita?: boolean;
  /** Dónde espera, y lo ancho que es lo que lo esconde. */
  readonly arriba?: readonly [x: number, ancho: number];
}

/* La memoria -------------------------------------------------------------------------------------------- */

const xDe = (objeto: number, cual: Variable): number => X[cual] + objeto * A_LA_COPIA;
/** Dónde va una ficha: en su objeto, o en las variables de fuera. */
const enElObjeto = (objeto: number, cual: Variable): V3 => [xDe(objeto, cual), Y.bandeja, FILA.objeto - 0.95];
const enLaDeFuera = (cual: Variable): V3 => [X[cual], Y.bandeja, FILA.fuera - 0.85];
const HONDO = { objeto: 2.3, fuera: 3.5 } as const;

const bandeja = (
  id: string,
  pieza: string | null,
  [x, z]: readonly [number, number],
  fondo: number,
  mas: Mas,
) => caja(id, pieza, [x, Y.mesa, z], [BANDEJA.ancho, Y.bandeja - Y.mesa, fondo], 'carton', mas);
const rotulo = (dice: string, z: number): readonly Impreso[] => escritos([palabras(dice)], [0, z]);
/** Un objeto, con su nombre delante. */
const elObjeto = (cual: 0 | 1, dice: string, luz: number): Solido =>
  bandeja(`objeto/${String(cual)}`, 'objeto', [BANDEJA.x + cual * A_LA_COPIA, FILA.objeto], 4.6, {
    ...{ tono: 0.1, luz },
    impresos: dice === '' ? [] : rotulo(dice, 1.3),
  });
/** El sitio en el que va una ficha, que se ve cuando no la hay. */
const elSitio = (id: string, pieza: string | null, en: V3, fondo: number, tono: number): Solido =>
  caja(`${id}/sitio`, pieza, en, [OCHO, 0.05, fondo], 'carton', { tono });

const NOMBRE = { suma: ['sumar', 'otra'], pasa: ['pasa', 'puntero'] } as const;
const nombreDe = (lambda: Lambda | null, cual: 0 | 1): string =>
  NOMBRE[lambda === null ? 'pasa' : 'suma'][cual];

/** Los objetos: el que se crea y, si se copia, su copia. */
function losObjetos(estado: Estado, mundo: Mundo): readonly Solido[] {
  const { lambda, objeto: hasta } = estado;
  const luz = luzDe(estado);
  const suya = (cual: 0 | 1, variable: Variable, dentro: Dentro): Solido => {
    const pieza = PIEZA_DE.objeto[variable];
    const hecha = yaEsta(hasta, variable);
    const dice = dentro === 'fuera' ? palabras('dirección') : codigo(String(dentro));
    // Una captura que no se ha hecho espera dentro de la variable de la que va a salir.
    return ficha(
      `${pieza}/${String(cual)}`,
      pieza,
      hecha ? enElObjeto(cual, variable) : enLaDeFuera(variable),
      {
        mide: hecha ? [OCHO, ALTO, HONDO.objeto] : [OCHO * 0.9, ALTO * 0.8, HONDO.objeto],
        impresos: hecha ? escritos([dice]) : [],
        material: deColor(variable).material,
      },
      { tono: deColor(variable).tono, luz: hecha ? luz(pieza) : 0 },
    );
  };
  return ([0, 1] as const).flatMap((cual) => {
    const objeto = mundo.objetos[cual];
    if (objeto === undefined) return [];
    const nombre = mundo.acabado ? 'la lambda' : nombreDe(lambda, cual);
    return [
      elObjeto(cual, hasta === 'todo' ? `${nombre}, 16 bytes` : '', luz('objeto')),
      ...LAS_DOS.flatMap((variable) => [
        elSitio(
          `${PIEZA_DE.objeto[variable]}/${String(cual)}`,
          'objeto',
          enElObjeto(cual, variable),
          HONDO.objeto,
          -0.7,
        ),
        suya(cual, variable, objeto[variable]),
      ]),
    ];
  });
}

/** De cada captura por referencia, un hilo hasta su variable. El de la copia da la vuelta por el camino de en medio. */
function losHilos(estado: Estado, mundo: Mundo): readonly Solido[] {
  const luz = luzDe(estado);
  const [sale, llega] = [Y.bandeja + 0.6, Y.bandeja + ALTO];
  const delante = FILA.objeto - 0.95 + HONDO.objeto / 2;
  return mundo.objetos.flatMap((objeto, i) =>
    LAS_DOS.filter((cual) => objeto[cual] === 'fuera' && yaEsta(estado.objeto, cual)).flatMap((cual) => {
      const pieza = PIEZA_DE.objeto[cual];
      const id = `hilo/${cual}/${String(i)}`;
      const mas: Mas = { luz: luz(pieza) };
      // Pasa por el lado de fuera, y no por encima del nombre del objeto.
      const x = xDe(i, cual) + (cual === 'tope' ? -3.6 : 3.6);
      const desde: V3 = [x, sale, delante];
      if (i === 0)
        return flecha(
          id,
          pieza,
          desde,
          [x, mundo.acabado ? Y.bandeja : llega, FILA.fuera - 2.1],
          { arco: 0.8, radio: 0.14 },
          mas,
        );
      const alLado = X[cual] + OCHO / 2;
      return flechaConCodos(
        id,
        pieza,
        [
          desde,
          [x, Y.bandeja, FILA.camino],
          [alLado + 0.7, Y.bandeja, FILA.camino],
          [alLado + 0.7, llega, FILA.fuera],
          [alLado - 0.4, llega, FILA.fuera],
        ],
        { radio: 0.14 },
        mas,
      );
    }),
  );
}

/** Mientras dura una llamada, la función sabe con qué objeto se la ha llamado. */
function delObjeto(estado: Estado): readonly Solido[] {
  const llamada = enMarcha(estado);
  if (llamada === null || estado.va === 'llega') return [];
  const enX = llamada.a === 0 ? FUNCION.izquierda + 0.5 : FUNCION.izquierda + FUNCION.ancho - 0.8;
  return flecha(
    'hilo/objeto',
    'objeto',
    [enX, Y.clase + GROSOR.clase, FILA.clase + 1.7],
    [BANDEJA.x + llamada.a * A_LA_COPIA + BANDEJA.ancho / 2 - 0.2, Y.bandeja, FILA.objeto - 1.4],
    { arco: 0.4, radio: 0.14 },
    { luz: luzDe(estado)('clase/operador') },
  );
}

/** Las variables de quien crea la lambda. Cuando su bloque acaba se van, y en el sitio de `total` puede haber otra cosa. */
function lasDeFuera(estado: Estado, mundo: Mundo): readonly Solido[] {
  const luz = luzDe(estado);
  const llamada = enMarcha(estado);
  const ahora = llamada === null ? mundo : alLlegar(mundo, llamada);
  const { acabado } = mundo;
  const [ancho, alto, fondo] = [OCHO, ALTO, HONDO.fuera];
  return [
    bandeja('fuera', null, [BANDEJA.x, FILA.fuera], 5.7, {
      tono: acabado ? -0.45 : 0.1,
      impresos: rotulo(acabado ? 'el bloque ha acabado' : 'variables de fuera', 1.95),
    }),
    ...LAS_DOS.flatMap((cual) =>
      acabado
        ? [{ ...elSitio(`fuera/${cual}`, cual, enLaDeFuera(cual), fondo, -1), luz: luz(cual) }]
        : [
            ficha(
              `fuera/${cual}`,
              cual,
              enLaDeFuera(cual),
              {
                mide: [ancho, alto, fondo],
                impresos: escritos([codigo(cual), codigo(String(ahora[cual]))]),
                material: deColor(cual).material,
              },
              { tono: deColor(cual).tono, luz: luz(cual) },
            ),
          ],
    ),
    ...(estaOcupado(estado, mundo)
      ? [
          ficha('fuera/de-otro', 'total', enLaDeFuera('total'), {
            mide: [ancho - 1.2, alto, fondo - 1],
            material: 'resina',
            impresos: escritos([codigo(String(ahora.total))]),
          }),
        ]
      : []),
  ];
}
/** Si el compilador ha puesto otra cosa en el sitio en el que estuvo `total`. */
const estaOcupado = (estado: Estado, { acabado }: Mundo): boolean =>
  acabado && (enMarcha(estado)?.encima === true || estado.hechos === estado.sucesos.length);

/** Lo que no captura nada: un objeto de un byte y un puntero a la función, que es todo lo que hace falta para llamarla. */
function loDeLaVacia(estado: Estado): readonly Solido[] {
  const { hechos } = estado;
  if (hechos === 0) return [];
  const luz = luzDe(estado);
  const [x, y, z] = enElObjeto(0, 'tope');
  const [xPuntero, yPuntero, zPuntero] = enElObjeto(1, 'tope');
  return [
    elObjeto(0, 'pasa, 1 byte', luz('objeto')),
    caja('objeto/un-byte', 'objeto', [x - OCHO / 2 + 0.5, y, z], [1, ALTO, HONDO.objeto], 'oxido', {
      luz: luz('objeto'),
    }),
    ...(hechos === 1
      ? []
      : [
          { ...elObjeto(1, 'puntero, 8 bytes', 0), pieza: 'clase/operador' },
          ficha(
            'puntero/direccion',
            'clase/operador',
            [xPuntero, yPuntero, zPuntero],
            { mide: [OCHO, ALTO, HONDO.objeto], impresos: escritos([palabras('dirección')]) },
            { luz: luz('clase/operador') },
          ),
          ...flecha(
            'puntero/hilo',
            'clase/operador',
            // Sale por la derecha, para no pasar por encima de lo que pone en la pared.
            [xPuntero + OCHO / 2, yPuntero + ALTO / 2, zPuntero - 0.5],
            [xPuntero + OCHO / 2 + 1.6, Y.clase + GROSOR.clase, FILA.clase + 1.4],
            { arco: 1, radio: 0.14 },
            { luz: luz('clase/operador') },
          ),
        ]),
  ];
}

/* La pizarra y lo que se mueve -------------------------------------------------------------------------- */

/** Lo que dice el compilador, en renglones: Clang cuando `total` se copia sin `mutable`, y GCC cuando falta `tope`. */
export const ERRORES = {
  'por-copia': ['error: cannot assign to a', 'variable captured by copy', 'in a non-mutable lambda'],
  olvidada: ['error: ‘tope’', 'is not captured'],
} as const;
function elError({ lambda }: Situacion): readonly string[] | null {
  if (lambda === null || compila(lambda)) return null;
  return ERRORES[lambda.tope === null ? 'olvidada' : 'por-copia'];
}

/** Un renglón del programa. De una llamada que ha acabado se dice también lo que devuelve. */
function renglonDe({ lambda, sucesos }: Situacion, i: number, acabado: boolean): string {
  const suceso = sucesos[i];
  if (suceso === undefined) return '';
  if (suceso === 'se copia') return 'auto otra = sumar;';
  if (suceso === 'acaba el bloque') return '}';
  if (!esLlamada(suceso)) return `tope = ${String(suceso.nuevoTope)};`;
  const llama = `${nombreDe(lambda, suceso.a)}(${String(suceso.con)})`;
  if (!acabado || (lambda !== null && !compila(lambda))) return llama;
  const devuelve =
    lambda === null ? suceso.con > 10 : loQueDevuelve(mundoTras(lambda, sucesos.slice(0, i + 1)), suceso);
  return `${llama} → ${String(devuelve)}`;
}

/** Dónde va la pizarra. El error es más largo que el programa, y pide más sitio. */
const enLaPizarra = (estado: Situacion): readonly [x: number, z: number, ancho: number] =>
  elError(estado) === null
    ? [PIZARRA.x, FILA.fuera, PIZARRA.ancho]
    : [enLaFuncion(0, FUNCION.ancho), 4.4, FUNCION.ancho];

function laPizarra(estado: Estado): readonly Solido[] {
  const { sucesos, hechos } = estado;
  const [x, z, ancho] = enLaPizarra(estado);
  const empezados = sucesos.slice(0, hechos + (enMarcha(estado) === null ? 0 : 1));
  const error = elError(estado);
  const renglones =
    error === null ? empezados.map((_, i) => renglonDe(estado, i, i < hechos)) : hechos === 0 ? [] : error;
  return [
    caja('pizarra/marco', 'llamada', [x, Y.mesa, z], [ancho, 0.5, PIZARRA.fondo], 'aluminio', {
      luz: luzDe(estado)('llamada'),
    }),
    ficha('pizarra', 'llamada', [x, Y.mesa + 0.5, z], {
      mide: [ancho - 0.6, 0.1, PIZARRA.fondo - 0.6],
      material: 'resina',
      impresos: renglones.map((dice, i) =>
        letra(dice, SE_LEE, [(dice.length * AVANCE * SE_LEE - ancho + 2) / 2, (i - 1) * RENGLON]),
      ),
    }),
  ];
}

/** Las fichas que caen en la función: lo que miden con su letra, y dónde va cada una. */
const anchoDe = (dice: string): number => dice.length * AVANCE * SE_LEE + 0.9;
const enLaFicha = (desde: number, dice: string): V3 => [
  enLaFuncion(desde, anchoDe(dice)),
  Y.clase + GROSOR.clase,
  FILA.clase + 0.95,
];
const caida = (dice: string, material: Material): Ficha => ({
  ...{ mide: [anchoDe(dice), 0.3, 1.7], material },
  impresos: escritos([codigo(dice)]),
});

/** El número de cada llamada. Espera en la pizarra, y al acabar se queda en el sitio en el que se ha sumado. */
function losNumeros(estado: Estado, mundo: Mundo | null): readonly Solido[] {
  const { lambda, sucesos, hechos, va } = estado;
  const [x, z] = enLaPizarra(estado);
  const guardado: V3 = [x, Y.mesa + 0.1, z];
  if (lambda === null) return [];
  return sucesos.flatMap((suceso, i) => {
    if (!esLlamada(suceso)) return [];
    const id = `numero/${String(i)}`;
    const quieto = (en: V3): readonly Solido[] => [caja(id, 'llamada', en, [3, 0.3, 1.6], 'resina')];
    if (i > hechos || (i === hechos && va === 'no')) return quieto(guardado);
    if (i < hechos) {
      if (mundo === null || !compila(lambda)) return quieto(guardado);
      const antes = mundoTras(lambda, sucesos.slice(0, i));
      if (!pasaDelTope(alLlegar(antes, suceso), suceso)) return quieto(guardado);
      if (antes.objetos[suceso.a]?.total !== 'fuera') return quieto(enElObjeto(suceso.a, 'total'));
      // Lo que se sumó en una variable se ha ido con ella.
      return mundo.acabado && !estaOcupado(estado, mundo) ? [] : quieto(enLaDeFuera('total'));
    }
    if (va === 'llega')
      return [ficha(id, 'llamada', [-1.5, Y.mesa, FILA.fuera], caida(String(suceso.con), 'resina'))];
    const noPuede = lambda.tope === null ? 'x > tope' : 'total += x';
    const dice = mundo === null ? noPuede : `x = ${String(suceso.con)}`;
    return [ficha(id, 'clase/operador', enLaFicha(0.5, dice), caida(dice, 'resina'), EN_MEDIO)];
  });
}

/** El tope que lee la función. Sale de donde lo guarde el objeto, o de la variable de fuera si solo guarda la dirección. */
function elTopeLeido(estado: Estado, mundo: Mundo): readonly Solido[] {
  const { va, objeto, mira } = estado;
  if (objeto !== 'todo') return [];
  const cual = enMarcha(estado)?.a ?? 0;
  const deFuera = mundo.objetos[cual]?.tope === 'fuera';
  const pieza = deFuera ? 'tope' : 'objeto/copia';
  const { material, tono } = deColor('tope');
  if (va !== 'compara') {
    const [x, y, z] = deFuera ? enLaDeFuera('tope') : enElObjeto(cual, 'tope');
    return [caja('leido', pieza, [x, y + 0.1, z], [OCHO * 0.9, ALTO * 0.7, 1.9], material, { tono })];
  }
  const dice = `tope = ${String(loQueVe(mundo, cual).tope)}`;
  return [
    ficha('leido', mira === 'clase/operador' ? mira : pieza, enLaFicha(6.6, dice), caida(dice, material), {
      ...EN_MEDIO,
      tono,
      luz: luzDe(estado)(pieza),
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => {
  const mundo = mundoDe(estado);
  return [
    ...ESCALONES,
    ...escrita(estado),
    ...generada(estado),
    ...(estado.lambda === null ? loDeLaVacia(estado) : []),
    ...(mundo === null
      ? []
      : [
          ...losObjetos(estado, mundo),
          ...lasDeFuera(estado, mundo),
          ...losHilos(estado, mundo),
          ...delObjeto(estado),
          ...elTopeLeido(estado, mundo),
        ]),
    ...laPizarra(estado),
    ...losNumeros(estado, mundo),
  ];
};

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
