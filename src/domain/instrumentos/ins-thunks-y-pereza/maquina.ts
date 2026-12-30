/**
 * Hacer las cuentas de un programa de tres maneras. Cada argumento va a una caja. Por valor, la caja se crea con el
 * resultado. De las otras dos maneras se crea pendiente, con la cuenta y las cajas que necesitará.
 */
import { leer, libresDe, nodoDe } from './programa.ts';
import type { Argumento, Funcion, Programa, Signo } from './programa.ts';

export type Valor = number | boolean;
export type Estrategia = 'valor' | 'nombre' | 'necesidad';
/** De qué caja es cada variable. */
export type Entorno = Readonly<Record<string, number>>;

export interface Caja {
  readonly id: number;
  /** El parámetro para el que se creó, y cuántas van ya con ese nombre. */
  readonly nombre: string;
  readonly vez: number;
  /** La cuenta que está sin hacer, con lo que necesita. `null` si nació calculada. */
  readonly nodo: number | null;
  readonly entorno: Entorno;
  readonly valor: Valor | null;
}

/** Lo que falta por hacer con el valor que se está calculando. */
export type Marco =
  | { readonly tipo: 'guardar'; readonly caja: number }
  | { readonly tipo: 'segundo'; readonly nodo: number; readonly entorno: Entorno }
  | { readonly tipo: 'operar'; readonly nodo: number; readonly uno: Valor }
  | { readonly tipo: 'elegir'; readonly nodo: number; readonly entorno: Entorno }
  | {
      readonly tipo: 'argumentos';
      readonly nodo: number;
      readonly entorno: Entorno;
      /** Los que ya se han calculado, en su sitio. */
      readonly hechos: readonly (Valor | null)[];
    };

export type Foco =
  | { readonly tipo: 'nodo'; readonly nodo: number; readonly entorno: Entorno }
  | { readonly tipo: 'valor'; readonly valor: Valor };

export interface Estado {
  readonly programa: string;
  readonly estrategia: Estrategia;
  readonly foco: Foco;
  /** Lo de arriba es lo primero que se hará con el valor. */
  readonly pila: readonly Marco[];
  readonly cajas: readonly Caja[];
  /** Cuántas cajas se han creado con cada nombre. */
  readonly veces: Readonly<Record<string, number>>;
  readonly siguiente: number;
  readonly operaciones: number;
  /** Las cajas que ha llegado a haber a la vez. */
  readonly maximo: number;
  readonly fallo: string | null;
  readonly acabado: boolean;
}

export type Hecho =
  | { readonly tipo: 'hace-falta'; readonly caja: number }
  | {
      readonly tipo: 'opera';
      readonly signo: Signo;
      readonly uno: Valor;
      readonly otro: Valor;
      readonly da: Valor;
    }
  | { readonly tipo: 'guarda'; readonly caja: number }
  | { readonly tipo: 'elige'; readonly cumple: boolean }
  | {
      readonly tipo: 'llama';
      readonly funcion: string;
      /** Las cajas nuevas. Si un argumento es una variable, se le da la suya. */
      readonly cajas: readonly number[];
      /** Los parámetros que la función no usa. Sus cajas no las nombra nadie. */
      readonly sinUso: readonly string[];
    }
  | { readonly tipo: 'falla'; readonly porQue: string }
  | { readonly tipo: 'acaba' };

/* — El programa ————————————————————————————————————————————————————————— */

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

export function arrancar(texto: string, estrategia: Estrategia): Estado {
  const programa = programaDe(texto);
  const comun = {
    estrategia,
    pila: [],
    cajas: [],
    veces: {},
    siguiente: 1,
    operaciones: 0,
    maximo: 0,
    fallo: null,
  };
  return programa === null
    ? { programa: '', foco: { tipo: 'valor', valor: 0 }, ...comun, acabado: true }
    : {
        programa: texto,
        foco: { tipo: 'nodo', nodo: programa.principal, entorno: {} },
        ...comun,
        acabado: false,
      };
}

/* — Las cajas vivas ———————————————————————————————————————————————————————— */

