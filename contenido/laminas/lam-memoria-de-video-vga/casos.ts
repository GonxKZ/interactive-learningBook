/**
 * Una tarjeta VGA en modo X, reducida a lo que se ve en la lámina: las dieciséis primeras columnas de una línea,
 * repartidas entre los cuatro planos, y los registros que dicen qué se guarda y qué se lee.
 *
 * `leer` y `escribir` hacen lo que cuenta Abrash en los capítulos 24, 25, 28 y 47. Cada caso es un programa escrito con
 * ellas, y lo que se ve en cada paso es lo que la tarjeta tiene en ese momento.
 */

export const CUATRO = [0, 1, 2, 3] as const;
/** También hace de número de dirección: se dibujan cuatro. */
export type Plano = (typeof CUATRO)[number];
export type Cuatro<T> = readonly [T, T, T, T];

const cuatro = <T>(de: (plano: Plano) => T): Cuatro<T> => [de(0), de(1), de(2), de(3)];

// — Lo que hay en la imagen ————————————————————————————————————————————————————————————————————————————————————

export const CIELO = 1;
export const NUBE = 5;
/** El número de casilla que cambia de color en los ejemplos. */
export const EL_ROJO = 4;

/** Una cometa delante de una nube. Cada letra es un número de casilla, y el punto, el cielo. */
export const DIBUJO = [
  '...55545........',
  '..555442........',
  '....44422.......',
  '...4444222......',
  '....44422.......',
  '.....442........',
  '......4.........',
  '......3.........',
  '.......3........',
  '........3.3.....',
];
export const COLUMNAS = 16;

const enNumeros = (renglon: string): readonly number[] =>
  Array.from(renglon, (letra) => (letra === '.' ? CIELO : Number(letra)));

/** La primera línea, que es la que está dibujada en los planos. */
export const COMETA = enNumeros(DIBUJO[0] ?? '');
const con = (memoria: readonly number[], x: number, color: number): readonly number[] =>
  memoria.map((suyo, columna) => (columna === x ? color : suyo));
/** La misma línea antes de pintarle la punta a la cometa. */
const SIN_LA_PUNTA = con(COMETA, 6, NUBE);
/** Corrida unas columnas a la derecha. Con un número negativo, a la izquierda. Por donde falta entra cielo. */
const corrida = (linea: readonly number[], columnas: number): readonly number[] =>
  linea.map((_, x) => linea[x - columnas] ?? CIELO);

// — La tarjeta —————————————————————————————————————————————————————————————————————————————————————————————————

export interface Tarjeta {
  /** Un byte por columna. La columna `x` está en la dirección `x / 4`, en el plano que sobra. */
  readonly memoria: readonly number[];
  /** Un bit por plano: el primero es el del plano 0. */
  readonly mapMask: Cuatro<boolean>;
  readonly bitMask: number;
  readonly readMap: Plano;
  /** Los cuatro bytes de la última lectura. */
  readonly latches: Cuatro<number> | null;
}

/** Cuatro bits como los escribe un programa: el del plano 3 es el primero por la izquierda. */
export const bits = (texto: string): Cuatro<boolean> => cuatro((plano) => texto[3 - plano] === '1');

export const enLaDireccion = (memoria: readonly number[], direccion: Plano): Cuatro<number> =>
  cuatro((plano) => memoria[4 * direccion + plano] ?? CIELO);

/** El procesador lee: los cuatro bytes de la dirección se quedan en los latches. */
export const leer = (tarjeta: Tarjeta, direccion: Plano): Tarjeta => ({
  ...tarjeta,
  latches: enLaDireccion(tarjeta.memoria, direccion),
});

/** El byte que le llega de esa lectura es el del plano que dice el Read Map. */
export const recibe = ({ latches, readMap }: Tarjeta): number | undefined => latches?.[readMap];

