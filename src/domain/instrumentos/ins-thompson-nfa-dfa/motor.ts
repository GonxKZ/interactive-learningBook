/**
 * De una expresión regular a un autómata. Primero se montan los trozos de Thompson, uno por operación. Después se lee un
 * texto con la lista de estados en los que se puede estar, y cada lista distinta es un estado del determinista. Al acabar
 * se rellena lo que falta de su tabla.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { alcanza, avanza, claseDe, clasesDe, sonLaMisma, thompson } from './automata.ts';
import type { Automata, Clase, Lista, Trozo } from './automata.ts';
import { escribirExpresion } from './expresion.ts';
import type { Expresion } from './expresion.ts';

export interface Configuracion {
  readonly expresion: Expresion;
  readonly texto: string;
}

/** Un estado del determinista: una lista que ya ha salido. */
export interface Fila {
  readonly lista: Lista;
  /** A qué fila se va con cada clase de letras. `null` si por ahí no se sigue, y `undefined` si no se ha mirado. */
  readonly va: readonly (number | null | undefined)[];
}

export interface Estado extends Configuracion {
  readonly automata: Automata;
  readonly clases: readonly Clase[];
  /** Cuántos trozos hay ya montados. */
  readonly montados: number;
  /** Las letras leídas del texto, o de las que ha puesto el lector. */
  readonly leidas: string;
  readonly filas: readonly Fila[];
  /** En qué fila se está. `null` si no se ha empezado, o si la última letra no lleva a ningún sitio. */
  readonly en: number | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'letra'; readonly letra: string }
  | { readonly tipo: 'otra-vez' };

export type Suceso = (
  | { readonly tipo: 'monta'; readonly trozo: Trozo }
  | { readonly tipo: 'empieza'; readonly cuantos: number }
  | {
      readonly tipo: 'lee';
      readonly letra: string;
      readonly desde: number;
      readonly llegan: number;
      readonly a: number | null;
      readonly como: 'ya-se-sabia' | 'fila-nueva' | 'fila-de-antes';
    }
  | { readonly tipo: 'acaba'; readonly texto: string; readonly vale: boolean }
  | {
      readonly tipo: 'rellena';
      readonly fila: number;
      readonly clase: string;
      readonly a: number | null;
      readonly nueva: boolean;
    }
  | { readonly tipo: 'no-se-puede'; readonly porque: string }
) & { readonly piezas: readonly IdPieza[] };

/** A, B, C… No llegan a la Z: con más de diez filas la expresión no se admite. */
export const nombreDeFila = (fila: number): string => String.fromCodePoint(65 + fila);
export const deTrozo = (lugar: number): IdPieza => `automata/trozo-${String(lugar)}`;
export const deFila = (fila: number): IdPieza => `tabla/${nombreDeFila(fila)}`;
export const deCasilla = (fila: number, clase: number): IdPieza => `${deFila(fila)}/${String(clase)}`;

export const valeLaFila = ({ filas, automata }: Estado, fila: number): boolean =>
  filas[fila]?.lista.includes(automata.final) === true;

/** Cuántas filas tendría la tabla entera, o `null` si son más de las que se piden. */
export function filasDe(automata: Automata, tope: number): number | null {
  const listas: Lista[] = [alcanza(automata, [automata.principio])];
  const clases = clasesDe(automata);
  for (const lista of listas)
    for (const { rango } of clases) {
      const otra = avanza(automata, lista, rango[0]).lista;
      if (otra.length === 0 || listas.some((una) => sonLaMisma(una, otra))) continue;
      if (listas.push(otra) > tope) return null;
    }
  return listas.length;
}