/** Solo lo que hace falta para calcular esos trozos. Una clausura no guarda nada más. */
function recortar(programa: Programa, entorno: Entorno, ...nodos: readonly number[]): Entorno {
  const hacenFalta = new Set(nodos.flatMap((nodo) => [...libresDe(programa, nodo)]));
  return Object.fromEntries(Object.entries(entorno).filter(([nombre]) => hacenFalta.has(nombre)));
}

/** Las que nombra lo que falta por hacer, y las que nombran esas. */
export function vivas({ foco, pila, cajas }: Pick<Estado, 'foco' | 'pila' | 'cajas'>): readonly Caja[] {
  const alcanzadas = new Set<number>();
  const porMirar: number[] = [
    ...(foco.tipo === 'nodo' ? Object.values(foco.entorno) : []),
    ...pila.flatMap((marco) =>
      marco.tipo === 'guardar' ? [marco.caja] : 'entorno' in marco ? Object.values(marco.entorno) : [],
    ),
  ];
  for (let id = porMirar.pop(); id !== undefined; id = porMirar.pop()) {
    if (alcanzadas.has(id)) continue;
    alcanzadas.add(id);
    const suya = cajas.find((caja) => caja.id === id);
    if (suya !== undefined) porMirar.push(...Object.values(suya.entorno));
  }
  return cajas.filter(({ id }) => alcanzadas.has(id));
}

/* — Un movimiento ————————————————————————————————————————————————————————— */

interface Movimiento {
  readonly estado: Estado;
  readonly hecho: Hecho | null;
}
const callado = (estado: Estado): Movimiento => ({ estado, hecho: null });
const fallar = (estado: Estado, porQue: string): Movimiento => ({
  estado: { ...estado, fallo: porQue, acabado: true },
  hecho: { tipo: 'falla', porQue },
});
const conPila = (estado: Estado, foco: Foco, ...marcos: readonly Marco[]): Estado => ({
  ...estado,
  foco,
  pila: [...estado.pila, ...marcos],
});

/** Los argumentos que hay que tener antes de llamar. Un número ya está calculado. */
function hayQueHacerlo(programa: Programa, estrategia: Estrategia, { nodo, forzado }: Argumento): boolean {
  const { clase } = nodoDe(programa, nodo);
  if (clase === 'numero') return false;
  return forzado || (estrategia === 'valor' && clase !== 'variable');
}

function llamar(
  estado: Estado,
  programa: Programa,
  { nombre: funcion, parametros, cuerpo }: Funcion,
  argumentos: readonly Argumento[],
  { entorno, hechos }: { readonly entorno: Entorno; readonly hechos: readonly (Valor | null)[] },
): Movimiento {
  const nuevas: Caja[] = [];
  const suyo: Record<string, number> = {};
  const veces: Record<string, number> = { ...estado.veces };
  for (const [lugar, nombre] of parametros.entries()) {
    const argumento = argumentos[lugar];
    if (argumento === undefined) continue;
    const nodo = nodoDe(programa, argumento.nodo);
    const compartida = nodo.clase === 'variable' ? entorno[nodo.nombre] : undefined;
    if (compartida !== undefined) {
      suyo[nombre] = compartida;
      continue;
    }
    const calculado = nodo.clase === 'numero' ? nodo.valor : (hechos[lugar] ?? null);
    const id = estado.siguiente + nuevas.length;
    const vez = (veces[nombre] ?? 0) + 1;
    veces[nombre] = vez;
    suyo[nombre] = id;
    nuevas.push({
      id,
      nombre,
      vez,
      nodo: argumento.nodo,
      entorno: calculado === null ? recortar(programa, entorno, argumento.nodo) : {},
      valor: calculado,
    });
  }
  return {
    estado: {
      ...estado,
      foco: { tipo: 'nodo', nodo: cuerpo, entorno: recortar(programa, suyo, cuerpo) },
      cajas: [...estado.cajas, ...nuevas],
      siguiente: estado.siguiente + nuevas.length,
      veces,
    },
    hecho: {
      tipo: 'llama',
      funcion,
      cajas: nuevas.map(({ id }) => id),
      sinUso: parametros.filter((nombre) => !libresDe(programa, cuerpo).has(nombre)),
    },
  };
}

