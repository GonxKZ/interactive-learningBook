/**
 * De una expresión regular a un autómata. Primero se montan los trozos de Thompson, uno por operación. Después se lee un
 * texto con la lista de estados en los que se puede estar, y cada lista distinta es un estado del determinista. Al acabar
 * se rellena lo que falta de su tabla.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { alcanza, avanza, claseDe, clasesDe, sonLaMisma, thompson } from './automata.ts';
import type { Automata, Clase, Lista, Salto, Trozo } from './automata.ts';
import { enCodigo, escribirExpresion } from './expresion.ts';
import type { Expresion } from './expresion.ts';

export interface Configuracion {
  readonly expresion: Expresion;
  readonly texto: string;
  /** Para mirar solo el autómata. Se lee igual, y las listas no se apuntan en ninguna parte. */
  readonly sinTabla?: true;
}

/** Un estado del determinista: una lista que ya ha salido. */
export interface Fila {
  readonly lista: Lista;
  /** A qué fila se va con cada clase de letras. `null` si por ahí no se sigue, y `undefined` si no se ha mirado. */
  readonly va: readonly (number | null | undefined)[];
}

/** Una casilla de la tabla. Si la letra no sale en la expresión no tiene columna, y su clase es −1. */
export interface Casilla {
  readonly fila: number;
  readonly clase: number;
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
  /** La última casilla que se ha mirado, leyendo o rellenando la tabla. Al empezar un texto, ninguna. */
  readonly mirada: Casilla | null;
}

/** Hasta dónde se lee. En la tira no caben más letras. */
export const MAS_LETRAS = 12;

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'letra'; readonly letra: string }
  | { readonly tipo: 'otra-vez' };

/** Lo que sale al mirar una casilla: a qué fila se va, y si esa fila ya estaba. Sin tabla no se dice nada de filas. */
interface Mirada {
  readonly desde: number;
  readonly a: number | null;
  readonly como: 'ya-se-sabia' | 'fila-nueva' | 'fila-de-antes' | 'sin-tabla';

  /** Los pasos con letra que se dan, de qué estado a cuál, y cuántos se añaden después por pasos libres. */
  readonly pasos: readonly (readonly [de: number, a: number])[];
  readonly otros: number;
}

export type Suceso = (
  | {
      readonly tipo: 'monta';
      readonly trozo: Trozo;
      /** Los trozos que se juntan, si los hay. */
      readonly dentro: readonly Trozo[];
    }
  | { readonly tipo: 'empieza'; readonly lista: Lista; readonly fila: string | null }
  | ({ readonly tipo: 'lee'; readonly letra: string } & Mirada)
  | { readonly tipo: 'acaba'; readonly texto: string; readonly final: number; readonly vale: boolean }
  | ({ readonly tipo: 'rellena'; readonly clase: string } & Mirada)
  | { readonly tipo: 'no-se-puede'; readonly porque: string }
) & { readonly piezas: readonly IdPieza[] };

/** A, B, C… No llegan a la Z: con más de nueve filas la expresión no se admite. */
export const nombreDeFila = (fila: number): string => String.fromCodePoint(65 + fila);
export const deTrozo = (lugar: number): IdPieza => `automata/trozo-${String(lugar)}`;
export const deFila = (fila: number): IdPieza => `tabla/${nombreDeFila(fila).toLowerCase()}`;
export const deCasilla = (fila: number, clase: number): IdPieza => `${deFila(fila)}/${String(clase)}`;

export const valeLaFila = ({ filas, automata }: Estado, fila: number): boolean =>
  filas[fila]?.lista.includes(automata.final) === true;

/** Las listas de la tabla entera, en el orden en que salen, o `null` si son más de las que se piden. */
export function listasDe(automata: Automata, tope: number): readonly Lista[] | null {
  const listas: Lista[] = [alcanza(automata, [automata.principio])];
  const clases = clasesDe(automata);
  for (const lista of listas)
    for (const { rango } of clases) {
      const otra = avanza(automata, lista, rango[0]).lista;
      if (otra.length === 0 || listas.some((una) => sonLaMisma(una, otra))) continue;
      if (listas.push(otra) > tope) return null;
    }
  return listas;
}

