/**
 * Una reserva de chispas con la lista de las apagadas guardada dentro de ellas, como la del ejemplo `muertas/`.
 *
 * En cada casilla hay unos bytes que se leen de dos maneras. Encendida, ahí está su posición. Apagada, el número de la
 * siguiente apagada. Si alguien apaga dos veces la misma, se acaba leyendo una posición como si fuera un número.
 */
export type Orden =
  | { readonly tipo: 'encender' }
  | { readonly tipo: 'apagar'; readonly casilla: number }
  | { readonly tipo: 'avanzar' };
export type Accion = Orden | { readonly tipo: 'seguir' };

/** Qué se hace cuando piden una y no queda ninguna apagada. */
export type SiNoCabe = 'no-nace' | 'corta';

export interface Configuracion {
  readonly caben: number;
  readonly siNoCabe: SiNoCabe;
  /** Si `apaga` mira antes si ya estaba apagada. */
  readonly comprueba: boolean;
  /** Lo que ocurre si nadie toca nada. */
  readonly guion: readonly Orden[];
}

export interface Casilla {
  /** Fotogramas que le quedan. Con 0 está apagada. */
  readonly queda: number;
  /** Con cuántos nació la que hay, o la última que hubo. */
  readonly vida: number;
  /** Qué chispa es, contando desde 1. Con 0, en esta casilla no ha nacido ninguna. */
  readonly chispa: number;
  /** Lo que sale al leer sus bytes como un número de casilla. */
  readonly siguiente: number;
}

export interface Estado {
  readonly casillas: readonly Casilla[];
  /** La primera de la lista. Si vale tanto como casillas hay, no queda ninguna apagada. */
  readonly libre: number;
  readonly siNoCabe: SiNoCabe;
  readonly comprueba: boolean;
  readonly pendientes: readonly Orden[];
  readonly fotograma: number;
  readonly nacidas: number;
  /** Las que alguien tiene por encendidas: las que han nacido menos las que se han apagado. */
  readonly deberian: number;
  /** Casillas que se han mirado para encontrar sitio, con la lista y buscando desde el principio. */
  readonly miradas: { readonly conLista: number; readonly buscando: number };
  readonly noNacidas: number;
  readonly cortadas: number;
}

