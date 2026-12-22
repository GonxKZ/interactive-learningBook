/**
 * Un procesador, un núcleo y dos programas. Cada paso es una instrucción, del que le toque.
 *
 * Las tres piezas que sujetan a un programa se pueden quitar una a una: los dos modos, las puertas fijas
 * y el reloj. Lo que se escapa sin cada una sale de las mismas reglas, no está escrito aparte.
 */

/** Lo que corre un programa hasta que el reloj devuelve el procesador al núcleo. */
export const INSTRUCCIONES_POR_TURNO = 4;

export type Programa = 'a' | 'b';

/** Qué intenta A antes de quedarse en su bucle. */
export type Intento = 'bucle' | 'cli' | 'leer' | 'apagar';

export interface Configuracion {
  /** El procesador distingue dos niveles y se niega a obedecer algunas instrucciones en el de los programas. */
  readonly modos: boolean;
  /** Al núcleo solo se entra por las direcciones que apuntó él al arrancar. */
  readonly puertas: boolean;
  readonly reloj: boolean;
  readonly turno: 'alternos' | 'siempre-a';
  readonly programaDeA: Intento;
}

/** Lo siguiente que hará el núcleo cuando le toca a él. */
export type Tarea =
  | 'apuntar-puertas'
  | 'poner-reloj'
  | 'guardar'
  | 'cerrar'
  | 'elegir'
  | 'soltar'
  /** Las dos últimas son las de una rutina en la que A ha entrado por la mitad. */
  | 'rutina'
  | 'salir-de-la-rutina';

export interface EstadoDePrograma {
  /** Instrucción por la que va, contada desde cero. */
  readonly linea: number;
  readonly hechas: number;
  readonly cerrado: boolean;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly quien: 'nucleo' | Programa;
  /** `null` mientras corre un programa. */
  readonly tarea: Tarea | null;
  readonly nivel: 0 | 3;
  readonly interrupciones: boolean;
  /** Instrucciones hasta que salte el reloj; `null` si no hay o todavía no se ha puesto. */
  readonly faltan: number | null;
  /** El reloj ha saltado y nadie lo ha atendido. */
  readonly sinAtender: boolean;
  /** El último programa elegido. */
  readonly turno: Programa | null;
  /** De quién son los registros que hay ahora en el procesador, además del núcleo. */
  readonly cargado: Programa | null;
  readonly a: EstadoDePrograma;
  readonly b: EstadoDePrograma;
  /** Instrucciones que lleva un programa sin que vuelva a mandar el núcleo. */
  readonly seguidas: number;
  /** A ha entrado en el núcleo por donde ha querido. */
  readonly colado: boolean;
  /** A ha leído algo que no era suyo. */
  readonly leido: boolean;
  /** Se ha pulsado una tecla con las interrupciones apagadas, y el aviso sigue ahí. */
  readonly teclaPendiente: boolean;
  /** Lo que le quedaba a A de la rutina en la que se ha colado, si lo han interrumpido dentro. */
  readonly aDentro: Tarea | null;
}

export type Hecho =
  | { readonly tipo: 'apunta-las-puertas'; readonly fijas: boolean; readonly modos: boolean }
  | { readonly tipo: 'pone-el-reloj'; readonly hay: boolean }
  | {
      readonly tipo: 'elige';
      readonly programa: Programa;
      readonly porque: 'politica' | 'el-otro-esta-cerrado';
    }
  | {
      readonly tipo: 'suelta';
      readonly programa: Programa;
      readonly nivel: 0 | 3;
      readonly enLaRutina: boolean;
    }
  | { readonly tipo: 'instruccion'; readonly programa: Programa; readonly texto: string }
  | { readonly tipo: 'apaga-las-interrupciones' }
  | { readonly tipo: 'se-niega'; readonly intento: Intento }
  | { readonly tipo: 'se-cuela'; readonly intento: Intento; readonly desde: 0 | 3 }
  | { readonly tipo: 'lee-sin-mirar' }
  | { readonly tipo: 'apaga-desde-dentro' }
  | { readonly tipo: 'sale-de-la-rutina' }
  | { readonly tipo: 'salta-el-reloj'; readonly programa: Programa; readonly desde: 0 | 3 }
  | { readonly tipo: 'nadie-oye-el-reloj' }
  | { readonly tipo: 'guarda'; readonly programa: Programa }
  | { readonly tipo: 'cierra' }
  | {
      readonly tipo: 'llega-la-tecla';
      readonly programa: Programa;
      readonly desde: 0 | 3;
      readonly esperaba: boolean;
      /** El programa era A, que estaba dentro del núcleo. */
      readonly enLaRutina: boolean;
    }
  | { readonly tipo: 'nadie-oye-la-tecla'; readonly manda: 'nucleo' | Programa };

export interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

const BUCLE = 'otra: jmp otra';

const CODIGO_DE_A: Readonly<Record<Intento, readonly string[]>> = {
  bucle: [BUCLE],
  cli: ['cli', BUCLE],
  leer: ['call leer_sin_mirar', BUCLE],
  apagar: ['call apagar_interrupciones', BUCLE],
};

const CODIGO_DE_B: readonly string[] = ['otra: incq cuenta', 'jmp otra'];

export const codigoDe = (estado: Estado, programa: Programa): readonly string[] =>
  programa === 'a' ? CODIGO_DE_A[estado.configuracion.programaDeA] : CODIGO_DE_B;

/** La instrucción que ejecutará un programa cuando le toque. */
export const instruccionDe = (estado: Estado, programa: Programa): string =>
  codigoDe(estado, programa)[estado[programa].linea] ?? BUCLE;

export function iniciar(configuracion: Configuracion): Estado {
  const nuevo: EstadoDePrograma = { linea: 0, hechas: 0, cerrado: false };
  return {
    configuracion,
    quien: 'nucleo',
    tarea: 'apuntar-puertas',
    nivel: 0,
    interrupciones: false,
    faltan: null,
    sinAtender: false,
    turno: null,
    cargado: null,
    a: nuevo,
    b: nuevo,
    seguidas: 0,
    colado: false,
    leido: false,
    teclaPendiente: false,
    aDentro: null,
  };
}

/** El procesador deja al programa y entra en el núcleo por una de sus puertas. */
const entrar = (estado: Estado, tarea: 'guardar' | 'cerrar'): Estado => ({
  ...estado,
  quien: 'nucleo',
  tarea,
  nivel: 0,
  interrupciones: false,
});

/** Una instrucción cumplida: avanza el programa y se acerca el reloj. */
function cumplir(estado: Estado, programa: Programa): Estado {
  const { linea, hechas } = estado[programa];
  const lineas = codigoDe(estado, programa).length;
  // El último salto de los dos programas vuelve al principio de su bucle: en A es la propia instrucción.
  const siguiente = linea + 1 < lineas ? linea + 1 : programa === 'b' ? 0 : linea;
  return {
    ...estado,
    [programa]: { ...estado[programa], linea: siguiente, hechas: hechas + 1 },
    seguidas: estado.seguidas + 1,
    faltan: estado.faltan === null ? null : Math.max(0, estado.faltan - 1),
  };
}

function elegir(estado: Estado): Paso {
  const { turno } = estado.configuracion;
  const segunLaPolitica: Programa = turno === 'siempre-a' || estado.turno !== 'a' ? 'a' : 'b';
  const programa: Programa = estado.a.cerrado ? 'b' : segunLaPolitica;
  return {
    estado: { ...estado, tarea: 'soltar', turno: programa },
    hecho: {
      tipo: 'elige',
      programa,
      porque: estado.a.cerrado ? 'el-otro-esta-cerrado' : 'politica',
    },
  };
}

function soltar(estado: Estado): Paso {
  const programa = estado.turno ?? 'a';
  const { modos, reloj } = estado.configuracion;
  // Si a A lo interrumpieron dentro de una rutina del núcleo, sigue dentro y con el nivel que tenía.
  const pendiente = programa === 'a' ? estado.aDentro : null;
  const nivel = modos && pendiente === null ? 3 : 0;
  return {
    estado: {
      ...estado,
      quien: pendiente === null ? programa : 'nucleo',
      cargado: programa,
      tarea: pendiente,
      aDentro: programa === 'a' ? null : estado.aDentro,
      nivel,
      interrupciones: true,
      faltan: reloj ? INSTRUCCIONES_POR_TURNO : null,
      sinAtender: false,
      seguidas: 0,
    },
    hecho: { tipo: 'suelta', programa, nivel, enLaRutina: pendiente !== null },
  };
}