/** Los estados que se nombran al montar un trozo, que son los que llevan su número en el dibujo. */
export function nombradosPor({ trozos }: Automata, lugar: number): Lista {
  const trozo = trozos[lugar];
  if (trozo === undefined) return [];
  const { expresion, entra, sale, dentro } = trozo;
  const [a, b] = dentro.map((cual) => trozos[cual]);
  if (expresion.clase === 'seguidas') return [a?.sale ?? entra, b?.entra ?? sale];
  return expresion.clase === 'repetida' ? [entra, sale, a?.entra ?? entra, a?.sale ?? sale] : [entra, sale];
}

/** Lo que se lee, dicho de manera que se vea. */
const decir = (escrito: string): string => {
  if (escrito === '') return 'nada';
  return /^\s$/u.test(escrito) ? 'un espacio' : enCodigo(escrito);
};
const ENTRE_COMAS = new Intl.ListFormat('es');
const enumerar = (lista: Lista): string => ENTRE_COMAS.format(lista.map(String));
const plural = (cuantos: number, uno: string, varios: string): string =>
  cuantos === 1 ? `un ${uno}` : `${String(cuantos)} ${varios}`;

/** «del 5 se pasa al 6 y del 9 al 10, y por pasos libres a otros 9». */
function decirElSalto({ pasos, otros }: Pick<Mirada, 'pasos' | 'otros'>): string {
  const leyendo =
    pasos.length > 4
      ? `${String(pasos.length)} de sus estados tienen un paso con esa letra`
      : ENTRE_COMAS.format(
          pasos.map(([de, a], lugar) =>
            lugar === 0 ? `del ${String(de)} se pasa al ${String(a)}` : `del ${String(de)} al ${String(a)}`,
          ),
        );
  if (otros === 0) return `${leyendo}, y de ahí no sale ningún paso libre`;
  return `${leyendo}, y por ${otros === 1 ? 'un paso libre a otro más' : `pasos libres a otros ${String(otros)}`}`;
}
const NADIE_SIGUE = 'Ninguno de sus estados tiene un paso con esa letra';

/* — Lo que se enciende ——————————————————————————————————————————————————————————— */

/** La lista que se ve en el autómata y, si se ha salido de otra leyendo, cuál era y por dónde. */
export interface Luces extends Salto {
  /** La fila de la tabla que es esa lista. */
  readonly fila: number | null;
  /** Los estados en los que se estaba antes de leer. */
  readonly parte: Lista;
  readonly casilla: Casilla | null;
}

const SIN_SALTO: Salto = { dados: [], llegan: [], lista: [] };
const saltoDe = ({ automata, clases, filas }: Estado, { fila, clase }: Casilla): Salto => {
  const rango = clases[clase]?.rango;
  return rango === undefined ? SIN_SALTO : avanza(automata, filas[fila]?.lista ?? [], rango[0]);
};

/** Lo que toca encender en este momento. Con `que` se enciende otra cosa: una fila, por su número, o una casilla. */
export function luces(estado: Estado, que: number | Casilla | null = null): Luces {
  const { filas, en, mirada } = estado;
  const casilla = typeof que === 'number' ? null : (que ?? mirada);
  if (casilla === null) {
    const fila = typeof que === 'number' ? que : en;
    const lista = fila === null ? [] : (filas[fila]?.lista ?? []);
    return { ...SIN_SALTO, lista, fila, parte: [], casilla };
  }
  const { lista: parte = [], va = [] } = filas[casilla.fila] ?? {};
  const fila = va[casilla.clase] ?? null;
  // Una casilla sin mirar no se cuenta antes de tiempo: solo se ve de dónde se saldría.
  return { ...(fila === null ? SIN_SALTO : saltoDe(estado, casilla)), fila, parte, casilla };
}

/* — Las piezas ——————————————————————————————————————————————————————————————————— */

const base = { padre: null, partes: [], relaciones: [] } as const;

