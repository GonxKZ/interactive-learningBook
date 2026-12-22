/**
 * Un árbol rojinegro que se va retocando al meter y al sacar, como el de Linux. Las reglas son las de siempre: la raíz
 * es negra, un nodo rojo no tiene hijos rojos y todos los caminos pasan por el mismo número de negros. De ahí sale que
 * ningún camino mida más del doble que otro.
 *
 * Lo que había no cambia nunca. Cada operación devuelve los árboles por los que ha pasado, para poder mirarlos.
 */
export interface Nodo<Valor> {
  readonly rojo: boolean;
  readonly clave: number;
  readonly valor: Valor;
  readonly izquierdo: Arbol<Valor>;
  readonly derecho: Arbol<Valor>;
}
export type Arbol<Valor> = Nodo<Valor> | null;

/** Lo que le pasa al árbol de una vez, y cómo queda después. */
export interface Retoque<Valor> {
  readonly que: 'entra' | 'sale' | 'gira' | 'pinta';
  /** El que entra o sale, el que baja al girar o el que ha hecho falta pintar. */
  readonly quien: Valor;
  readonly arbol: Arbol<Valor>;
}

/* — El mismo árbol con enlaces hacia arriba, para trabajar en él ————————————— */

type Lado = 'izquierdo' | 'derecho';
const OTRO = { izquierdo: 'derecho', derecho: 'izquierdo' } as const;

interface Rama<Valor> {
  readonly clave: number;
  readonly valor: Valor;
  rojo: boolean;
  padre: Rama<Valor> | null;
  izquierdo: Rama<Valor> | null;
  derecho: Rama<Valor> | null;
}
interface Copia<Valor> {
  raiz: Rama<Valor> | null;
}

function copiar<Valor>(arbol: Arbol<Valor>, padre: Rama<Valor> | null = null): Rama<Valor> | null {
  if (arbol === null) return null;
  const rama: Rama<Valor> = { ...arbol, padre, izquierdo: null, derecho: null };
  rama.izquierdo = copiar(arbol.izquierdo, rama);
  rama.derecho = copiar(arbol.derecho, rama);
  return rama;
}
const fijar = <Valor>(rama: Rama<Valor> | null): Arbol<Valor> =>
  rama === null
    ? null
    : {
        rojo: rama.rojo,
        clave: rama.clave,
        valor: rama.valor,
        izquierdo: fijar(rama.izquierdo),
        derecho: fijar(rama.derecho),
      };

const ladoDe = <Valor>(rama: Rama<Valor>): Lado => (rama.padre?.izquierdo === rama ? 'izquierdo' : 'derecho');

/** Pone `nueva` donde estaba `vieja`. */
function sustituir<Valor>(copia: Copia<Valor>, vieja: Rama<Valor>, nueva: Rama<Valor> | null): void {
  const { padre } = vieja;
  if (padre === null) copia.raiz = nueva;
  else padre[ladoDe(vieja)] = nueva;
  if (nueva !== null) nueva.padre = padre;
}

/** `rama` baja hacia `lado`, y sube el hijo que tenía al otro. Los que había en medio cambian de padre. */
function girar<Valor>(copia: Copia<Valor>, rama: Rama<Valor>, lado: Lado): void {
  const sube = rama[OTRO[lado]];
  if (sube === null) return;
  const enMedio = sube[lado];
  sustituir(copia, rama, sube);
  sube[lado] = rama;
  rama.padre = sube;
  rama[OTRO[lado]] = enMedio;
  if (enMedio !== null) enMedio.padre = rama;
}

/* — Meter ————————————————————————————————————————————————————————————————— */

/** Con la misma clave, el que llega después queda a la derecha. */
export function insertar<Valor>(arbol: Arbol<Valor>, clave: number, valor: Valor): readonly Retoque<Valor>[] {
  const copia: Copia<Valor> = { raiz: copiar(arbol) };
  const retoques: Retoque<Valor>[] = [];
  const apuntar = (que: Retoque<Valor>['que'], quien: Rama<Valor>): void => {
    retoques.push({ que, quien: quien.valor, arbol: fijar(copia.raiz) });
  };

  let padre: Rama<Valor> | null = null;
  let lado: Lado = 'izquierdo';
  for (let aqui = copia.raiz; aqui !== null; aqui = aqui[lado]) {
    padre = aqui;
    lado = clave < aqui.clave ? 'izquierdo' : 'derecho';
  }
  // La primera es la raíz, y la raíz es negra. Las demás entran en rojo, que no cambia la cuenta de los negros.
  let nueva: Rama<Valor> = { clave, valor, rojo: padre !== null, padre, izquierdo: null, derecho: null };
  if (padre === null) copia.raiz = nueva;
  else padre[lado] = nueva;
  apuntar('entra', nueva);

  while (nueva.rojo && nueva.padre?.rojo === true) {
    const suyo: Rama<Valor> = nueva.padre;
    const abuelo: Rama<Valor> | null = suyo.padre;
    if (abuelo === null) break;
    const haciaFuera = ladoDe(suyo);
    const tio = abuelo[OTRO[haciaFuera]];
    if (tio?.rojo === true) {
      suyo.rojo = false;
      tio.rojo = false;
      abuelo.rojo = abuelo.padre !== null;
      apuntar('pinta', abuelo);
      nueva = abuelo;
      continue;
    }
    if (ladoDe(nueva) !== haciaFuera) {
      girar(copia, suyo, haciaFuera);
      apuntar('gira', suyo);
      nueva = suyo;
      continue;
    }
    suyo.rojo = false;
    abuelo.rojo = true;
    girar(copia, abuelo, OTRO[haciaFuera]);
    apuntar('gira', abuelo);
  }
  return retoques;
}