/** Una letra que ha puesto el lector, dicha de manera que se vea. */
const decirLetra = (letra: string): string => {
  if (letra === ' ') return 'un espacio';
  return /^[^\s`]$/u.test(letra) ? `\`${letra}\`` : 'una letra';
};
const plural = (cuantos: number, uno: string, varios: string): string =>
  cuantos === 1 ? `un ${uno}` : `${String(cuantos)} ${varios}`;

/* — Las piezas ——————————————————————————————————————————————————————————————————— */

const base = { padre: null, partes: [], relaciones: [] } as const;

const QUE_ES: Readonly<Record<Expresion['clase'], readonly [nombre: string, explicacion: string]>> = {
  vacia: ['Nada', 'Un paso libre de un estado al otro. Es lo que hay cuando algo se puede saltar.'],
  letra: ['Una letra', 'Dos estados y un paso que solo se da leyendo una de esas letras.'],
  seguidas: [
    'Una cosa detrás de otra',
    'No pone ningún estado. Une la salida de la primera con la entrada de la segunda.',
  ],
  'una-u-otra': [
    'Una u otra',
    'De su entrada salen dos pasos libres, uno a cada parte, y las dos acaban en su salida.',
  ],
  repetida: [
    'Las veces que haga falta',
    'Con cuatro pasos libres se puede saltar lo de dentro, entrar, dar otra vuelta o salir.',
  ],
};

function delAutomata({ automata, montados, filas, en }: Estado, id: IdPieza): PiezaViva | null {
  const hechos = automata.trozos.slice(0, montados);
  if (id === 'automata') {
    const lista = en === null ? [] : (filas[en]?.lista ?? []);
    return {
      ...base,
      id,
      nombre: 'El autómata de Thompson',
      valor:
        filas.length === 0
          ? `${String(montados)} de ${String(automata.trozos.length)} trozos`
          : plural(lista.length, 'estado encendido', 'estados encendidos'),
      explicacion:
        filas.length === 0
          ? 'Un trozo por cada operación de la expresión, y los de dentro primero.'
          : 'Los encendidos son aquellos en los que se podría estar con lo que se ha leído.',
      partes: hechos.map((_, i) => deTrozo(i)),
    };
  }
  const lugar = hechos.findIndex((_, i) => deTrozo(i) === id);
  const suyo = hechos[lugar];
  if (suyo === undefined) return null;
  const [nombre, explicacion] = QUE_ES[suyo.expresion.clase];
  return {
    ...base,
    id,
    padre: 'automata',
    nombre,
    valor: suyo.expresion.clase === 'vacia' ? 'nada' : `\`${escribirExpresion(suyo.expresion)}\``,
    explicacion: `${explicacion} Se entra por el estado ${String(suyo.entra)} y se sale por el ${String(suyo.sale)}.`,
    relaciones: suyo.dentro.map((otro) => ({
      tipo: 'necesita' as const,
      hacia: deTrozo(otro),
      explicacion: 'Lo lleva dentro, y no le importa qué hay en él.',
    })),
  };
}

const adonde = (va: number | null | undefined): string =>
  va === undefined ? 'sin mirar' : va === null ? 'no se sigue' : nombreDeFila(va);

function deLaTabla(estado: Estado, id: IdPieza): PiezaViva | null {
  const { filas, clases, en } = estado;
  if (id === 'tabla')
    return {
      ...base,
      id,
      nombre: 'La tabla del determinista',
      valor: plural(filas.length, 'estado', 'estados').replace(/^0 estados$/u, 'vacía'),
      explicacion:
        'Cada lista distinta es una fila. Cuando se conoce una casilla, esa letra ya cuesta mirar la tabla y nada más.',
      partes: filas.map((_, i) => deFila(i)),
    };
  const cual = filas.findIndex((_, i) => id === deFila(i) || id.startsWith(`${deFila(i)}/`));
  const fila = filas[cual];
  if (fila === undefined) return null;
  if (id === deFila(cual))
    return {
      ...base,
      id,
      padre: 'tabla',
      nombre: `El estado ${nombreDeFila(cual)}`,
      valor: `${en === cual ? 'aquí se está, y ' : ''}${valeLaFila(estado, cual) ? 'vale' : 'no vale'}`,
      explicacion: `Es estar a la vez en ${fila.lista.join(', ')}. ${valeLaFila(estado, cual) ? 'Entre ellos está el final, así que el texto que acabe aquí vale.' : 'El final no está entre ellos.'}`,
      partes: clases.map((_, i) => deCasilla(cual, i)),
    };
  const lugar = clases.findIndex((_, i) => id === deCasilla(cual, i));
  const clase = clases[lugar];
  if (clase === undefined) return null;
  const va = fila.va[lugar];
  return {
    ...base,
    id,
    padre: deFila(cual),
    nombre: `Desde ${nombreDeFila(cual)} con \`${clase.escrita}\``,
    valor: adonde(va),
    explicacion:
      va === undefined
        ? 'Todavía no se ha mirado adónde llevan sus estados con esa letra.'
        : va === null
          ? 'De ninguno de sus estados sale un paso con esa letra.'
          : 'Es la lista que sale al leer esa letra desde todos los suyos.',
    relaciones:
      va === undefined || va === null
        ? []
        : [{ tipo: 'apunta' as const, hacia: deFila(va), explicacion: 'Aquí se va con esa letra.' }],
  };
}

function delTexto(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id !== 'texto') return null;
  const { texto, leidas, filas, en } = estado;
  const cuanto = Array.from(leidas).length;
  return {
    ...base,
    id,
    nombre: 'El texto',
    valor: `${String(cuanto)} de ${String(Math.max(cuanto, Array.from(texto).length))} letras`,
    explicacion:
      en === null && filas.length > 0
        ? 'La última letra no lleva a ningún sitio, y ya no puede valer.'
        : 'Se lee una sola vez, sin volver atrás.',
  };
}