/** El procesador escribe: cada plano con un 1 en el Map Mask guarda, bit a bit, lo del procesador o lo de su latch. */
export const escribir = (tarjeta: Tarjeta, direccion: Plano, byte: number): Tarjeta => ({
  ...tarjeta,
  memoria: tarjeta.memoria.map((color, x) => {
    if (Math.floor(x / 4) !== direccion || tarjeta.mapMask[x % 4] !== true) return color;
    return (byte & tarjeta.bitMask) | ((tarjeta.latches?.[x % 4] ?? 0) & ~tarjeta.bitMask);
  }),
});

// — Lo que enseña el monitor ———————————————————————————————————————————————————————————————————————————————————

/** Rojo, verde y azul, del 0 al 63. */
export type Color = readonly [number, number, number];
export const ROJO: Color = [63, 0, 0];
const VERDE: Color = [0, 63, 0];

export interface Pantalla {
  /** Los puntos de la primera fila. */
  readonly primera: readonly number[];
  /** Qué línea de la imagen es la primera que se ve. */
  readonly desde: 0 | 1;
  /** Cuántas columnas está corrida la imagen en cada fila. */
  readonly corrida: readonly number[];
  /** El color que tenía la casilla 4 cuando se pintó cada fila. */
  readonly cuatro: readonly Color[];
  /** La fila que está pintando el haz. Entre una imagen y la siguiente no hay ninguna. */
  readonly haz: number | null;
  /** Han salido puntos que no son en la fila del haz. */
  readonly nieve: boolean;
}

/** Las filas de encima del corte, como estaban, y las demás, como ahora. */
const conCorte = <T>(corte: number, antes: T, ahora: T): readonly T[] =>
  DIBUJO.map((_, fila) => (fila < corte ? antes : ahora));
const enTodas = <T>(valor: T): readonly T[] => conCorte(0, valor, valor);

/** Una imagen entera, pintada de una vez. */
const pantallaCon = (primera: readonly number[], mas: Partial<Pantalla> = {}): Pantalla => ({
  primera,
  desde: 0,
  corrida: enTodas(0),
  cuatro: enTodas(ROJO),
  haz: null,
  nieve: false,
  ...mas,
});

// — Un paso ————————————————————————————————————————————————————————————————————————————————————————————————————

export interface Estado {
  readonly tarjeta: Tarjeta;
  readonly pantalla: Pantalla;
  /** Los dos bytes de la dirección de inicio, y la copia que hizo la lectura al empezar la imagen. */
  readonly inicio: readonly [string, string];
  readonly copia: string;
  /** La dirección que está leyendo la tarjeta. Las que no se dibujan están a la derecha. */
  readonly lee: Plano | 'otras';
  /** Los cuatro bytes de su última lectura. */
  readonly sale: Cuatro<number>;
  /** El número ya ha llegado a la paleta. */
  readonly llega: boolean;
  /** Lo que hay en la casilla 4, si ya se ha mirado. */
  readonly casilla: Color | null;
  /** El byte que va o viene, y dónde está. Entregado, ya no queda nada de él fuera de los planos. */
  readonly byte: { readonly vale: string; readonly donde: 'procesador' | 'ventana' | 'entregado' };
  readonly dice: readonly [string, string];
  /** La dirección que se usa en la ventana. */
  readonly pide?: Plano;
  /** Las columnas que se acaban de escribir. */
  readonly nuevas: readonly number[];
  readonly luces: readonly string[];
}

const ENTREGADO: Estado['byte'] = { vale: '', donde: 'entregado' };
const enElProcesador = (color: number): Estado['byte'] => ({ vale: String(color), donde: 'procesador' });
const enLaVentana = (color: number): Estado['byte'] => ({ vale: String(color), donde: 'ventana' });