/** Calcula el argumento que toque, o llama si ya están todos los que hacen falta. */
function prepararLlamada(
  estado: Estado,
  programa: Programa,
  cual: number,
  entorno: Entorno,
  hechos: readonly (Valor | null)[],
): Movimiento {
  const nodo = nodoDe(programa, cual);
  if (nodo.clase !== 'llamada') return callado(estado);
  const { argumentos, funcion } = nodo;
  const falta = argumentos.findIndex(
    (uno, lugar) => (hechos[lugar] ?? null) === null && hayQueHacerlo(programa, estado.estrategia, uno),
  );
  const argumento = argumentos[falta];
  if (argumento !== undefined)
    return callado(
      conPila(
        estado,
        { tipo: 'nodo', nodo: argumento.nodo, entorno: recortar(programa, entorno, argumento.nodo) },
        {
          tipo: 'argumentos',
          nodo: cual,
          entorno: recortar(programa, entorno, ...argumentos.map(({ nodo: suyo }) => suyo)),
          hechos: argumentos.map((_, lugar) => hechos[lugar] ?? null),
        },
      ),
    );
  const suya = programa.funciones.find(({ nombre }) => nombre === funcion);
  return suya === undefined
    ? fallar(estado, `no hay ninguna función \`${funcion}\``)
    : llamar(estado, programa, suya, argumentos, { entorno, hechos });
}

function mirarNodo(estado: Estado, programa: Programa, cual: number, entorno: Entorno): Movimiento {
  const nodo = nodoDe(programa, cual);
  const ir = (a: number): Foco => ({ tipo: 'nodo', nodo: a, entorno: recortar(programa, entorno, a) });
  switch (nodo.clase) {
    case 'numero':
      return callado({ ...estado, foco: { tipo: 'valor', valor: nodo.valor } });
    case 'variable': {
      const caja = estado.cajas.find(({ id }) => id === entorno[nodo.nombre]);
      if (caja === undefined) return fallar(estado, `no hay ninguna \`${nodo.nombre}\``);
      if (caja.valor !== null) return callado({ ...estado, foco: { tipo: 'valor', valor: caja.valor } });
      const foco: Foco = { tipo: 'nodo', nodo: caja.nodo ?? cual, entorno: caja.entorno };
      const guardar: readonly Marco[] =
        estado.estrategia === 'nombre' ? [] : [{ tipo: 'guardar', caja: caja.id }];
      return { estado: conPila(estado, foco, ...guardar), hecho: { tipo: 'hace-falta', caja: caja.id } };
    }
    case 'cuenta':
      return callado(
        conPila(estado, ir(nodo.uno), {
          tipo: 'segundo',
          nodo: cual,
          entorno: recortar(programa, entorno, nodo.otro),
        }),
      );
    case 'si':
      return callado(
        conPila(estado, ir(nodo.condicion), {
          tipo: 'elegir',
          nodo: cual,
          entorno: recortar(programa, entorno, nodo.entonces, nodo.siNo),
        }),
      );
    case 'llamada':
      return prepararLlamada(estado, programa, cual, entorno, []);
  }
}

function hacer(signo: Signo, uno: number, otro: number): Valor | null {
  switch (signo) {
    case '+':
      return uno + otro;
    case '-':
      return uno - otro;
    case '*':
      return uno * otro;
    case '/':
      return otro === 0 ? null : Math.trunc(uno / otro);
    case '==':
      return uno === otro;
    case '<':
      return uno < otro;
    case '>':
      return uno > otro;
  }
}