function delAutomata(estado: Estado, id: IdPieza): PiezaViva | null {
  const { automata, montados, filas } = estado;
  const hechos = automata.trozos.slice(0, montados);
  if (id === 'automata')
    return {
      ...base,
      id,
      nombre: 'El autómata de Thompson',
      valor:
        filas.length === 0
          ? `${String(montados)} de ${String(automata.trozos.length)} trozos`
          : plural(luces(estado).lista.length, 'estado encendido', 'estados encendidos'),
      explicacion:
        filas.length === 0
          ? 'Un trozo por cada operación de la expresión, y los de dentro primero.'
          : 'Los encendidos son aquellos en los que se podría estar. A los llenos se ha llegado leyendo la letra, y a los claros después, por pasos libres. En los blancos se estaba antes de leer.',
      partes: hechos.flatMap(({ expresion }, i) => (expresion.clase === 'letra' ? [deTrozo(i)] : [])),
    };
  const lugar = hechos.findIndex((_, i) => deTrozo(i) === id);
  const suyo = hechos[lugar];
  // Las demás operaciones solo ponen pasos libres entre estos, y no hay nada suyo que señalar.
  if (suyo?.expresion.clase !== 'letra') return null;
  return {
    ...base,
    id,
    padre: 'automata',
    nombre: 'Un paso con letra',
    valor: decir(suyo.expresion.escrita),
    explicacion: `Va del estado ${String(suyo.entra)} al ${String(suyo.sale)}, y solo se da leyendo ${suyo.expresion.escrita.length > 1 ? 'una de esas letras' : 'esa letra'}.`,
  };
}

const adonde = (va: number | null | undefined): string =>
  va === undefined ? 'sin mirar' : va === null ? 'no se sigue' : nombreDeFila(va);

