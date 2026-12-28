/**
 * El bucle de eventos de Node con sus dos colas. Lo que está en marcha llega hasta el final sin que nada se cuele.
 * Después sale la primera microtarea, y otra, hasta que no quede ninguna. Solo entonces suena un temporizador.
 */
import { leer } from './programa.ts';
import type { Funcion, Programa, Sentencia, Texto } from './programa.ts';

/** Los parámetros de una función con lo que se le ha dado. */
export type Valores = Readonly<Record<string, string>>;

/** Una llamada a medias: qué función es y por qué sentencia va. */
export interface Marco {
  readonly funcion: number;
  readonly sentencia: number;
  readonly valores: Valores;
  /** La promesa que se cumple cuando acabe, si alguien la mira. */
  readonly promesa: number | null;
  /** La de la función a la que ha llamado, mientras le haga falta: para el `then` o el `await`, o para devolverla. */
  readonly recibida: number | null;
  /** Ha llamado a otra, y a su sentencia le falta lo que va detrás: el `then` o el `await`. */
  readonly aMedias: boolean;
}

/** Lo que se apunta para después. No cambia de número desde que se apunta hasta que acaba. */
export type Tarea = {
  readonly id: number;
  /** Cuántas veces se ha apuntado ya lo mismo, contando esta. */
  readonly vez: number;
} & (
  | ({ readonly clase: 'programa' | 'then' | 'await' | 'temporizador' } & Marco)
  /** Una promesa que tiene que valer lo que otra. `de` es la otra, y `null` cuando ya se ha cumplido. */
  | { readonly clase: 'enlace'; readonly de: number | null; readonly promesa: number }
);

export type Temporizador = Tarea & { readonly vence: number };

/** Una promesa que mira alguien. Las demás no se guardan. */
export interface Promesa {
  readonly id: number;
  readonly cumplida: boolean;
  readonly esperan: readonly Tarea[];
}

export interface Estado {
  readonly programa: string;
  /** La tarea que se está ejecutando. `null` si toca sacar otra. */
  readonly enMarcha: Tarea | null;
  /** Las llamadas de esa tarea, con la última arriba del todo. */
  readonly pila: readonly Marco[];
  readonly micro: readonly Tarea[];
  readonly temporizadores: readonly Temporizador[];
  readonly promesas: readonly Promesa[];
  readonly escrito: readonly string[];
  /** Milisegundos desde que empezó. */
  readonly ahora: number;
  /** El número de la próxima tarea o promesa. */
  readonly siguiente: number;
  /** Cuántas veces se ha apuntado cada cosa. */
  readonly apuntadas: Readonly<Record<string, number>>;
}

export type Hecho =
  | { readonly tipo: 'escribe'; readonly texto: string }
  | { readonly tipo: 'temporizador'; readonly tarea: number; readonly milisegundos: number }
  /** Cuelga unas funciones de una promesa: la de una función, o una que nació cumplida. La primera puede no esperar. */
  | {
      readonly tipo: 'cuelga';
      readonly de: number | null;
      readonly espera: boolean;
      readonly tareas: readonly number[];
    }
  | { readonly tipo: 'llama'; readonly funcion: number }
  /** Hasta que acabe otra, o hasta que le toque en la cola. */
  | { readonly tipo: 'se-para'; readonly funcion: number; readonly hasta: number | null }
  /** Se ha cumplido una promesa, y las que la esperaban entran en la cola. */
  | { readonly tipo: 'avisa'; readonly tareas: readonly number[] }
  | { readonly tipo: 'devuelve-promesa' }
  | { readonly tipo: 'enlaza'; readonly espera: boolean }
  | { readonly tipo: 'acaba-el-programa' }
  /** Con lo que ha habido que esperar, si no había nada más que hacer. */
  | {
      readonly tipo: 'saca';
      readonly tarea: number;
      readonly de: 'micro' | 'temporizadores';
      readonly pasan: number;
    }
  | { readonly tipo: 'nada-que-hacer' };

export interface Paso {
  readonly estado: Estado;
  readonly hechos: readonly Hecho[];
}

/* — El programa ————————————————————————————————————————————————————————— */

/** Se lee en cada paso, y basta con recordar los últimos. */
const RECORDADOS = 8;
const recordados = new Map<string, Programa | null>();

export function programaDe(texto: string): Programa | null {
  const conocido = recordados.get(texto);
  if (conocido !== undefined) return conocido;
  const leido = leer(texto);
  const programa = 'error' in leido ? null : leido;
  const [masAntiguo] = recordados.keys();
  if (recordados.size >= RECORDADOS && masAntiguo !== undefined) recordados.delete(masAntiguo);
  recordados.set(texto, programa);
  return programa;
}

