/** La lista, con los mismos accesos que `std::list` de libstdc++ 15 y en el mismo orden. */
import { rango } from '../comun/numeros.ts';
import type { CambioDelPuntero, Hecho } from './hechos.ts';
import {
  BYTES_DEL_NODO,
  DATO,
  DEL_NODO,
  DE_LA_LISTA,
  OBJETO,
  devolver,
  ordenDeCreacion,
  reservar,
  tandaDe,
} from './modelo.ts';
import type { Forma, GrabadoraDeSecuencia } from './modelo.ts';

type G = GrabadoraDeSecuencia<Hecho>;

/** Nodos que se crean en un paso cuando se añaden muchos. */
const DE_UNA_TANDA = 32;

export function listaVacia(g: G): void {
  g.escribir(DE_LA_LISTA.primero, DATO, OBJETO);
  g.escribir(DE_LA_LISTA.ultimo, DATO, OBJETO);
  g.escribir(DE_LA_LISTA.cuantos, DATO, 0);
}

function crearNodo(g: G, forma: Forma, valor: number): number {
  const nodo = reservar(g, forma, BYTES_DEL_NODO);
  g.escribir(nodo + DEL_NODO.valor, DATO, valor);
  return nodo;
}

/** Cambia la cuenta y dice cómo queda. */
function contarUno(g: G, cambio: 1 | -1): number {
  const cuantos = g.leer(DE_LA_LISTA.cuantos, DATO) + cambio;
  g.escribir(DE_LA_LISTA.cuantos, DATO, cuantos);
  return cuantos;
}

interface Enganche {
  readonly anterior: number;
  readonly cuantos: number;
}

/** Pone un nodo delante de otro: dos punteros suyos y uno de cada vecino. */
function enganchar(g: G, nodo: number, siguiente: number): Enganche {
  const anterior = g.leer(siguiente + DEL_NODO.anterior, DATO, siguiente !== OBJETO);
  g.escribir(nodo + DEL_NODO.siguiente, DATO, siguiente);
  g.escribir(nodo + DEL_NODO.anterior, DATO, anterior);
  g.escribir(anterior + DEL_NODO.siguiente, DATO, nodo);
  g.escribir(siguiente + DEL_NODO.anterior, DATO, nodo);
  return { anterior, cuantos: contarUno(g, 1) };
}

/** Mete un número delante de un nodo que ya se tiene a mano. */
export function meterDelante(g: G, forma: Forma, siguiente: number, valor: number): void {
  const nodo = crearNodo(g, forma, valor);
  g.ponerCabecera({ suelto: nodo });
  g.paso({ tipo: 'crea-nodo', nodo, valor });
  const { anterior, cuantos } = enganchar(g, nodo, siguiente);
  g.ponerCabecera({ va: null, suelto: null });
  g.paso({ tipo: 'engancha', nodo, valor, anterior, siguiente, cuantos });
}

export const anadir = (g: G, forma: Forma, valor: number): void => {
  meterDelante(g, forma, OBJETO, valor);
};

export function anadirSeguidos(g: G, forma: Forma, valor: number, cuantos: number): void {
  for (let puestos = 0; puestos < cuantos; puestos += DE_UNA_TANDA) {
    let hay = 0;
    const nodos = rango(puestos, Math.min(cuantos, puestos + DE_UNA_TANDA)).map((orden) => {
      const nodo = crearNodo(g, forma, valor + orden);
      hay = enganchar(g, nodo, OBJETO).cuantos;
      return nodo;
    });
    g.paso({ tipo: 'crea-seguidos', nodos, cuantos: hay });
  }
}

/** Va hasta el nodo de una posición, que puede ser la propia lista si se pide la de detrás del último. */
export function irA(g: G, posicion: number): number {
  const zancada = tandaDe(g.mirar(DE_LA_LISTA.cuantos));
  let nodo = g.leer(DE_LA_LISTA.primero, DATO);
  for (let pasados = 0; pasados < posicion;) {
    const hasta = Math.min(posicion, pasados + zancada);
    const nodos: number[] = [];
    for (; pasados < hasta; pasados += 1) {
      nodos.push(nodo);
      nodo = g.leer(nodo + DEL_NODO.siguiente, DATO, true);
    }
    g.ponerCabecera({ va: nodo });
    g.paso({ tipo: 'anda', nodos, posicion: pasados - 1, falta: posicion - pasados });
  }
  return nodo;
}

export function quitar(g: G, forma: Forma, posicion: number): void {
  const nodo = irA(g, posicion);
  const valor = g.mirar(nodo + DEL_NODO.valor);
  const cuantos = contarUno(g, -1);
  const siguiente = g.leer(nodo + DEL_NODO.siguiente, DATO, true);
  const anterior = g.leer(nodo + DEL_NODO.anterior, DATO);
  g.escribir(anterior + DEL_NODO.siguiente, DATO, siguiente);
  g.escribir(siguiente + DEL_NODO.anterior, DATO, anterior);
  devolver(g, forma, nodo);
  const { puntero: antes } = g.cabecera();
  const seVa = antes !== null && antes.suerte === 'vale' && antes.direccion === nodo + DEL_NODO.valor;
  const puntero: CambioDelPuntero | null = seVa ? { antes, ahora: 'perdido' } : null;
  g.ponerCabecera({ va: null, ...(seVa ? { puntero: { ...antes, suerte: 'perdido' } } : {}) });
  g.paso({ tipo: 'desengancha', nodo, valor, anterior, siguiente, cuantos, puntero });
}

export function recorrer(g: G): number {
  const zancada = tandaDe(g.mirar(DE_LA_LISTA.cuantos));
  let lleva = 0;
  let nodo = g.leer(DE_LA_LISTA.primero, DATO);
  if (nodo === OBJETO) {
    const cambiaLaSuma = g.cabecera().lleva !== lleva;
    g.ponerCabecera({ lleva });
    g.paso({ tipo: 'suma-nada', cambiaLaSuma });
  }
  for (let posicion = 0; nodo !== OBJETO;) {
    const nodos: number[] = [];
    let suman = 0;
    for (; nodos.length < zancada && nodo !== OBJETO;) {
      nodos.push(nodo);
      suman += g.leer(nodo + DEL_NODO.valor, DATO, true);
      nodo = g.leer(nodo + DEL_NODO.siguiente, DATO);
    }
    const cambiaLaSuma = g.cabecera().lleva !== lleva + suman;
    lleva += suman;
    const acaba = nodo === OBJETO;
    const seMueve = !acaba || g.cabecera().va !== null;
    g.ponerCabecera({ lleva, va: acaba ? null : nodo });
    g.paso({ tipo: 'suma-nodos', nodos, posicion, suman, lleva, cambiaLaSuma, seMueve, acaba });
    posicion += nodos.length;
  }
  return lleva;
}

/** Los nodos del principio, creados en el orden que dice la forma y enganchados en el que se recorren. */
export function crearLista(g: G, forma: Forma): void {
  listaVacia(g);
  const nodos = new Map<number, number>();
  for (const posicion of ordenDeCreacion(forma))
    nodos.set(posicion, crearNodo(g, forma, forma.inicial[posicion] ?? 0));
  for (const posicion of rango(0, forma.inicial.length)) enganchar(g, nodos.get(posicion) ?? OBJETO, OBJETO);
}