/** Se ha pintado la punta de la cometa y se está viendo. */
export const REPOSO: Estado = {
  tarjeta: leer({ memoria: COMETA, mapMask: bits('0100'), bitMask: 0xff, readMap: 0, latches: null }, 1),
  pantalla: pantallaCon(COMETA),
  inicio: ['00', '00'],
  copia: '0000',
  lee: 1,
  sale: enLaDireccion(COMETA, 1),
  llega: true,
  casilla: ROJO,
  byte: ENTREGADO,
  dice: ['6/4 = 1', 'resto 2'],
  nuevas: [],
  luces: [],
};

const conTarjeta = (estado: Estado, cambio: Partial<Tarjeta>): Estado => ({
  ...estado,
  tarjeta: { ...estado.tarjeta, ...cambio },
});
/** La lectura ha vuelto a pasar por la línea, y en el monitor está lo que hay en la memoria. */
const yaSeVe = (estado: Estado): Estado => ({
  ...estado,
  pantalla: { ...estado.pantalla, primera: estado.tarjeta.memoria },
  sale: enLaDireccion(estado.tarjeta.memoria, 1),
});
/** Un byte del procesador ha llegado a una dirección. */
const escrito = (estado: Estado, direccion: Plano, byte: number): Estado => {
  const tarjeta = escribir(estado.tarjeta, direccion, byte);
  return {
    ...estado,
    tarjeta,
    byte: ENTREGADO,
    pide: direccion,
    nuevas: tarjeta.memoria.flatMap((color, x) => (color === estado.tarjeta.memoria[x] ? [] : [x])),
  };
};

// Pintar.

const SIN_PINTAR: Estado = {
  ...REPOSO,
  tarjeta: { ...REPOSO.tarjeta, memoria: SIN_LA_PUNTA, mapMask: bits('1111'), latches: null },
  pantalla: pantallaCon(SIN_LA_PUNTA),
  sale: enLaDireccion(SIN_LA_PUNTA, 1),
  byte: enElProcesador(EL_ROJO),
};
const unPixel = (): readonly Estado[] => {
  const elegido = conTarjeta(SIN_PINTAR, { mapMask: bits('0100') });
  const guardado = escrito(elegido, 1, EL_ROJO);
  return [
    { ...SIN_PINTAR, luces: ['procesador'] },
    { ...elegido, luces: ['map-mask'] },
    { ...elegido, byte: enLaVentana(EL_ROJO), pide: 1, luces: ['ventana'] },
    guardado,
    { ...yaSeVe(guardado), luces: ['lector', 'punto'] },
  ];
};

const cuatroDeGolpe = (): readonly Estado[] => {
  const alEmpezar: Estado = { ...REPOSO, byte: enElProcesador(EL_ROJO), dice: ['4 a 7', 'en rojo'] };
  const abiertas = conTarjeta(alEmpezar, { mapMask: bits('1111') });
  const guardado: Estado = { ...escrito(abiertas, 1, EL_ROJO), nuevas: [4, 5, 6, 7] };
  return [
    { ...alEmpezar, luces: ['procesador'] },
    { ...abiertas, luces: ['map-mask'] },
    { ...abiertas, byte: enLaVentana(EL_ROJO), pide: 1, luces: ['ventana'] },
    guardado,
    { ...yaSeVe(guardado), luces: ['lector', 'punto'] },
  ];
};

const nadieLoGuarda = (): readonly Estado[] => {
  const cerradas = conTarjeta(
    { ...REPOSO, byte: enElProcesador(EL_ROJO), dice: ['escribe', 'en la 1'] },
    { mapMask: bits('0000') },
  );
  return [
    { ...cerradas, luces: ['map-mask'] },
    { ...cerradas, byte: enLaVentana(EL_ROJO), pide: 1, luces: ['ventana'] },
    { ...escrito(cerradas, 1, EL_ROJO), luces: ['map-mask'] },
  ];
};