export function funcionDe({ programa }: Pick<Estado, 'programa'>, cual: number): Funcion {
  const suya = programaDe(programa)?.funciones[cual];
  if (suya === undefined) throw new Error(`El programa no tiene la función ${cual}`);
  return suya;
}

/** Lo que va a ejecutar una llamada, o nada si ya ha acabado. */
export const sentenciaDe = (
  estado: Pick<Estado, 'programa'>,
  { funcion, sentencia }: Marco,
): Sentencia | undefined => funcionDe(estado, funcion).sentencias[sentencia];

const NUEVO = { sentencia: 0, valores: {}, promesa: null, recibida: null, aMedias: false } as const;

export function arrancar(texto: string): Estado {
  const vacio = {
    enMarcha: null,
    pila: [],
    micro: [],
    temporizadores: [],
    promesas: [],
    escrito: [],
    ahora: 0,
    siguiente: 1,
    apuntadas: {},
  };
  if (programaDe(texto) === null) return { programa: '', ...vacio };
  const entero: Marco = { funcion: 0, ...NUEVO };
  return acabarLoAcabado({
    programa: texto,
    ...vacio,
    enMarcha: { id: 0, vez: 1, clase: 'programa', ...entero },
    pila: [entero],
  }).estado;
}

/* — Las promesas ————————————————————————————————————————————————————————— */

/** Lo que va cambiando mientras se da un paso. */
type Borrador = { -readonly [Campo in keyof Estado]: Estado[Campo] } & { readonly hechos: Hecho[] };

const numerar = (borrador: Borrador): number => {
  borrador.siguiente += 1;
  return borrador.siguiente - 1;
};

/** Los datos con los que se distingue una tarea nueva de las que se han apuntado antes. */
function apuntar(borrador: Borrador, que: string, valores: Valores = {}): Pick<Tarea, 'id' | 'vez'> {
  const clave = JSON.stringify([que, valores]);
  const vez = (borrador.apuntadas[clave] ?? 0) + 1;
  borrador.apuntadas = { ...borrador.apuntadas, [clave]: vez };
  return { id: numerar(borrador), vez };
}

function prometer(borrador: Borrador): number {
  const id = numerar(borrador);
  borrador.promesas = [...borrador.promesas, { id, cumplida: false, esperan: [] }];
  return id;
}

/** Una tarea para cuando se cumpla esa promesa. Si ya lo está, o no hay ninguna, va derecha a la cola. */
function cuandoSeCumpla(
  borrador: Borrador,
  promesa: number | null,
  tarea: Tarea,
): { readonly espera: boolean } {
  const suya = borrador.promesas.find(({ id }) => id === promesa);
  if (suya === undefined || suya.cumplida) {
    borrador.micro = [...borrador.micro, tarea];
    return { espera: false };
  }
  borrador.promesas = borrador.promesas.map((una) =>
    una.id === promesa ? { ...una, esperan: [...una.esperan, tarea] } : una,
  );
  return { espera: true };
}

function cumplir(borrador: Borrador, promesa: number): void {
  const esperan = borrador.promesas.find(({ id }) => id === promesa)?.esperan ?? [];
  borrador.promesas = borrador.promesas.map((una) =>
    una.id === promesa ? { ...una, cumplida: true, esperan: [] } : una,
  );
  borrador.micro = [...borrador.micro, ...esperan];
  if (esperan.length > 0) borrador.hechos.push({ tipo: 'avisa', tareas: esperan.map(({ id }) => id) });
}

/** Cuando una función acaba, su promesa se cumple. Si ha devuelto otra, antes tiene que cumplirse esa. */
function resolver(borrador: Borrador, promesa: number | null, devuelta: number | null): void {
  if (promesa === null) return;
  if (devuelta === null) {
    cumplir(borrador, promesa);
    return;
  }
  borrador.micro = [
    ...borrador.micro,
    { ...apuntar(borrador, 'enlace'), clase: 'enlace', de: devuelta, promesa },
  ];
  borrador.hechos.push({ tipo: 'devuelve-promesa' });
}

/** Lo que devuelve una función sin llaves le importa a alguien si hay una promesa que lo espera. */
const seMira = (borrador: Borrador, { funcion, promesa }: Marco): boolean =>
  promesa !== null && funcionDe(borrador, funcion).devuelve;

/**
 * Cuelga unas funciones de la promesa que ha recibido esta llamada, cada una detrás de la anterior, y da la promesa de
 * la última. `de` es la función que ha dado la primera.
 */