export type Suceso =
  | {
      readonly tipo: 'nace';
      readonly casilla: number;
      readonly chispa: number;
      /** La chispa que seguía encendida en esa casilla, si la lista la daba por apagada. */
      readonly encimaDe: number | null;
      /** La que se ha cortado para hacerle sitio, y lo que le quedaba. */
      readonly cortada: { readonly chispa: number; readonly quedaba: number } | null;
      readonly buscando: number;
      readonly libre: number;
      readonly caben: number;
    }
  | { readonly tipo: 'no-cabe'; readonly caben: number }
  | { readonly tipo: 'fuera'; readonly libre: number; readonly caben: number }
  | {
      readonly tipo: 'se-apaga';
      readonly casilla: number;
      readonly chispa: number;
      readonly siguiente: number;
      readonly caben: number;
    }
  | { readonly tipo: 'otra-vez'; readonly casilla: number; readonly siguiente: number }
  | { readonly tipo: 'ya-lo-estaba'; readonly casilla: number }
  | {
      readonly tipo: 'avanza';
      readonly fotograma: number;
      readonly apagadas: readonly number[];
      readonly encendidas: readonly number[];
    }
  | { readonly tipo: 'no-existe'; readonly casilla: number }
  | { readonly tipo: 'nada-que-hacer' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export const CABEN = { minimo: 4, maximo: 10 } as const;

/** El 1,0 de una posición, leído como si fuera un número entero. Es el del programa `tercera.cpp`. */
export const UNA_POSICION = 1_065_353_216;

/** Los fotogramas que dura cada chispa, por orden de nacimiento. */
const VIDAS = [7, 4, 8, 5, 9, 6, 3, 8, 5, 7] as const;
export const vidaDe = (chispa: number): number => VIDAS[(chispa - 1) % VIDAS.length] ?? VIDAS[0];

export const estaEncendida = ({ queda }: Casilla): boolean => queda > 0;
export const encendidas = ({ casillas }: Pick<Estado, 'casillas'>): number =>
  casillas.filter(estaEncendida).length;

/** Al empezar, cada una lleva a la de al lado, y la última, a la que ya no existe. */
export const iniciar = ({ caben, siNoCabe, comprueba, guion }: Configuracion): Estado => ({
  casillas: Array.from({ length: caben }, (_, casilla) => ({
    queda: 0,
    vida: 0,
    chispa: 0,
    siguiente: casilla + 1,
  })),
  libre: 0,
  siNoCabe,
  comprueba,
  pendientes: guion,
  fotograma: 1,
  nacidas: 0,
  deberian: 0,
  miradas: { conLista: 0, buscando: 0 },
  noNacidas: 0,
  cortadas: 0,
});

const con = (casillas: readonly Casilla[], cual: number, nueva: Partial<Casilla>): readonly Casilla[] =>
  casillas.map((casilla, lugar) => (lugar === cual ? { ...casilla, ...nueva } : casilla));

/** Las que se miran yendo desde la primera hasta dar con una apagada. */
export function buscandoDesdeElPrincipio(casillas: readonly Casilla[]): number {
  const primera = casillas.findIndex((casilla) => !estaEncendida(casilla));
  return primera === -1 ? casillas.length : primera + 1;
}

/** La lista entera, desde la primera. Se para si se repite o si sale de la reserva. */
export function laLista({ casillas, libre }: Pick<Estado, 'casillas' | 'libre'>): readonly number[] {
  const lista: number[] = [];
  let cual = libre;
  while (cual < casillas.length && !lista.includes(cual)) {
    lista.push(cual);
    cual = casillas[cual]?.siguiente ?? casillas.length;
  }
  return lista;
}

/** Lo que hace `apaga`: la casilla pasa a ser la primera y guarda la que lo era. */
const alPrincipio = (estado: Estado, cual: number): Estado => ({
  ...estado,
  casillas: con(estado.casillas, cual, { queda: 0, siguiente: estado.libre }),
  libre: cual,
  deberian: Math.max(0, estado.deberian - 1),
});

function apagar(estado: Estado, cual: number): Paso {
  const casilla = estado.casillas[cual];
  const caben = estado.casillas.length;
  if (casilla === undefined) return { estado, sucesos: [{ tipo: 'no-existe', casilla: cual }] };
  if (estaEncendida(casilla))
    return {
      estado: alPrincipio(estado, cual),
      sucesos: [{ tipo: 'se-apaga', casilla: cual, chispa: casilla.chispa, siguiente: estado.libre, caben }],
    };
  if (estado.comprueba) return { estado, sucesos: [{ tipo: 'ya-lo-estaba', casilla: cual }] };
  // Nadie se da cuenta: se mete otra vez en la lista. Las que se tienen por encendidas no cambian.
  return {
    estado: { ...alPrincipio(estado, cual), deberian: estado.deberian },
    sucesos: [{ tipo: 'otra-vez', casilla: cual, siguiente: estado.libre }],
  };
}

/** La que menos le queda. Hay que mirarlas todas. */
const laQueMenosQueda = (casillas: readonly Casilla[]): number =>
  casillas.reduce(
    (menor, { queda }, lugar) => (queda < (casillas[menor]?.queda ?? Infinity) ? lugar : menor),
    0,
  );

function nacer(estado: Estado, cortada: { chispa: number; quedaba: number } | null, miradas: number): Paso {
  const { casillas, libre, nacidas } = estado;
  const caben = casillas.length;
  const sitio = casillas[libre];
  if (sitio === undefined) return { estado, sucesos: [{ tipo: 'fuera', libre, caben }] };
  const chispa = nacidas + 1;
  const vida = vidaDe(chispa);
  return {
    estado: {
      ...estado,
      casillas: con(casillas, libre, { queda: vida, vida, chispa, siguiente: UNA_POSICION }),
      libre: sitio.siguiente,
      nacidas: chispa,
      deberian: estado.deberian + 1,
      miradas: {
        conLista: estado.miradas.conLista + miradas,
        buscando: estado.miradas.buscando + buscandoDesdeElPrincipio(casillas),
      },
    },
    sucesos: [
      {
        tipo: 'nace',
        casilla: libre,
        chispa,
        encimaDe: estaEncendida(sitio) ? sitio.chispa : null,
        cortada,
        buscando: buscandoDesdeElPrincipio(casillas),
        libre: sitio.siguiente,
        caben,
      },
    ],
  };
}

function encender(estado: Estado): Paso {
  const { casillas, libre, siNoCabe } = estado;
  const caben = casillas.length;
  if (libre !== caben) return nacer(estado, null, 1);
  if (siNoCabe === 'no-nace')
    return { estado: { ...estado, noNacidas: estado.noNacidas + 1 }, sucesos: [{ tipo: 'no-cabe', caben }] };
  const cual = laQueMenosQueda(casillas);
  const { chispa = 0, queda = 0 } = casillas[cual] ?? {};
  return nacer(
    { ...alPrincipio(estado, cual), cortadas: estado.cortadas + 1 },
    { chispa, quedaba: queda },
    caben,
  );
}

/** Se recorre el array entero, y las que llegan a cero se apagan según se pasa por ellas. */
function avanzar(antes: Estado): Paso {
  const apagadas = antes.casillas.flatMap(({ queda }, lugar) => (queda === 1 ? [lugar] : []));
  const vivas = antes.casillas.flatMap(({ queda }, lugar) => (queda > 1 ? [lugar] : []));
  const fotograma = antes.fotograma + 1;
  const casillas = antes.casillas.map((casilla) =>
    casilla.queda > 1 ? { ...casilla, queda: casilla.queda - 1 } : casilla,
  );
  return {
    estado: apagadas.reduce(alPrincipio, { ...antes, casillas, fotograma }),
    sucesos: [{ tipo: 'avanza', fotograma, apagadas, encendidas: vivas }],
  };
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'seguir': {
      const [orden, ...pendientes] = estado.pendientes;
      return orden === undefined
        ? { estado, sucesos: [{ tipo: 'nada-que-hacer' }] }
        : reducir({ ...estado, pendientes }, orden);
    }
    case 'encender':
      return encender(estado);
    case 'apagar':
      return apagar(estado, accion.casilla);
    case 'avanzar':
      return avanzar(estado);
  }
}

export const siguiente = ({ pendientes }: Estado): Accion | null =>
  pendientes.length === 0 ? null : { tipo: 'seguir' };