/** De la columna 3 a la 13: la primera dirección y la última, con media máscara. */
const unTramo = (): readonly Estado[] => {
  const alEmpezar: Estado = { ...REPOSO, byte: enElProcesador(EL_ROJO), dice: ['3 a 13', 'en rojo'] };
  const con1000 = conTarjeta({ ...alEmpezar, dice: ['máscara', '1000'] }, { mapMask: bits('1000') });
  const izquierda = escrito(con1000, 0, EL_ROJO);
  const con1111 = conTarjeta({ ...izquierda, dice: ['máscara', '1111'] }, { mapMask: bits('1111') });
  const centro = escrito(escrito(con1111, 1, EL_ROJO), 2, EL_ROJO);
  const con0011 = conTarjeta({ ...centro, dice: ['máscara', '0011'] }, { mapMask: bits('0011') });
  const derecha = escrito(con0011, 3, EL_ROJO);
  return [
    { ...alEmpezar, luces: ['procesador'] },
    { ...izquierda, nuevas: [3], luces: ['map-mask', 'pide'] },
    { ...centro, nuevas: [4, 5, 6, 7, 8, 9, 10, 11], luces: ['map-mask', 'pide'] },
    { ...derecha, nuevas: [12, 13], luces: ['map-mask', 'pide'] },
    { ...yaSeVe(derecha), nuevas: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], luces: ['punto'] },
  ];
};

// Leer y copiar.

const leerUnPixel = (): readonly Estado[] => {
  const alEmpezar = conTarjeta(REPOSO, { latches: null });
  const elegido = conTarjeta(alEmpezar, { readMap: 2 });
  const leido: Estado = { ...elegido, tarjeta: leer(elegido.tarjeta, 1), pide: 1 };
  return [
    { ...alEmpezar, luces: ['procesador'] },
    { ...elegido, luces: ['read-map'] },
    { ...leido, luces: ['latches', 'pide'] },
    {
      ...leido,
      byte: enElProcesador(recibe(leido.tarjeta) ?? CIELO),
      dice: ['recibe', 'un 4'],
      luces: ['procesador', 'read-map'],
    },
  ];
};

/** Todo a 0 en el Bit Mask y los cuatro planos abiertos: se guarda lo que haya en los latches. */
const ANTES_DE_COPIAR = conTarjeta(REPOSO, { mapMask: bits('1111'), bitMask: 0, latches: null });

const copiarCuatro = (): readonly Estado[] => {
  const leyendo: Estado = { ...ANTES_DE_COPIAR, dice: ['lee', 'la 1'], pide: 1 };
  const leido: Estado = { ...leyendo, tarjeta: leer(leyendo.tarjeta, 1) };
  const escribiendo: Estado = { ...leido, dice: ['escribe', 'en la 3'], pide: 3 };
  const copiado = escrito(escribiendo, 3, 0);
  return [
    { ...ANTES_DE_COPIAR, dice: ['pone', 'todo a 0'], luces: ['bit-mask'] },
    { ...leyendo, luces: ['procesador', 'pide'] },
    { ...leido, luces: ['latches'] },
    { ...escribiendo, luces: ['procesador', 'pide'] },
    { ...copiado, nuevas: [12, 13, 14, 15], luces: ['latches'] },
    { ...yaSeVe(copiado), nuevas: [12, 13, 14, 15], luces: ['punto'] },
  ];
};