function colgar(
  borrador: Borrador,
  marco: Marco,
  detras: readonly number[],
  de: number | null = null,
): number | null {
  let deLaAnterior = marco.recibida;
  const tareas: number[] = [];
  let esperaLaPrimera = false;
  for (const [lugar, funcion] of detras.entries()) {
    const promesa = lugar < detras.length - 1 || seMira(borrador, marco) ? prometer(borrador) : null;
    const { valores } = marco;
    const suya = apuntar(borrador, `función ${funcion}`, valores);
    const tarea: Tarea = { ...suya, clase: 'then', funcion, ...NUEVO, valores, promesa };
    const { espera } = cuandoSeCumpla(borrador, deLaAnterior, tarea);
    if (lugar === 0) esperaLaPrimera = espera;
    tareas.push(tarea.id);
    deLaAnterior = promesa;
  }
  borrador.hechos.push({ tipo: 'cuelga', de, espera: esperaLaPrimera, tareas });
  return deLaAnterior;
}

/* — Una sentencia ———————————————————————————————————————————————————————— */

const textoDe = (texto: Texto, valores: Valores): string =>
  'literal' in texto ? texto.literal : (valores[texto.parametro] ?? '');

const poner = (borrador: Borrador, marco: Marco): void => {
  borrador.pila = [...borrador.pila.slice(0, -1), marco];
};

function llamar(
  borrador: Borrador,
  marco: Marco,
  { funcion, valores }: { readonly funcion: number; readonly valores: readonly Texto[] },
  aMedias: boolean,
): void {
  const { asincrona, parametros } = funcionDe(borrador, funcion);
  const suya = asincrona && (aMedias || seMira(borrador, marco)) ? prometer(borrador) : null;
  const dados = Object.fromEntries(
    parametros.map((nombre, lugar) => {
      const texto = valores[lugar];
      return [nombre, texto === undefined ? '' : textoDe(texto, marco.valores)];
    }),
  );
  poner(borrador, {
    ...marco,
    recibida: suya,
    aMedias,
    sentencia: aMedias ? marco.sentencia : marco.sentencia + 1,
  });
  borrador.pila = [...borrador.pila, { funcion, ...NUEVO, valores: dados, promesa: suya }];
  borrador.hechos.push({ tipo: 'llama', funcion });
}

/** Una función `async` se para: deja apuntado lo que le queda y el control vuelve a quien la llamó. */
function parar(borrador: Borrador, marco: Marco, a: number | null): void {
  borrador.pila = borrador.pila.slice(0, -1);
  // Si es la misma que ya se había parado antes, sigue siendo la misma tarea.
  const { enMarcha } = borrador;
  const { id, vez } =
    enMarcha?.clase === 'await' && borrador.pila.length === 0
      ? enMarcha
      : apuntar(borrador, `lo que queda de ${marco.funcion}`, marco.valores);
  const sigue: Marco = { ...marco, sentencia: marco.sentencia + 1, recibida: null, aMedias: false };
  const { espera } = cuandoSeCumpla(borrador, marco.recibida, { id, vez, clase: 'await', ...sigue });
  borrador.hechos.push({ tipo: 'se-para', funcion: marco.funcion, hasta: espera ? a : null });
}

function ejecutar(borrador: Borrador, marco: Marco, sentencia: Sentencia): void {
  const hecha: Marco = { ...marco, sentencia: marco.sentencia + 1 };
  switch (sentencia.tipo) {
    case 'escribe': {
      const texto = sentencia.textos.map((uno) => textoDe(uno, marco.valores)).join(' ');
      borrador.escrito = [...borrador.escrito, texto];
      borrador.hechos.push({ tipo: 'escribe', texto });
      poner(borrador, hecha);
      break;
    }
    case 'temporizador': {
      const { funcion, milisegundos } = sentencia;
      const { valores } = marco;
      const vence = borrador.ahora + milisegundos;
      const suya = apuntar(borrador, `función ${funcion}`, valores);
      const suyo: Temporizador = { ...suya, clase: 'temporizador', funcion, ...NUEVO, valores, vence };
      const antes = borrador.temporizadores.filter((otro) => otro.vence <= vence);
      borrador.temporizadores = [...antes, suyo, ...borrador.temporizadores.slice(antes.length)];
      borrador.hechos.push({ tipo: 'temporizador', tarea: suyo.id, milisegundos });
      poner(borrador, hecha);
      break;
    }
    case 'cumplida':
      poner(borrador, { ...hecha, recibida: colgar(borrador, marco, sentencia.detras) });
      break;
    case 'llama':
      llamar(borrador, marco, sentencia, sentencia.detras.length > 0);
      break;
    case 'espera': {
      const { funcion, valores } = sentencia;
      if (funcion === null) parar(borrador, marco, null);
      else llamar(borrador, marco, { funcion, valores }, true);
    }
  }
}

/** Lo que le falta a una sentencia que ha llamado a otra función, cuando el control vuelve. */
function rematar(borrador: Borrador, marco: Marco): void {
  const sentencia = sentenciaDe(borrador, marco);
  if (sentencia?.tipo !== 'llama') {
    parar(borrador, marco, sentencia?.tipo === 'espera' ? sentencia.funcion : null);
    return;
  }
  const recibida = colgar(borrador, marco, sentencia.detras, sentencia.funcion);
  poner(borrador, { ...marco, sentencia: marco.sentencia + 1, recibida, aMedias: false });
}