function usarValor(antes: Estado, programa: Programa, valor: Valor, marco: Marco): Movimiento {
  const estado: Estado = { ...antes, pila: antes.pila.slice(0, -1) };
  switch (marco.tipo) {
    case 'guardar':
      return {
        estado: {
          ...estado,
          cajas: estado.cajas.map((caja) =>
            caja.id === marco.caja ? { ...caja, valor, entorno: {} } : caja,
          ),
        },
        hecho: { tipo: 'guarda', caja: marco.caja },
      };
    case 'segundo': {
      const nodo = nodoDe(programa, marco.nodo);
      if (nodo.clase !== 'cuenta') return callado(estado);
      const foco: Foco = { tipo: 'nodo', nodo: nodo.otro, entorno: marco.entorno };
      return callado(conPila(estado, foco, { tipo: 'operar', nodo: marco.nodo, uno: valor }));
    }
    case 'operar': {
      const nodo = nodoDe(programa, marco.nodo);
      const { uno } = marco;
      if (nodo.clase !== 'cuenta') return callado(estado);
      if (typeof uno !== 'number' || typeof valor !== 'number') return fallar(estado, 'eso no es un número');
      const da = hacer(nodo.signo, uno, valor);
      if (da === null) return fallar(estado, 'división por cero');
      return {
        estado: { ...estado, foco: { tipo: 'valor', valor: da }, operaciones: estado.operaciones + 1 },
        hecho: { tipo: 'opera', signo: nodo.signo, uno, otro: valor, da },
      };
    }
    case 'elegir': {
      const nodo = nodoDe(programa, marco.nodo);
      if (nodo.clase !== 'si') return callado(estado);
      if (typeof valor !== 'boolean') return fallar(estado, 'eso no es un sí o un no');
      const rama = valor ? nodo.entonces : nodo.siNo;
      return {
        estado: {
          ...estado,
          foco: { tipo: 'nodo', nodo: rama, entorno: recortar(programa, marco.entorno, rama) },
        },
        hecho: { tipo: 'elige', cumple: valor },
      };
    }
    case 'argumentos': {
      const nodo = nodoDe(programa, marco.nodo);
      if (nodo.clase !== 'llamada') return callado(estado);
      const toca = nodo.argumentos.findIndex(
        (uno, lugar) => marco.hechos[lugar] === null && hayQueHacerlo(programa, estado.estrategia, uno),
      );
      const hechos = marco.hechos.map((uno, lugar) => (lugar === toca ? valor : uno));
      return prepararLlamada(estado, programa, marco.nodo, marco.entorno, hechos);
    }
  }
}

/** Lo más pequeño que hace la máquina. Las cajas que nadie nombra desaparecen enseguida. */
function mover(estado: Estado, programa: Programa): Movimiento {
  const { foco } = estado;
  const marco = estado.pila.at(-1);
  if (foco.tipo === 'valor' && marco === undefined)
    return { estado: { ...estado, acabado: true }, hecho: { tipo: 'acaba' } };
  const { estado: despues, hecho } =
    foco.tipo === 'nodo'
      ? mirarNodo(estado, programa, foco.nodo, foco.entorno)
      : marco === undefined
        ? callado(estado)
        : usarValor(estado, programa, foco.valor, marco);
  const cajas = vivas(despues);
  return { estado: { ...despues, cajas, maximo: Math.max(despues.maximo, cajas.length) }, hecho };
}

/* — Un paso ——————————————————————————————————————————————————————————————— */

export interface Paso {
  readonly estado: Estado;
  readonly hechos: readonly Hecho[];
}

/** Lo que merece un paso: una operación, una llamada, o que algo falle o se acabe. */
const esUnPaso = (hecho: Hecho | null): boolean =>
  hecho !== null && hecho.tipo !== 'hace-falta' && hecho.tipo !== 'guarda' && hecho.tipo !== 'elige';
/** Lo que se hace sin más con un valor recién calculado. */
const vaDetras = ({ foco, pila }: Estado): boolean => {
  const tipo = pila.at(-1)?.tipo;
  return foco.tipo === 'valor' && (tipo === 'guardar' || tipo === 'elegir');
};

/** Hasta la próxima operación o llamada, con lo que venga detrás. Si ya no queda ninguna, hasta el final. */
export function darPaso(estado: Estado): Paso {
  const programa = programaDe(estado.programa);
  if (programa === null || estado.acabado) return { estado, hechos: [] };
  const hechos: Hecho[] = [];
  let ahora = estado;
  const seguir = (): Hecho | null => {
    const { estado: despues, hecho } = mover(ahora, programa);
    ahora = despues;
    if (hecho !== null) hechos.push(hecho);
    return hecho;
  };
  while (!esUnPaso(seguir()));
  while (!ahora.acabado && vaDetras(ahora)) seguir();
  const [hastaAqui, van] = [ahora, hechos.length];
  while (!ahora.acabado) {
    const hecho = seguir();
    if (hecho !== null && hecho.tipo !== 'acaba') {
      // Queda algo que contar, y va en otro paso.
      return { estado: hastaAqui, hechos: hechos.slice(0, van) };
    }
  }
  return { estado: ahora, hechos };
}