/** De las columnas 4 a 7 a las 9 a 12. El 4 no deja resto y el 9 deja 1. */
const restosDistintos = (): readonly Estado[] => {
  const alEmpezar: Estado = { ...ANTES_DE_COPIAR, dice: ['de la 4', 'a la 9'] };
  const leido: Estado = { ...alEmpezar, tarjeta: leer(alEmpezar.tarjeta, 1), pide: 1 };
  const torcido = escrito(leido, 2, 0);
  /** De uno en uno: se lee de un plano y se escribe en el que le toca a la columna de destino. */
  const unoAUno = (estado: Estado, plano: Plano): Estado => {
    const destino = 9 + plano;
    const leyendo = leer({ ...estado.tarjeta, bitMask: 0xff, readMap: plano }, 1);
    const tarjeta = { ...leyendo, mapMask: cuatro((otro) => otro === destino % 4) };
    return escrito({ ...estado, tarjeta }, destino < 12 ? 2 : 3, recibe(tarjeta) ?? CIELO);
  };
  const elPrimero = unoAUno(leido, 0);
  const todos = CUATRO.reduce(unoAUno, leido);
  return [
    { ...alEmpezar, luces: ['procesador'] },
    { ...leido, luces: ['latches', 'pide'] },
    { ...torcido, nuevas: [8, 9, 10, 11], luces: ['latches', 'pide'] },
    { ...elPrimero, dice: ['del 0', 'al 1'], luces: ['read-map', 'map-mask'] },
    { ...todos, dice: ['y así', 'los 4'], nuevas: [9, 10, 11, 12], luces: ['read-map', 'map-mask'] },
  ];
};

const olvidarElBitMask = (): readonly Estado[] => {
  const alEmpezar: Estado = {
    ...conTarjeta(REPOSO, { mapMask: bits('1111'), bitMask: 0 }),
    byte: enElProcesador(EL_ROJO),
    dice: ['9/4 = 2', 'resto 1'],
  };
  const elegido = conTarjeta(alEmpezar, { mapMask: bits('0010') });
  const olvidado = escrito(elegido, 2, EL_ROJO);
  const devuelto = conTarjeta(elegido, { bitMask: 0xff });
  return [
    { ...alEmpezar, luces: ['procesador'] },
    { ...elegido, luces: ['map-mask'] },
    { ...elegido, byte: enLaVentana(EL_ROJO), pide: 2, luces: ['ventana'] },
    { ...olvidado, nuevas: [9], luces: ['latches'] },
    { ...escrito(devuelto, 2, EL_ROJO), nuevas: [9], luces: ['bit-mask'] },
  ];
};

// Leer la imagen.

const hastaElColor = (): readonly Estado[] => {
  /** El haz va por la columna 6: de ahí a la derecha todavía no hay nada pintado. */
  const aMedias = COMETA.map((color, x) => (x < 6 ? color : CIELO));
  const leido: Estado = {
    ...REPOSO,
    pantalla: pantallaCon(aMedias, { haz: 0 }),
    llega: false,
    casilla: null,
    luces: ['lector'],
  };
  const buscado: Estado = { ...leido, llega: true, luces: ['sale', 'dac'] };
  const mirado: Estado = { ...buscado, casilla: ROJO, luces: ['casilla'] };
  return [
    leido,
    buscado,
    mirado,
    { ...mirado, pantalla: pantallaCon(COMETA, { haz: 0 }), nuevas: [6], luces: ['casilla', 'punto'] },
  ];
};

const cambiarLaCasilla = (): readonly Estado[] => {
  const corte = 3;
  const alEmpezar: Estado = {
    ...REPOSO,
    pantalla: pantallaCon(COMETA, { haz: corte }),
    dice: ['casilla', '4'],
  };
  const cambiada: Estado = { ...alEmpezar, casilla: VERDE, dice: ['0, 63', 'y 0'] };
  return [
    { ...alEmpezar, luces: ['procesador'] },
    { ...cambiada, luces: ['casilla'] },
    {
      ...cambiada,
      pantalla: pantallaCon(COMETA, { cuatro: conCorte(corte, ROJO, VERDE) }),
      luces: ['punto'],
    },
    { ...cambiada, pantalla: pantallaCon(COMETA, { cuatro: enTodas(VERDE) }), luces: ['punto'] },
  ];
};