/** Las promesas que ya se han cumplido y no nombra nadie sobran. */
function olvidar(borrador: Borrador): void {
  const nombradas = new Set([
    ...borrador.pila.map(({ recibida }) => recibida),
    ...borrador.micro.map((tarea) => (tarea.clase === 'enlace' ? tarea.de : null)),
  ]);
  borrador.promesas = borrador.promesas.filter(({ id, cumplida }) => !cumplida || nombradas.has(id));
}

/** Quita de la pila lo que ha acabado, y sigue con quien lo llamó hasta que haya algo que ejecutar. */
function acabarLoAcabado(estado: Estado, hechos: Hecho[] = []): Paso {
  const borrador: Borrador = { ...estado, hechos };
  for (let marco = borrador.pila.at(-1); marco !== undefined; marco = borrador.pila.at(-1)) {
    if (marco.aMedias) {
      rematar(borrador, marco);
      continue;
    }
    if (sentenciaDe(borrador, marco) !== undefined) break;
    borrador.pila = borrador.pila.slice(0, -1);
    if (marco.funcion === 0) borrador.hechos.push({ tipo: 'acaba-el-programa' });
    resolver(borrador, marco.promesa, marco.recibida);
  }
  if (borrador.pila.length === 0) borrador.enMarcha = null;
  olvidar(borrador);
  const { hechos: todos, ...despues } = borrador;
  return { estado: despues, hechos: todos };
}

/* — El bucle —————————————————————————————————————————————————————————————— */

export type Toca =
  | { readonly tipo: 'ejecutar'; readonly sentencia: Sentencia }
  | {
      readonly tipo: 'sacar';
      readonly de: 'micro' | 'temporizadores';
      readonly tarea: Tarea;
      /** Los milisegundos que hay que esperar. */
      readonly pasan: number;
    };

/** Lo que hace el bucle ahora. `null` si no queda nada en ninguna parte. */
export function queToca(estado: Estado): Toca | null {
  const marco = estado.pila.at(-1);
  const sentencia = marco === undefined ? undefined : sentenciaDe(estado, marco);
  if (sentencia !== undefined) return { tipo: 'ejecutar', sentencia };
  const [microtarea] = estado.micro;
  if (microtarea !== undefined) return { tipo: 'sacar', de: 'micro', tarea: microtarea, pasan: 0 };
  const [temporizador] = estado.temporizadores;
  return temporizador === undefined
    ? null
    : {
        tipo: 'sacar',
        de: 'temporizadores',
        tarea: temporizador,
        pasan: temporizador.vence - estado.ahora,
      };
}

function empezar(borrador: Borrador, tarea: Tarea): void {
  if (tarea.clase === 'enlace') {
    const { de, promesa } = tarea;
    if (de === null) {
      cumplir(borrador, promesa);
      return;
    }
    const aviso: Tarea = { ...apuntar(borrador, 'aviso'), clase: 'enlace', de: null, promesa };
    borrador.hechos.push({ tipo: 'enlaza', ...cuandoSeCumpla(borrador, de, aviso) });
    return;
  }
  const { funcion, sentencia, valores, promesa, recibida, aMedias } = tarea;
  const marco: Marco = { funcion, sentencia, valores, promesa, recibida, aMedias };
  const { asincrona, sentencias } = funcionDe(borrador, funcion);
  if (tarea.clase !== 'then' || !asincrona || promesa === null) {
    borrador.pila = [marco];
    return;
  }
  // Una función `async` da su propia promesa, y la del `then` tiene que esperarla.
  const suya = prometer(borrador);
  borrador.pila = [
    { ...marco, sentencia: sentencias.length, recibida: suya },
    { ...marco, promesa: suya },
  ];
}

export function darPaso(estado: Estado): Paso {
  const toca = queToca(estado);
  if (toca === null) return { estado, hechos: [{ tipo: 'nada-que-hacer' }] };
  const borrador: Borrador = { ...estado, hechos: [] };
  const marco = estado.pila.at(-1);
  if (toca.tipo === 'ejecutar' && marco !== undefined) ejecutar(borrador, marco, toca.sentencia);
  if (toca.tipo === 'sacar') {
    const { de, tarea, pasan } = toca;
    if (de === 'micro') borrador.micro = borrador.micro.slice(1);
    else borrador.temporizadores = borrador.temporizadores.slice(1);
    borrador.ahora += pasan;
    borrador.hechos.push({ tipo: 'saca', tarea: tarea.id, de, pasan });
    borrador.enMarcha = tarea;
    empezar(borrador, tarea);
  }
  const { hechos, ...despues } = borrador;
  return acabarLoAcabado(despues, hechos);
}