const examinar = (estado: Estado, id: IdPieza): PiezaViva | null =>
  delTexto(estado, id) ?? delAutomata(estado, id) ?? deLaTabla(estado, id);

const RAICES = ['texto', 'automata', 'tabla'] as const;
const todas = (estado: Estado): readonly IdPieza[] => {
  const con = (id: IdPieza): readonly IdPieza[] => [id, ...(examinar(estado, id)?.partes ?? []).flatMap(con)];
  return RAICES.flatMap(con);
};
const conLoQueCambia = (
  antes: Estado,
  ahora: Estado,
  suceso: DistributiveOmit<Suceso, 'piezas'>,
): Transicion<Estado, Suceso> => ({
  estado: ahora,
  sucesos: [
    { ...suceso, piezas: todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id))) },
  ],
});
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/* — Lo que pasa —————————————————————————————————————————————————————————————————— */

const estaMontado = ({ montados, automata }: Estado): boolean => montados === automata.trozos.length;
const filaCon = ({ clases }: Estado, lista: Lista): Fila => ({ lista, va: clases.map(() => undefined) });

/** Mira una casilla: si ya se sabe, la lee; si no, sigue los pasos de todos los estados de la fila y apunta lo que sale. */
function mirar(
  estado: Estado,
  desde: number,
  clase: number,
): {
  readonly estado: Estado;
  readonly a: number | null;
  readonly llegan: number;
  readonly como: 'ya-se-sabia' | 'fila-nueva' | 'fila-de-antes';
} {
  const { automata, filas, clases } = estado;
  const fila = filas[desde];
  const sabida = fila?.va[clase];
  if (sabida !== undefined) return { estado, a: sabida, llegan: 0, como: 'ya-se-sabia' };
  const rango = clases[clase]?.rango;
  const { llegan, lista } =
    rango === undefined ? { llegan: [], lista: [] } : avanza(automata, fila?.lista ?? [], rango[0]);
  const deAntes = filas.findIndex((otra) => sonLaMisma(otra.lista, lista));
  const nueva = lista.length > 0 && deAntes === -1;
  const a = lista.length === 0 ? null : nueva ? filas.length : deAntes;
  const conLaCasilla = filas.map((otra, i) =>
    i === desde ? { ...otra, va: otra.va.map((va, j) => (j === clase ? a : va)) } : otra,
  );
  return {
    estado: { ...estado, filas: nueva ? [...conLaCasilla, filaCon(estado, lista)] : conLaCasilla },
    a,
    llegan: llegan.length,
    como: nueva ? 'fila-nueva' : 'fila-de-antes',
  };
}