const nieve = (): readonly Estado[] => {
  const pintando: Estado = { ...REPOSO, pantalla: pantallaCon(COMETA, { haz: 6 }), dice: ['casilla', '4'] };
  const escribiendo: Estado = { ...pintando, casilla: VERDE, dice: ['0, 63', 'y 0'] };
  return [
    { ...pintando, luces: ['dac'] },
    { ...escribiendo, luces: ['casilla'] },
    {
      ...escribiendo,
      pantalla: pantallaCon(COMETA, { haz: 6, nieve: true }),
      luces: [],
    },
    {
      ...escribiendo,
      dice: ['espera', 'abajo'],
      pantalla: pantallaCon(COMETA, { cuatro: enTodas(VERDE) }),
      luces: ['punto'],
    },
  ];
};

const cambiarElInicio = (): readonly Estado[] => {
  const alEmpezar: Estado = {
    ...REPOSO,
    inicio: ['00', '01'],
    lee: 0,
    sale: enLaDireccion(COMETA, 0),
    pantalla: pantallaCon(COMETA, { haz: 5 }),
    dice: ['inicio', '0001'],
  };
  const acabada: Estado = { ...alEmpezar, pantalla: pantallaCon(COMETA) };
  const copiada: Estado = { ...acabada, copia: '0001', lee: 1, sale: enLaDireccion(COMETA, 1) };
  return [
    { ...alEmpezar, luces: ['inicio'] },
    { ...acabada, luces: ['punto'] },
    { ...copiada, luces: ['copia', 'lector'] },
    {
      ...copiada,
      pantalla: pantallaCon(corrida(COMETA, -4), { corrida: enTodas(-4) }),
      luces: ['punto'],
    },
  ];
};

/** La página nueva empieza en 4b00 y se quiere ver desde su segunda línea, que son 80 direcciones más: 4b50. */
const medioInicio = (): readonly Estado[] => {
  const mueve = 2;
  const nueva = corrida(COMETA, mueve);
  const alEmpezar: Estado = {
    ...REPOSO,
    pantalla: pantallaCon(COMETA, { haz: 8 }),
    dice: ['a la', '4b50'],
  };
  const elAlto: Estado = { ...alEmpezar, inicio: ['4b', '00'] };
  const copiado: Estado = {
    ...elAlto,
    copia: '4b00',
    lee: 'otras',
    sale: enLaDireccion(nueva, 1),
    pantalla: pantallaCon(COMETA),
  };
  const elBajo: Estado = { ...copiado, inicio: ['4b', '50'] };
  const segunda = corrida(enNumeros(DIBUJO[1] ?? ''), mueve);
  return [
    { ...alEmpezar, luces: ['procesador'] },
    { ...elAlto, luces: ['inicio'] },
    { ...copiado, luces: ['copia'] },
    { ...elBajo, luces: ['inicio'] },
    { ...elBajo, pantalla: pantallaCon(nueva, { corrida: enTodas(mueve) }), luces: ['punto'] },
    {
      ...elBajo,
      copia: '4b50',
      sale: enLaDireccion(segunda, 1),
      pantalla: pantallaCon(segunda, { corrida: enTodas(mueve), desde: 1 }),
      luces: ['punto'],
    },
  ];
};

/**
 * La cometa se mueve dos columnas en cada imagen. El monitor enseña la página que empieza en 4b00, y el programa prepara la
 * siguiente en la que empieza en 0, donde todavía está la cometa de hace dos imágenes.
 */