/* — Sacar ————————————————————————————————————————————————————————————————— */

function buscar<Valor>(rama: Rama<Valor> | null, valor: Valor): Rama<Valor> | null {
  if (rama === null || rama.valor === valor) return rama;
  return buscar(rama.izquierdo, valor) ?? buscar(rama.derecho, valor);
}

/** Saca una rama de la copia. Si el camino se queda con un negro de menos, dice dónde. */
function arrancar<Valor>(
  copia: Copia<Valor>,
  rama: Rama<Valor>,
): { readonly padre: Rama<Valor>; readonly lado: Lado } | null {
  const { izquierdo, derecho } = rama;
  if (izquierdo !== null && derecho !== null) {
    // Ocupa su sitio el siguiente en orden, que se queda también con su color. El hueco es el que deja ese.
    let siguiente = derecho;
    while (siguiente.izquierdo !== null) siguiente = siguiente.izquierdo;
    const hueco = arrancar(copia, siguiente);
    sustituir(copia, rama, siguiente);
    siguiente.rojo = rama.rojo;
    for (const lado of ['izquierdo', 'derecho'] as const) {
      const hija = rama[lado];
      siguiente[lado] = hija;
      if (hija !== null) hija.padre = siguiente;
    }
    return hueco?.padre === rama ? { padre: siguiente, lado: hueco.lado } : hueco;
  }
  const { padre } = rama;
  const lado = ladoDe(rama);
  const hija = izquierdo ?? derecho;
  sustituir(copia, rama, hija);
  // Si tenía una sola, esa era roja y él negro: al subir se pinta y todo cuadra.
  if (hija !== null) hija.rojo = false;
  return rama.rojo || hija !== null || padre === null ? null : { padre, lado };
}

export function quitar<Valor>(arbol: Arbol<Valor>, valor: Valor): readonly Retoque<Valor>[] {
  const copia: Copia<Valor> = { raiz: copiar(arbol) };
  const rama = buscar(copia.raiz, valor);
  if (rama === null) return [];
  const retoques: Retoque<Valor>[] = [];
  const apuntar = (que: Retoque<Valor>['que'], quien: Rama<Valor>): void => {
    retoques.push({ que, quien: quien.valor, arbol: fijar(copia.raiz) });
  };
  let hueco = arrancar(copia, rama);
  apuntar('sale', rama);

  while (hueco !== null) {
    const { padre, lado }: { readonly padre: Rama<Valor>; readonly lado: Lado } = hueco;
    const hermano = padre[OTRO[lado]];
    if (hermano === null) break;
    if (hermano.rojo) {
      hermano.rojo = false;
      padre.rojo = true;
      girar(copia, padre, lado);
      apuntar('gira', padre);
      continue;
    }
    const lejos = hermano[OTRO[lado]];
    if (lejos?.rojo === true) {
      hermano.rojo = padre.rojo;
      padre.rojo = false;
      lejos.rojo = false;
      girar(copia, padre, lado);
      apuntar('gira', padre);
      break;
    }
    const cerca = hermano[lado];
    if (cerca?.rojo === true) {
      cerca.rojo = false;
      hermano.rojo = true;
      girar(copia, hermano, OTRO[lado]);
      apuntar('gira', hermano);
      continue;
    }
    // Se quita un negro también al otro lado. Si el padre era rojo, lo pone él; si no, la cuenta falla un piso más arriba.
    hermano.rojo = true;
    const seAcaba = padre.rojo || padre.padre === null;
    const sube = { padre: padre.padre ?? padre, lado: ladoDe(padre) };
    padre.rojo = false;
    apuntar('pinta', hermano);
    hueco = seAcaba ? null : sube;
  }
  return retoques;
}

/* — Mirar ————————————————————————————————————————————————————————————————— */

export const enOrden = <Valor>(arbol: Arbol<Valor>): readonly Nodo<Valor>[] =>
  arbol === null ? [] : [...enOrden(arbol.izquierdo), arbol, ...enOrden(arbol.derecho)];

/** Cuántos hay que mirar como mucho para llegar a cualquiera. */
export const altura = (arbol: Arbol<unknown>): number =>
  arbol === null ? 0 : 1 + Math.max(altura(arbol.izquierdo), altura(arbol.derecho));

/** Los pisos que puede llegar a tener con tantos nodos: con menos, un camino mediría más del doble que otro. */
export function pisosComoMucho(cuantos: number): number {
  const hacenFalta = (pisos: number): number =>
    pisos % 2 === 0 ? 2 ** (pisos / 2 + 1) - 2 : 3 * 2 ** ((pisos - 1) / 2) - 2;
  let pisos = 0;
  while (hacenFalta(pisos + 1) <= cuantos) pisos += 1;
  return pisos;
}

/** Cuántos negros hay en cualquier camino hacia abajo, o `null` si se rompe alguna de las reglas. */
export function alturaNegra<Valor>(arbol: Arbol<Valor>): number | null {
  if (arbol === null) return 0;
  const { rojo, izquierdo, derecho } = arbol;
  if (rojo && (izquierdo?.rojo === true || derecho?.rojo === true)) return null;
  const abajo = alturaNegra(izquierdo);
  return abajo === null || abajo !== alturaNegra(derecho) ? null : abajo + (rojo ? 0 : 1);
}

/** La raíz es negra, se cumplen las demás reglas y las claves van de menor a mayor. */
export const cumpleSusReglas = <Valor>(arbol: Arbol<Valor>): boolean =>
  arbol?.rojo !== true &&
  alturaNegra(arbol) !== null &&
  enOrden(arbol).every(({ clave }, lugar, todos) => clave >= (todos[lugar - 1]?.clave ?? clave));