function deLaTabla(estado: Estado, id: IdPieza): PiezaViva | null {
  const { filas, clases, en, sinTabla } = estado;
  if (sinTabla) return null;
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
      explicacion: `Es estar a la vez en ${enumerar(fila.lista)}. ${valeLaFila(estado, cual) ? `Entre ellos está el ${String(estado.automata.final)}, que es el final, así que el texto que acabe aquí vale.` : `El final es el ${String(estado.automata.final)}, y no está entre ellos.`}`,
      partes: clases.map((_, i) => deCasilla(cual, i)),
    };
  const lugar = clases.findIndex((_, i) => id === deCasilla(cual, i));
  const clase = clases[lugar];
  if (clase === undefined) return null;
  const va = fila.va[lugar];
  const salto = decirElSalto(salidaDe(estado, { fila: cual, clase: lugar }));
  return {
    ...base,
    id,
    padre: deFila(cual),
    nombre: `Desde ${nombreDeFila(cual)} con ${decir(clase.escrita)}`,
    valor: adonde(va),
    explicacion:
      va === undefined
        ? 'Todavía no se ha mirado adónde llevan sus estados con esa letra.'
        : va === null
          ? `${NADIE_SIGUE}.`
          : `${salto.charAt(0).toUpperCase()}${salto.slice(1)}. Esa lista es la fila ${nombreDeFila(va)}.`,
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

const raices = ({ sinTabla }: Estado): readonly IdPieza[] =>
  sinTabla ? ['texto', 'automata'] : ['texto', 'automata', 'tabla'];
const todas = (estado: Estado): readonly IdPieza[] => {
  const con = (id: IdPieza): readonly IdPieza[] => [id, ...(examinar(estado, id)?.partes ?? []).flatMap(con)];
  return raices(estado).flatMap(con);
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

/** Lo que se cuenta de una casilla: los pasos con letra que se dan desde su fila, y cuántos estados se añaden detrás. */
function salidaDe(estado: Estado, casilla: Casilla): Pick<Mirada, 'pasos' | 'otros'> {
  const { dados, llegan, lista } = saltoDe(estado, casilla);
  const pasos = dados.flatMap((lugar) => {
    const paso = estado.automata.pasos[lugar];
    return paso === undefined ? [] : [[paso.de, paso.a] as const];
  });
  return { pasos, otros: lista.length - llegan.length };
}

/** Mira una casilla: si ya se sabe, la lee; si no, sigue los pasos de todos los estados de la fila y apunta lo que sale. */
function mirar(estado: Estado, casilla: Casilla): { readonly estado: Estado; readonly mirada: Mirada } {
  const { filas, sinTabla } = estado;
  const { fila: desde, clase } = casilla;
  const despues = { ...estado, mirada: casilla };
  const contada = { desde, ...salidaDe(estado, casilla) };
  const sabida = filas[desde]?.va[clase];
  if (sabida !== undefined)
    return {
      estado: despues,
      mirada: { ...contada, a: sabida, como: sinTabla ? 'sin-tabla' : 'ya-se-sabia' },
    };
  const { lista } = saltoDe(estado, casilla);
  const deAntes = filas.findIndex((otra) => sonLaMisma(otra.lista, lista));
  const nueva = lista.length > 0 && deAntes === -1;
  const a = lista.length === 0 ? null : nueva ? filas.length : deAntes;
  const conLaCasilla = filas.map((otra, i) =>
    i === desde ? { ...otra, va: otra.va.map((va, j) => (j === clase ? a : va)) } : otra,
  );
  return {
    estado: { ...despues, filas: nueva ? [...conLaCasilla, filaCon(estado, lista)] : conLaCasilla },
    mirada: { ...contada, a, como: sinTabla ? 'sin-tabla' : nueva ? 'fila-nueva' : 'fila-de-antes' },
  };
}

function leer(estado: Estado, letra: string): Transicion<Estado, Suceso> {
  const { en, clases, leidas } = estado;
  if (en === null)
    return noSePuede(estado, 'La última letra no llevaba a ningún sitio. Empieza el texto otra vez.');
  if (Array.from(leidas).length >= MAS_LETRAS)
    return noSePuede(estado, 'Con doce letras basta. Empieza el texto otra vez.');
  const { estado: mirado, mirada } = mirar(estado, { fila: en, clase: claseDe(clases, letra) });
  const leido = { ...mirado, leidas: leidas + letra, en: mirada.a };
  const { sucesos } = conLoQueCambia(estado, leido, { tipo: 'lee', letra, ...mirada });
  // Al acabar el texto de la escena se dice si vale. Con las letras del lector, lo dice la fila.
  const { texto, automata, sinTabla } = estado;
  const acaba: Suceso[] =
    mirada.a !== null && leido.leidas === texto
      ? [
          {
            tipo: 'acaba',
            texto,
            final: automata.final,
            vale: valeLaFila(leido, mirada.a),
            piezas: [sinTabla ? 'automata' : deFila(mirada.a), 'texto'],
          },
        ]
      : [];
  return { estado: leido, sucesos: [...sucesos, ...acaba] };
}

const noSePuede = (estado: Estado, porque: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-se-puede', porque, piezas: ['texto'] }],
});

function empezar(estado: Estado): Transicion<Estado, Suceso> {
  const { automata, filas, sinTabla } = estado;
  const lista = alcanza(automata, [automata.principio]);
  const conFila = filas.length === 0 ? [filaCon(estado, lista)] : filas;
  return conLoQueCambia(
    estado,
    { ...estado, filas: conFila, leidas: '', en: 0, mirada: null },
    { tipo: 'empieza', lista, fila: sinTabla ? null : nombreDeFila(0) },
  );
}

/** La primera casilla de la tabla que nadie ha mirado. */
function porMirar({ filas, sinTabla }: Estado): Casilla | null {
  if (sinTabla) return null;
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
  const trozo = automata.trozos[montados];
  if (trozo !== undefined) {
    const dentro = trozo.dentro.flatMap((lugar) => automata.trozos[lugar] ?? []);
    return conLoQueCambia(estado, { ...estado, montados: montados + 1 }, { tipo: 'monta', trozo, dentro });
  }
  if (filas.length === 0) return empezar(estado);
  const letra = queToca(estado);
  if (letra !== null) return leer(estado, letra);
  const falta = porMirar(estado);
  if (falta === null)
    return noSePuede(
      estado,
      estado.sinTabla
        ? 'El texto está leído. Puedes empezar otro y leer las letras que quieras.'
        : 'La tabla está entera. Puedes leer otro texto con ella.',
    );
  const { estado: mirado, mirada } = mirar(estado, falta);
  return conLoQueCambia(estado, mirado, {
    tipo: 'rellena',
    clase: clases[falta.clase]?.escrita ?? '',
    ...mirada,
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
  if (accion.tipo === 'letra') return `Lee ${decir(accion.letra)}`;
  const { automata, montados, filas, clases } = estado;
  const trozo = automata.trozos[montados];
  if (trozo !== undefined)
    return trozo.expresion.clase === 'vacia'
      ? 'Monta un trozo que no lee nada'
      : `Monta ${decir(escribirExpresion(trozo.expresion))}`;
  if (filas.length === 0) return 'Se pone en el principio';
  const letra = queToca(estado);
  if (letra !== null) return `Lee ${decir(letra)}`;
  const falta = porMirar(estado);
  if (falta === null) return estado.sinTabla ? 'El texto está leído' : 'La tabla está entera';
  return `Mira adónde se va desde ${nombreDeFila(falta.fila)} con ${decir(clases[falta.clase]?.escrita ?? '')}`;
}

function alMontar({ expresion, entra, sale }: Trozo, [a, b]: readonly Trozo[]): string {
  const para = `Para ${decir(escribirExpresion(expresion))}`;
  const [desde, hasta] = [String(entra), String(sale)];
  switch (expresion.clase) {
    case 'vacia':
      return `Para no poner nada, un paso libre del ${desde} al ${hasta}, que se da sin leer ninguna letra.`;
    case 'letra':
      return `${para}, dos estados. Del ${desde} al ${hasta} solo se pasa leyendo.`;
    case 'seguidas':
      return `${para}, la salida de lo primero, el ${String(a?.sale)}, se une con la entrada de lo segundo, el ${String(b?.entra)}.`;
    case 'una-u-otra':
      return `${para}, el ${desde} abre un camino a cada lado, y se juntan en el ${hasta}.`;
    case 'repetida':
      return `${para}, cuatro pasos libres, que no leen nada. El del ${String(a?.sale)} al ${String(a?.entra)} da otra vuelta, y el del ${desde} al ${hasta} se lo salta todo.`;
  }
}

/** A qué fila se ha ido a parar, y si ya se conocía. */
const queLista = ({ desde, a, como }: Mirada & { readonly a: number }): string => {
  if (como === 'fila-nueva') return `Es una lista nueva, la fila ${nombreDeFila(a)}.`;
  return desde === a
    ? `Sale la misma lista de la que venía, la de ${nombreDeFila(a)}.`
    : `Esa lista ya estaba, y es la fila ${nombreDeFila(a)}.`;
};

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'monta':
      return alMontar(suceso.trozo, suceso.dentro);
    case 'empieza':
      return `Sin leer nada se puede estar en ${enumerar(suceso.lista)}.${suceso.fila === null ? '' : ` Esa lista es la fila ${suceso.fila}.`}`;
    case 'lee': {
      const { letra, desde, a, como } = suceso;
      const [lee, fila] = [`Lee ${decir(letra)}.`, nombreDeFila(desde)];
      if (a === null)
        return como === 'sin-tabla'
          ? `${lee} Ninguno de los estados encendidos tiene un paso con esa letra. No queda ninguno, y el texto no vale.`
          : `${lee} Desde ${fila} no se puede seguir. ${NADIE_SIGUE}, y el texto no vale.`;
      if (como === 'ya-se-sabia')
        return `${lee} La tabla ya sabe que de ${fila} se va a ${nombreDeFila(a)}, y no hay que mirar los estados.`;
      const salto = decirElSalto(suceso);
      const contado = `${lee} ${salto.charAt(0).toUpperCase()}${salto.slice(1)}.`;
      return como === 'sin-tabla' ? contado : `${contado} ${queLista({ ...suceso, a })}`;
    }
    case 'acaba': {
      const { texto, final, vale } = suceso;
      return `Se ha acabado ${enCodigo(texto)}. ${
        vale
                    ? `Entre los encendidos está el ${String(final)}, que es el final, así que vale.`
          : `El final es el ${String(final)} y no está encendido, así que no vale.`
      }`;
    }
    case 'rellena': {
      const { desde, clase, a } = suceso;
      const salida = `Desde ${nombreDeFila(desde)} con ${decir(clase)}`;
      if (a === null) return `${salida} no se sigue. ${NADIE_SIGUE}.`;
      return `${salida}, ${decirElSalto(suceso)}. ${queLista({ ...suceso, a })}`;
    }
    case 'no-se-puede':
      return suceso.porque;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-thompson-nfa-dfa',
  iniciar: (configuracion) => {
    const automata = thompson(configuracion.expresion);
    return {
      ...configuracion,
      automata,
      clases: clasesDe(automata),
      montados: 0,
      leidas: '',
      filas: [],
      en: null,
      mirada: null,
    };
  },
  reducir,
  siguiente: (estado) =>
    !estaMontado(estado) || estado.filas.length === 0 || queToca(estado) !== null || porMirar(estado) !== null
      ? { tipo: 'sigue' }
      : null,
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: raices,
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
      nombre: 'lo que se enciende es la lista de una fila, o nada',
      seCumple: (estado) => {
        const { fila, lista } = luces(estado);
        return sonLaMisma(lista, fila === null ? [] : (estado.filas[fila]?.lista ?? []));
      },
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