const cambiarDePagina = (): readonly Estado[] => {
  const [seVe, sigue] = [corrida(COMETA, 2), corrida(COMETA, 4)];
  const alEmpezar: Estado = {
    ...REPOSO,
    inicio: ['4b', '00'],
    copia: '4b00',
    lee: 'otras',
    sale: enLaDireccion(seVe, 1),
    pantalla: pantallaCon(seVe, { corrida: enTodas(2), haz: 2 }),
    dice: ['dibuja', 'en la 0'],
  };
  const dibujada: Estado = {
    ...conTarjeta(alEmpezar, { memoria: sigue }),
    pantalla: { ...alEmpezar.pantalla, haz: 5 },
  };
  const pedida: Estado = {
    ...dibujada,
    inicio: ['00', '00'],
    pantalla: { ...alEmpezar.pantalla, haz: 8 },
    dice: ['pone', '00'],
  };
  const copiada: Estado = {
    ...pedida,
    copia: '0000',
    lee: 1,
    sale: enLaDireccion(sigue, 1),
    pantalla: { ...alEmpezar.pantalla, haz: null },
  };
  return [
    { ...alEmpezar, luces: ['copia', 'lector'] },
    { ...dibujada, nuevas: [3, 4, 5, 6, 7, 8, 9, 10, 11], luces: ['procesador'] },
    { ...pedida, luces: ['inicio'] },
    { ...copiada, luces: ['copia', 'lector'] },
    { ...copiada, pantalla: pantallaCon(sigue, { corrida: enTodas(4) }), luces: ['punto'] },
  ];
};

const dibujarDondeSeVe = (): readonly Estado[] => {
  const [corte, mueve] = [5, 4];
  const aMedias: Estado = {
    ...REPOSO,
    pantalla: pantallaCon(COMETA, { haz: corte }),
    dice: ['mueve', '4 col.'],
  };
  const movida = conTarjeta(aMedias, { memoria: corrida(COMETA, mueve) });
  return [
    aMedias,
    { ...movida, nuevas: [3, 4, 5, 6, 7, 8, 9, 10, 11], luces: ['procesador'] },
    { ...movida, pantalla: pantallaCon(COMETA, { corrida: conCorte(corte, 0, mueve) }), luces: ['punto'] },
    {
      ...yaSeVe(movida),
      pantalla: pantallaCon(movida.tarjeta.memoria, { corrida: enTodas(mueve) }),
      luces: ['punto'],
    },
  ];
};

const esperarTurno = (): readonly Estado[] => {
  const llegando: Estado = {
    ...conTarjeta(SIN_PINTAR, { mapMask: bits('0100') }),
    pantalla: pantallaCon(SIN_LA_PUNTA, { haz: 0 }),
    byte: enLaVentana(EL_ROJO),
    pide: 1,
    lee: 0,
    sale: enLaDireccion(SIN_LA_PUNTA, 0),
    dice: ['escribe', 'en la 1'],
  };
  const esperando: Estado = {
    ...llegando,
    lee: 1,
    sale: enLaDireccion(SIN_LA_PUNTA, 1),
    dice: ['espera', 'su turno'],
  };
  const dentro: Estado = {
    ...escrito(esperando, 1, EL_ROJO),
    lee: 2,
    sale: enLaDireccion(SIN_LA_PUNTA, 2),
    dice: ['ya', 'puede'],
  };
  return [
    { ...llegando, luces: ['ventana'] },
    { ...esperando, luces: ['lector', 'procesador'] },
    dentro,
    { ...yaSeVe(dentro), lee: 1, pantalla: pantallaCon(COMETA), luces: ['punto'] },
  ];
};

/** Un estado por cada paso de cada recorrido de `lamina.ts`. */
export const CASOS: Readonly<Record<string, readonly Estado[]>> = {
  'un-pixel': unPixel(),
  'cuatro-de-golpe': cuatroDeGolpe(),
  'nadie-lo-guarda': nadieLoGuarda(),
  'un-tramo': unTramo(),
  'leer-un-pixel': leerUnPixel(),
  'copiar-cuatro': copiarCuatro(),
  'restos-distintos': restosDistintos(),
  'olvidar-el-bit-mask': olvidarElBitMask(),
  'esperar-turno': esperarTurno(),
  'dibujar-donde-se-ve': dibujarDondeSeVe(),
  'cambiar-de-pagina': cambiarDePagina(),
  'cambiar-el-inicio': cambiarElInicio(),
  'medio-inicio': medioInicio(),
  'hasta-el-color': hastaElColor(),
  'cambiar-la-casilla': cambiarLaCasilla(),
  nieve: nieve(),
};