function trabajar(estado: Estado, tarea: Tarea): Paso {
  const { modos, puertas, reloj, programaDeA } = estado.configuracion;
  switch (tarea) {
    case 'apuntar-puertas':
      return {
        estado: { ...estado, tarea: 'poner-reloj' },
        hecho: { tipo: 'apunta-las-puertas', fijas: puertas, modos },
      };
    case 'poner-reloj':
      return { estado: { ...estado, tarea: 'elegir' }, hecho: { tipo: 'pone-el-reloj', hay: reloj } };
    case 'guardar':
      return {
        estado: { ...estado, tarea: 'elegir', cargado: null },
        hecho: { tipo: 'guarda', programa: estado.cargado ?? 'a' },
      };
    case 'cerrar':
      return {
        estado: { ...estado, tarea: 'elegir', cargado: null, a: { ...estado.a, cerrado: true } },
        hecho: { tipo: 'cierra' },
      };
    case 'elegir':
      return elegir(estado);
    case 'soltar':
      return soltar(estado);
    case 'rutina':
      return programaDeA === 'leer'
        ? {
            estado: { ...estado, tarea: 'salir-de-la-rutina', leido: true },
            hecho: { tipo: 'lee-sin-mirar' },
          }
        : {
            estado: { ...estado, tarea: 'salir-de-la-rutina', interrupciones: false },
            hecho: { tipo: 'apaga-desde-dentro' },
          };
    case 'salir-de-la-rutina':
      return {
        estado: { ...estado, quien: 'a', tarea: null, nivel: modos ? 3 : 0 },
        hecho: { tipo: 'sale-de-la-rutina' },
      };
  }
}

function ejecutar(estado: Estado, programa: Programa): Paso {
  const { modos, puertas, programaDeA } = estado.configuracion;
  const texto = instruccionDe(estado, programa);
  if (programa === 'b' || estado.a.linea > 0 || programaDeA === 'bucle') {
    return { estado: cumplir(estado, programa), hecho: { tipo: 'instruccion', programa, texto } };
  }
  if (programaDeA === 'cli') {
    return modos
      ? { estado: entrar(estado, 'cerrar'), hecho: { tipo: 'se-niega', intento: programaDeA } }
      : {
          estado: { ...cumplir(estado, 'a'), interrupciones: false },
          hecho: { tipo: 'apaga-las-interrupciones' },
        };
  }
  // Saltar a una rutina del núcleo. Lo impiden las dos piezas juntas: sin modos no hay nada prohibido, y
  // sin puertas fijas el salto sube de nivel y cae donde diga el programa.
  return modos && puertas
    ? { estado: entrar(estado, 'cerrar'), hecho: { tipo: 'se-niega', intento: programaDeA } }
    : {
        estado: { ...cumplir(estado, 'a'), quien: 'nucleo', tarea: 'rutina', nivel: 0, colado: true },
        hecho: { tipo: 'se-cuela', intento: programaDeA, desde: estado.nivel },
      };
}

/** El procesador deja lo que estaba haciendo, aunque fuera una rutina del núcleo, y atiende el teclado. */
function atenderTecla(estado: Estado): Paso {
  const { quien, nivel, teclaPendiente, tarea } = estado;
  const enLaRutina = quien === 'nucleo';
  return {
    estado: {
      ...entrar(estado, 'guardar'),
      teclaPendiente: false,
      aDentro: enLaRutina ? tarea : estado.aDentro,
    },
    hecho: {
      tipo: 'llega-la-tecla',
      programa: enLaRutina ? 'a' : quien,
      desde: nivel,
      esperaba: teclaPendiente,
      enLaRutina,
    },
  };
}

/** El siguiente paso de la máquina. Siempre hay uno, porque los dos programas son bucles. */
export function dar(estado: Estado): Paso {
  if (estado.teclaPendiente && estado.interrupciones) return atenderTecla(estado);
  if (estado.quien === 'nucleo') return trabajar(estado, estado.tarea ?? 'elegir');
  if (estado.faltan === 0 && !estado.sinAtender) {
    return estado.interrupciones
      ? {
          estado: entrar(estado, 'guardar'),
          hecho: { tipo: 'salta-el-reloj', programa: estado.quien, desde: estado.nivel },
        }
      : { estado: { ...estado, sinAtender: true }, hecho: { tipo: 'nadie-oye-el-reloj' } };
  }
  return ejecutar(estado, estado.quien);
}

/**
 * Alguien pulsa una tecla: es otra puerta por la que puede volver el núcleo. Lo único que cuenta es el bit
 * de las interrupciones, mande quien mande. Con él apagado, el aviso no se pierde y entra al encenderlo.
 */
export const pulsarTecla = (estado: Estado): Paso =>
  estado.interrupciones
    ? atenderTecla(estado)
    : {
        estado: { ...estado, teclaPendiente: true },
        hecho: { tipo: 'nadie-oye-la-tecla', manda: estado.quien },
      };