function leer(estado: Estado, letra: string): Transicion<Estado, Suceso> {
  const { en, clases, leidas } = estado;
  if (en === null)
    return noSePuede(estado, 'La última letra no llevaba a ningún sitio. Empieza el texto otra vez.');
  const clase = claseDe(clases, letra);
  // Una letra que no sale en la expresión no lleva a ningún sitio, y no tiene columna.
  const {
    estado: mirado,
    a,
    llegan,
    como,
  } = clase === -1
    ? { estado, a: null, llegan: 0, como: 'fila-de-antes' as const }
    : mirar(estado, en, clase);
  const leido = { ...mirado, leidas: leidas + letra, en: a };
  const { sucesos } = conLoQueCambia(estado, leido, { tipo: 'lee', letra, desde: en, llegan, a, como });
  // Al acabar el texto de la escena se dice si vale. Con las letras del lector, lo dice la fila.
  const acaba: Suceso[] =
    a !== null && leido.leidas === estado.texto
      ? [{ tipo: 'acaba', texto: estado.texto, vale: valeLaFila(leido, a), piezas: [deFila(a), 'texto'] }]
      : [];
  return { estado: leido, sucesos: [...sucesos, ...acaba] };
}

const noSePuede = (estado: Estado, porque: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-se-puede', porque, piezas: ['texto'] }],
});

function empezar(estado: Estado): Transicion<Estado, Suceso> {
  const { automata, filas } = estado;
  const primera = alcanza(automata, [automata.principio]);
  const conFila = filas.length === 0 ? [filaCon(estado, primera)] : filas;
  return conLoQueCambia(
    estado,
    { ...estado, filas: conFila, leidas: '', en: 0 },
    { tipo: 'empieza', cuantos: primera.length },
  );
}

/** La primera casilla de la tabla que nadie ha mirado. */
function porMirar({ filas }: Estado): { readonly fila: number; readonly clase: number } | null {
  for (const [fila, { va }] of filas.entries()) {
    const clase = va.indexOf(undefined);
    if (clase !== -1) return { fila, clase };
  }
  return null;
}

/** La letra que toca, si lo que se está leyendo es el texto de la escena. */
const queToca = ({ texto, leidas, en }: Estado): string | null =>
  en !== null && texto.startsWith(leidas) ? (Array.from(texto.slice(leidas.length))[0] ?? null) : null;

