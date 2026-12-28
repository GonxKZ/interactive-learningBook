/**
 * Un productor y un consumidor en dos máquinas a la vez. En una, la corutina tiene su propia pila. En la otra solo se
 * guarda, en un objeto, lo de cada función que sabe parar.
 */

/** Las auxiliares, de la que cede hacia fuera. */
export const AUXILIARES = ['entrega', 'envuelve', 'corta', 'pesa', 'elige'] as const;
export const PRODUCTOR = 'productor';
export const CONSUMIDOR = 'consumidor';
export const VALORES = ['pan', 'queso'] as const;

export interface Configuracion {
  /** Cuántas funciones hay entre el productor y el `ceder`, de 0 a 5. */
  readonly auxiliares: number;
  /** Las auxiliares que se han convertido en corutinas. */
  readonly corutinas: readonly string[];
}

export interface Fallo {
  readonly en: string;
  readonly porque: 'no-puede-parar' | 'no-puede-esperar';
}

export interface Maquina {
  /** Los marcos de la corutina que hay ahora en la pila en la que se ejecuta. */
  readonly marcos: readonly string[];
  /** Lo que hay en el montón. La que tiene pila no lo usa. */
  readonly objetos: readonly string[];
  /** Quién se está ejecutando. */
  readonly corre: string;
  /** El valor que acaba de salir y el consumidor no ha usado. */
  readonly entregando: string | null;
  readonly recibido: readonly string[];
  /** Cuánto ha habido que volver para que saliera el último valor. */
  readonly vueltas: number;
  readonly fallo: Fallo | null;
  readonly acabada: boolean;
}

/** Lo que va pasando, igual para las dos. */
export type Hito = 'crear' | 'seguir' | 'bajar' | 'ceder' | 'usar' | 'acabar';

export interface Estado extends Configuracion {
  readonly paso: number;
  readonly con: Maquina;
  readonly sin: Maquina;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  /** Convertir una función en corutina, o devolverla a como estaba. */
  | { readonly tipo: 'convertir'; readonly funcion: string };

/** Las funciones de la corutina, de la primera a la que cede. */
export const cadenaDe = ({ auxiliares }: Pick<Configuracion, 'auxiliares'>): readonly string[] => [
  PRODUCTOR,
  ...AUXILIARES.slice(0, auxiliares).toReversed(),
];

export const sabeParar = ({ corutinas }: Pick<Configuracion, 'corutinas'>, funcion: string): boolean =>
  funcion === PRODUCTOR || corutinas.includes(funcion);

/** Lo que falta por pasar. Bajar hasta la que cede solo es un paso la primera vez, y si hay a dónde. */
export function guionDe({ auxiliares }: Pick<Configuracion, 'auxiliares'>): readonly Hito[] {
  const baja: readonly Hito[] = auxiliares === 0 ? [] : ['bajar'];
  return ['crear', 'seguir', ...baja, 'ceder', 'usar', 'seguir', 'ceder', 'usar', 'acabar'];
}

const VACIA: Maquina = {
  marcos: [],
  objetos: [],
  corre: CONSUMIDOR,
  entregando: null,
  recibido: [],
  vueltas: 0,
  fallo: null,
  acabada: false,
};

export function iniciar({ auxiliares, corutinas }: Configuracion): Estado {
  const cuantas = Number.isFinite(auxiliares)
    ? Math.min(AUXILIARES.length, Math.max(0, Math.round(auxiliares)))
    : 0;
  return {
    auxiliares: cuantas,
    corutinas: AUXILIARES.filter((una) => corutinas.includes(una)),
    paso: 0,
    con: VACIA,
    sin: VACIA,
  };
}

/** El valor que toca, contando los que ya han salido. */
export const valorDe = ({ con }: Pick<Estado, 'con'>): string => VALORES[con.recibido.length] ?? '';

/** En su pila, una llamada es una llamada, y parar es cambiar de pila. */
function conPila(estado: Estado, hito: Hito): Maquina {
  const { con } = estado;
  const cadena = cadenaDe(estado);
  switch (hito) {
    case 'crear':
      return con;
    case 'seguir': {
      const marcos = con.marcos.length === 0 ? [PRODUCTOR] : con.marcos;
      return { ...con, marcos, corre: marcos.at(-1) ?? PRODUCTOR };
    }
    case 'bajar':
      return { ...con, marcos: cadena, corre: cadena.at(-1) ?? PRODUCTOR };
    case 'ceder':
      return { ...con, corre: CONSUMIDOR, entregando: valorDe(estado), vueltas: 1 };
    case 'usar':
      return { ...con, entregando: null, recibido: [...con.recibido, valorDe(estado)] };
    case 'acabar':
      return { ...con, marcos: [], corre: CONSUMIDOR, acabada: true };
  }
}

/** Baja de función en función hasta la que cede, o hasta la primera que no puede esperar a la siguiente. */
function bajarSinPila(estado: Estado): Maquina {
  const { sin } = estado;
  const cadena = cadenaDe(estado);
  const rota = cadena.findIndex((funcion, lugar) => {
    const llamada = cadena[lugar + 1];
    return llamada !== undefined && sabeParar(estado, llamada) && !sabeParar(estado, funcion);
  });
  const marcos = rota === -1 ? cadena : cadena.slice(0, rota + 1);
  return {
    ...sin,
    marcos,
    objetos: marcos.filter((funcion) => sabeParar(estado, funcion)),
    corre: marcos.at(-1) ?? PRODUCTOR,
    fallo: rota === -1 ? null : { en: cadena[rota] ?? PRODUCTOR, porque: 'no-puede-esperar' },
  };
}

function sinPila(estado: Estado, hito: Hito): Maquina {
  const { sin } = estado;
  if (sin.fallo !== null) return sin;
  const cadena = cadenaDe(estado);
  switch (hito) {
    case 'crear':
      return { ...sin, objetos: [PRODUCTOR] };
    case 'seguir': {
      // Vuelve a entrar en todas las que estaban a medias.
      const marcos = sin.objetos;
      return { ...sin, marcos, corre: marcos.at(-1) ?? PRODUCTOR };
    }
    case 'bajar':
      return bajarSinPila(estado);
    case 'ceder': {
      const cede = cadena.at(-1) ?? PRODUCTOR;
      return sabeParar(estado, cede)
        ? {
            ...sin,
            marcos: [],
            corre: CONSUMIDOR,
            entregando: valorDe(estado),
            vueltas: cadena.length,
          }
        : { ...sin, fallo: { en: cede, porque: 'no-puede-parar' } };
    }
    case 'usar':
      return { ...sin, entregando: null, recibido: [...sin.recibido, valorDe(estado)] };
    case 'acabar':
      return { ...sin, marcos: [], objetos: [], corre: CONSUMIDOR, acabada: true };
  }
}

export const hitoQueToca = (estado: Estado): Hito | null => guionDe(estado)[estado.paso] ?? null;

export function avanzar(estado: Estado, hito: Hito): Estado {
  return { ...estado, paso: estado.paso + 1, con: conPila(estado, hito), sin: sinPila(estado, hito) };
}

export const sePuedeConvertir = (estado: Estado, funcion: string): boolean =>
  funcion !== PRODUCTOR && cadenaDe(estado).includes(funcion);

export function convertir({ auxiliares, corutinas }: Estado, funcion: string): Estado {
  const demas = corutinas.filter((una) => una !== funcion);
  return iniciar({
    auxiliares,
    corutinas: demas.length < corutinas.length ? demas : [...corutinas, funcion],
  });
}