function sigue(estado: Estado): Transicion<Estado, Suceso> {
  const { automata, montados, filas, clases } = estado;
  if (!estaMontado(estado)) {
    const trozo = automata.trozos[montados];
    if (trozo !== undefined)
      return conLoQueCambia(estado, { ...estado, montados: montados + 1 }, { tipo: 'monta', trozo });
  }
  if (filas.length === 0) return empezar(estado);
  const letra = queToca(estado);
  if (letra !== null) return leer(estado, letra);
  const falta = porMirar(estado);
  if (falta === null) return noSePuede(estado, 'La tabla está entera. Puedes leer otro texto con ella.');
  const { estado: mirado, a, como } = mirar(estado, falta.fila, falta.clase);
  return conLoQueCambia(estado, mirado, {
    tipo: 'rellena',
    fila: falta.fila,
    clase: clases[falta.clase]?.escrita ?? '',
    a,
    nueva: como === 'fila-nueva',
  });
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'sigue':
      return sigue(estado);
    case 'otra-vez':
      return estaMontado(estado) ? empezar(estado) : noSePuede(estado, 'Primero hay que montar el autómata.');
    case 'letra':
      if (Array.from(accion.letra).length !== 1) return noSePuede(estado, 'Se lee una letra cada vez.');
      return estado.filas.length === 0
        ? noSePuede(estado, 'Primero hay que montar el autómata y empezar.')
        : leer(estado, accion.letra);
  }
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'otra-vez') return 'Empieza el texto otra vez';
  if (accion.tipo === 'letra') return `Lee ${decirLetra(accion.letra)}`;
  const { automata, montados, filas, clases } = estado;
  const trozo = automata.trozos[montados];
  if (trozo !== undefined) {
    const { expresion } = trozo;
    return expresion.clase === 'vacia'
      ? 'Pone un trozo para nada'
      : `Monta \`${escribirExpresion(expresion)}\``;
  }
  if (filas.length === 0) return 'Se pone en el principio';
  const letra = queToca(estado);
  if (letra !== null) return `Lee ${decirLetra(letra)}`;
  const falta = porMirar(estado);
  return falta === null
    ? 'La tabla está entera'
    : `Mira adónde se va desde ${nombreDeFila(falta.fila)} con \`${clases[falta.clase]?.escrita ?? ''}\``;
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'monta': {
      const { expresion, entra, sale } = suceso.trozo;
      const escrita = `\`${escribirExpresion(expresion)}\``;
      switch (expresion.clase) {
        case 'vacia':
          return `Para saltarse algo, un paso libre del ${String(entra)} al ${String(sale)}.`;
        case 'letra':
          return `Para ${escrita}, dos estados. Del ${String(entra)} al ${String(sale)} solo se pasa leyendo.`;
        case 'seguidas':
          return `Para ${escrita}, la salida de lo primero se une con la entrada de lo segundo.`;
        case 'una-u-otra':
          return `Para ${escrita}, el ${String(entra)} abre un camino a cada lado, y se juntan en el ${String(sale)}.`;
        case 'repetida':
          return `Para ${escrita}, cuatro pasos libres. Uno de ellos vuelve atrás y da otra vuelta.`;
      }
      break;
    }
    case 'empieza':
      return `Sin leer nada se puede estar en ${plural(suceso.cuantos, 'estado', 'estados')}. Esa lista es la fila A.`;
    case 'lee': {
      const { letra, desde, llegan, a, como } = suceso;
      if (a === null)
        return `Con ${decirLetra(letra)} no se puede seguir desde ${nombreDeFila(desde)}. El texto no vale.`;
      if (como === 'ya-se-sabia')
        return `Lee ${decirLetra(letra)}. La tabla ya sabe que de ${nombreDeFila(desde)} se va a ${nombreDeFila(a)}.`;
      const pasan =
        llegan === 1 ? 'Uno de los estados puede seguir' : `${String(llegan)} de los estados pueden seguir`;
      const lista =
        como === 'fila-nueva'
          ? `La lista es nueva, y es la fila ${nombreDeFila(a)}.`
          : `Sale la misma lista que en la fila ${nombreDeFila(a)}.`;
      return `Lee ${decirLetra(letra)}. ${pasan}, y desde ahí se añaden los pasos libres. ${lista}`;
    }
    case 'acaba':
      return suceso.vale
        ? `Se ha acabado \`${suceso.texto}\`, y vale.`
        : `Se ha acabado \`${suceso.texto}\`, y no vale.`;
    case 'rellena': {
      const { fila, clase, a, nueva } = suceso;
      if (a === null) return `Desde ${nombreDeFila(fila)} con \`${clase}\` no se sigue.`;
      return `Desde ${nombreDeFila(fila)} con \`${clase}\` se va a ${nombreDeFila(a)}${nueva ? ', que es una lista nueva' : ''}.`;
    }
    case 'no-se-puede':
      return suceso.porque;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-thompson-nfa-dfa',
  iniciar: ({ expresion, texto }) => {
    const automata = thompson(expresion);
    return {
      expresion,
      texto,
      automata,
      clases: clasesDe(automata),
      montados: 0,
      leidas: '',
      filas: [],
      en: null,
    };
  },
  reducir,
  siguiente: (estado) =>
    !estaMontado(estado) || estado.filas.length === 0 || queToca(estado) !== null || porMirar(estado) !== null
      ? { tipo: 'sigue' }
      : null,
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'la lista no tiene más estados que el autómata, y ninguno dos veces',
      seCumple: ({ filas, automata }) =>
        filas.every(({ lista }) => new Set(lista).size === lista.length && lista.length <= automata.estados),
    },
    {
      nombre: 'cada fila es una lista distinta',
      seCumple: ({ filas }) => new Set(filas.map(({ lista }) => lista.join())).size === filas.length,
    },
    {
      nombre: 'leyendo con la tabla se llega a la misma lista que siguiendo los pasos',
      seCumple: ({ automata, leidas, filas, en }) => {
        if (filas.length === 0) return true;
        const lista = Array.from(leidas).reduce(
          (va, letra) => avanza(automata, va, letra.codePointAt(0) ?? 0).lista,
          alcanza(automata, [automata.principio]),
        );
        return sonLaMisma(lista, en === null ? [] : (filas[en]?.lista ?? []));
      },
    },
  ],
};
