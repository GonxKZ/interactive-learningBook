/**
 * El B-tree: cada nodo guarda varias claves en orden y, entre cada dos, un hijo. Todas las hojas están a la
 * misma altura, porque el árbol no crece por abajo: un nodo lleno se parte, sube la clave de en medio y, si
 * eso llega a la raíz, aparece otra encima.
 *
 * Se baja una sola vez, apuntando el camino en la pila. Los nodos se arreglan al volver.
 */
import type { Hecho, Manera } from './hechos.ts';
import {
  BYTES_DE_LA_CUENTA,
  CLAVE,
  MARCA_DE_HOJA,
  NADA,
  PUNTERO,
  claveDelNodo,
  clavesPorNodo,
  dejarHueco,
  hijoDelNodo,
  minimoPorNodo,
  tomarHueco,
} from './modelo.ts';
import type { Forma, GrabadoraDeArbol, Lado } from './modelo.ts';

/** Un nodo del camino y por dónde se ha salido de él: el orden de la clave en que se paró, que es el del hijo. */
interface Parada {
  readonly nodo: number;
  readonly orden: number;
}

function abrir(g: GrabadoraDeArbol<Hecho>, forma: Forma) {
  const dondeClave = claveDelNodo;
  const dondeHijo = (nodo: number, orden: number): number => hijoDelNodo(forma, nodo, orden);
  const clave = (nodo: number, orden: number): number => g.leer(dondeClave(nodo, orden), CLAVE);
  const hijo = (nodo: number, orden: number): number => g.leer(dondeHijo(nodo, orden), PUNTERO);
  const ponerClave = (nodo: number, orden: number, valor: number): void => {
    g.escribir(dondeClave(nodo, orden), CLAVE, valor);
  };
  const ponerHijo = (nodo: number, orden: number, valor: number): void => {
    g.escribir(dondeHijo(nodo, orden), PUNTERO, valor);
  };
  return {
    /** Cuántas claves tiene. `salto` si a este nodo se acaba de llegar por un puntero. */
    cuenta: (nodo: number, salto = false): number => g.leer(nodo, BYTES_DE_LA_CUENTA, salto),
    ponerCuenta: (nodo: number, n: number): void => {
      g.escribir(nodo, BYTES_DE_LA_CUENTA, n);
    },
    esHoja: (nodo: number): boolean => g.leer(nodo + MARCA_DE_HOJA, BYTES_DE_LA_CUENTA) === 1,
    clave,
    hijo,
    ponerClave,
    ponerHijo,
    estrenar: (hoja: boolean): number => {
      const nodo = tomarHueco(g, forma);
      g.escribir(nodo + MARCA_DE_HOJA, BYTES_DE_LA_CUENTA, hoja ? 1 : 0);
      return nodo;
    },
    /** Corre una posición a la derecha las claves desde `orden`, de la última a la primera. */
    abrirHueco: (nodo: number, orden: number, n: number): void => {
      for (let hueco = n; hueco > orden; hueco -= 1) ponerClave(nodo, hueco, clave(nodo, hueco - 1));
    },
    cerrarHueco: (nodo: number, orden: number, n: number): void => {
      for (let hueco = orden; hueco < n - 1; hueco += 1) ponerClave(nodo, hueco, clave(nodo, hueco + 1));
    },
    /** Lo mismo con los hijos, que son uno más que las claves. */
    abrirHuecoDeHijo: (nodo: number, orden: number, n: number): void => {
      for (let hueco = n + 1; hueco > orden; hueco -= 1) ponerHijo(nodo, hueco, hijo(nodo, hueco - 1));
    },
    cerrarHuecoDeHijo: (nodo: number, orden: number, n: number): void => {
      for (let hueco = orden; hueco < n; hueco += 1) ponerHijo(nodo, hueco, hijo(nodo, hueco + 1));
    },
  };
}
type Nodos = ReturnType<typeof abrir>;

interface Bajada {
  readonly esta: boolean;
  /** De la raíz al nodo de la clave o, si no está, a la hoja donde iría. Vacío si no hay árbol. */
  readonly camino: readonly Parada[];
}

/** En cada nodo mira las claves de una en una hasta la primera que no es menor. */
function bajar(g: GrabadoraDeArbol<Hecho>, nodos: Nodos, clave: number): Bajada {
  const camino: Parada[] = [];
  let nodo = g.cabecera().raiz;
  if (nodo === NADA) g.paso({ tipo: 'confirma', clave, candidato: null, n: 0 });
  while (nodo !== NADA) {
    const n = nodos.cuenta(nodo, camino.length > 0);
    const miradas: number[] = [];
    let orden = 0;
    let esta = false;
    while (orden < n) {
      const suya = nodos.clave(nodo, orden);
      miradas.push(suya);
      g.comparar();
      if (suya < clave) {
        orden += 1;
        continue;
      }
      g.comparar();
      esta = suya === clave;
      break;
    }
    camino.push({ nodo, orden });
    const hoja = esta ? g.mirar(nodo + MARCA_DE_HOJA) === 1 : nodos.esHoja(nodo);
    const hijo = esta || hoja ? NADA : nodos.hijo(nodo, orden);
    g.paso({ tipo: 'mira-nodo', clave, nodo, miradas, hoja, esta, hijo });
    if (esta) return { esta, camino };
    nodo = hijo;
  }
  return { esta: false, camino };
}

/**
 * Parte en dos el nodo lleno del final del camino. Si el padre también está lleno, se parte antes, y si no
 * hay padre se pone una raíz nueva. Devuelve el sitio, en una de las dos mitades, que era el del camino.
 */
function partir(g: GrabadoraDeArbol<Hecho>, forma: Forma, nodos: Nodos, camino: readonly Parada[]): Parada {
  const parada = camino.at(-1);
  if (parada === undefined) throw new Error('No hay ningún nodo que partir.');
  const { nodo, orden } = parada;
  const encima = sitioEnElPadre(g, forma, nodos, camino.slice(0, -1), nodo);
  const lleno = clavesPorNodo(forma);
  const medio = minimoPorNodo(forma);
  const hoja = nodos.esHoja(nodo);
  const nuevo = nodos.estrenar(hoja);
  const pasan: number[] = [];
  for (let desde = medio + 1; desde < lleno; desde += 1) {
    const clave = nodos.clave(nodo, desde);
    pasan.push(clave);
    nodos.ponerClave(nuevo, desde - medio - 1, clave);
  }
  if (!hoja)
    for (let desde = medio + 1; desde <= lleno; desde += 1)
      nodos.ponerHijo(nuevo, desde - medio - 1, nodos.hijo(nodo, desde));
  nodos.ponerCuenta(nuevo, lleno - medio - 1);
  const sube = nodos.clave(nodo, medio);
  nodos.ponerCuenta(nodo, medio);
  const { nodo: padre, orden: lugar } = encima;
  const n = nodos.cuenta(padre);
  nodos.abrirHueco(padre, lugar, n);
  nodos.abrirHuecoDeHijo(padre, lugar + 1, n);
  nodos.ponerClave(padre, lugar, sube);
  nodos.ponerHijo(padre, lugar + 1, nuevo);
  nodos.ponerCuenta(padre, n + 1);
  g.paso({ tipo: 'parte', nodo, nuevo, padre, sube, pasan });
  return orden <= medio ? { nodo, orden } : { nodo: nuevo, orden: orden - medio - 1 };
}

/** Dónde cae en el padre la clave que va a subir, con sitio ya hecho para ella. */
function sitioEnElPadre(
  g: GrabadoraDeArbol<Hecho>,
  forma: Forma,
  nodos: Nodos,
  camino: readonly Parada[],
  nodo: number,
): Parada {
  const padre = camino.at(-1);
  if (padre !== undefined)
    return nodos.cuenta(padre.nodo) === clavesPorNodo(forma) ? partir(g, forma, nodos, camino) : padre;
  const raiz = nodos.estrenar(false);
  nodos.ponerCuenta(raiz, 0);
  nodos.ponerHijo(raiz, 0, nodo);
  g.ponerCabecera({ raiz });
  g.paso({ tipo: 'raiz-nueva', nodo: raiz, debajo: nodo });
  return { nodo: raiz, orden: 0 };
}

/** Pasa una clave del hermano al padre y la del padre al nodo que se ha quedado corto. */
function pedirPrestada(
  g: GrabadoraDeArbol<Hecho>,
  nodos: Nodos,
  apuro: {
    readonly padre: number;
    readonly orden: number;
    readonly nodo: number;
    readonly hermano: number;
    readonly lado: Lado;
  },
): void {
  const { padre, orden, nodo, hermano, lado } = apuro;
  const n = nodos.cuenta(nodo);
  const suyas = nodos.cuenta(hermano);
  const hoja = nodos.esHoja(nodo);
  // La clave del padre que separa al nodo de ese hermano.
  const separa = lado === 'izquierda' ? orden - 1 : orden;
  const baja = nodos.clave(padre, separa);
  const cede = lado === 'izquierda' ? suyas - 1 : 0;
  const sube = nodos.clave(hermano, cede);
  if (lado === 'izquierda') {
    nodos.abrirHueco(nodo, 0, n);
    nodos.ponerClave(nodo, 0, baja);
    if (!hoja) {
      nodos.abrirHuecoDeHijo(nodo, 0, n);
      nodos.ponerHijo(nodo, 0, nodos.hijo(hermano, suyas));
    }
  } else {
    nodos.ponerClave(nodo, n, baja);
    if (!hoja) nodos.ponerHijo(nodo, n + 1, nodos.hijo(hermano, 0));
    nodos.cerrarHueco(hermano, 0, suyas);
    if (!hoja) nodos.cerrarHuecoDeHijo(hermano, 0, suyas);
  }
  nodos.ponerClave(padre, separa, sube);
  nodos.ponerCuenta(nodo, n + 1);
  nodos.ponerCuenta(hermano, suyas - 1);
  g.paso({ tipo: 'presta', de: hermano, a: nodo, padre, baja, sube, conHijo: !hoja });
}

/**
 * Junta dos hermanos y, entre ellos, la clave del padre que los separaba. El de la derecha se devuelve.
 * Dice cuántas claves le quedan al padre.
 */
function fundir(
  g: GrabadoraDeArbol<Hecho>,
  nodos: Nodos,
  {
    padre,
    separa,
    nodo,
    con,
  }: { readonly padre: number; readonly separa: number; readonly nodo: number; readonly con: number },
): number {
  const n = nodos.cuenta(nodo);
  const suyas = nodos.cuenta(con);
  const hoja = nodos.esHoja(nodo);
  const baja = nodos.clave(padre, separa);
  nodos.ponerClave(nodo, n, baja);
  for (let orden = 0; orden < suyas; orden += 1)
    nodos.ponerClave(nodo, n + 1 + orden, nodos.clave(con, orden));
  if (!hoja)
    for (let orden = 0; orden <= suyas; orden += 1)
      nodos.ponerHijo(nodo, n + 1 + orden, nodos.hijo(con, orden));
  nodos.ponerCuenta(nodo, n + 1 + suyas);
  const delPadre = nodos.cuenta(padre);
  nodos.cerrarHueco(padre, separa, delPadre);
  nodos.cerrarHuecoDeHijo(padre, separa + 1, delPadre);
  nodos.ponerCuenta(padre, delPadre - 1);
  dejarHueco(g, con);
  g.paso({ tipo: 'funde', nodo, con, padre, baja });
  return delPadre - 1;
}

/** Sube por el camino mientras haya un nodo con menos claves de las que debe. `enLaHoja` son las que le quedan a ella. */
function rellenar(
  g: GrabadoraDeArbol<Hecho>,
  forma: Forma,
  nodos: Nodos,
  camino: readonly Parada[],
  enLaHoja: number,
): void {
  const minimo = minimoPorNodo(forma);
  let quedan = enLaHoja;
  for (let nivel = camino.length - 1; nivel > 0; nivel -= 1) {
    const corto = camino[nivel];
    const encima = camino[nivel - 1];
    if (corto === undefined || encima === undefined || quedan >= minimo) return;
    const { nodo: padre, orden } = encima;
    const { nodo } = corto;
    const izquierdo = orden > 0 ? nodos.hijo(padre, orden - 1) : NADA;
    if (izquierdo !== NADA && nodos.cuenta(izquierdo, true) > minimo) {
      pedirPrestada(g, nodos, { padre, orden, nodo, hermano: izquierdo, lado: 'izquierda' });
      return;
    }
    const derecho = orden < nodos.cuenta(padre) ? nodos.hijo(padre, orden + 1) : NADA;
    if (derecho !== NADA && nodos.cuenta(derecho, true) > minimo) {
      pedirPrestada(g, nodos, { padre, orden, nodo, hermano: derecho, lado: 'derecha' });
      return;
    }
    quedan = fundir(
      g,
      nodos,
      izquierdo === NADA
        ? { padre, separa: orden, nodo, con: derecho }
        : { padre, separa: orden - 1, nodo: izquierdo, con: nodo },
    );
  }
  if (quedan === 0) bajarLaRaiz(g, nodos);
}

/** Una raíz sin claves sobra: su único hijo ocupa su lugar y el árbol pierde un piso. */
function bajarLaRaiz(g: GrabadoraDeArbol<Hecho>, nodos: Nodos): void {
  const { raiz } = g.cabecera();
  const nueva = nodos.esHoja(raiz) ? NADA : nodos.hijo(raiz, 0);
  dejarHueco(g, raiz);
  g.ponerCabecera({ raiz: nueva });
  g.paso({ tipo: 'raiz-vacia', nodo: raiz, nueva });
}

/** Si la clave está en un nodo de dentro, la cambia por la anterior, que está en una hoja, y se quita esa. */
function llevarALaHoja(
  g: GrabadoraDeArbol<Hecho>,
  nodos: Nodos,
  camino: readonly Parada[],
  clave: number,
): readonly Parada[] {
  const parada = camino.at(-1);
  if (parada === undefined || nodos.esHoja(parada.nodo)) return camino;
  const resto: Parada[] = [];
  let nodo = nodos.hijo(parada.nodo, parada.orden);
  let n = nodos.cuenta(nodo, true);
  while (!nodos.esHoja(nodo)) {
    resto.push({ nodo, orden: n });
    nodo = nodos.hijo(nodo, n);
    n = nodos.cuenta(nodo, true);
  }
  const otra = nodos.clave(nodo, n - 1);
  nodos.ponerClave(parada.nodo, parada.orden, otra);
  g.paso({ tipo: 'cambia-por', clave, nodo: parada.nodo, otra, hoja: nodo });
  return [...camino, ...resto, { nodo, orden: n - 1 }];
}

export const b: Manera = {
  buscar: (g, forma, clave) => {
    const { esta, camino } = bajar(g, abrir(g, forma), clave);
    const parada = camino.at(-1);
    return esta && parada !== undefined ? claveDelNodo(parada.nodo, parada.orden) : null;
  },
  poner: (g, forma, clave) => {
    const nodos = abrir(g, forma);
    const { esta, camino } = bajar(g, nodos, clave);
    if (esta) return false;
    const { n: total } = g.cabecera();
    const parada = camino.at(-1);
    if (parada === undefined) {
      const raiz = nodos.estrenar(true);
      nodos.ponerClave(raiz, 0, clave);
      nodos.ponerCuenta(raiz, 1);
      g.ponerCabecera({ raiz, n: 1 });
      g.paso({ tipo: 'mete', clave, nodo: raiz, orden: 0, corren: 0, primera: true });
      return true;
    }
    const lleno = nodos.cuenta(parada.nodo) === clavesPorNodo(forma);
    const { nodo, orden } = lleno ? partir(g, forma, nodos, camino) : parada;
    const n = nodos.cuenta(nodo);
    nodos.abrirHueco(nodo, orden, n);
    nodos.ponerClave(nodo, orden, clave);
    nodos.ponerCuenta(nodo, n + 1);
    g.ponerCabecera({ n: total + 1 });
    g.paso({ tipo: 'mete', clave, nodo, orden, corren: n - orden, primera: false });
    return true;
  },
  quitar: (g, forma, clave) => {
    const nodos = abrir(g, forma);
    const { esta, camino: hasta } = bajar(g, nodos, clave);
    if (!esta) return false;
    const camino = llevarALaHoja(g, nodos, hasta, clave);
    const parada = camino.at(-1);
    if (parada === undefined) return false;
    const { nodo, orden } = parada;
    const n = nodos.cuenta(nodo);
    const sale = g.mirar(claveDelNodo(nodo, orden));
    nodos.cerrarHueco(nodo, orden, n);
    nodos.ponerCuenta(nodo, n - 1);
    g.ponerCabecera({ n: g.cabecera().n - 1 });
    const corto = n - 1 < (camino.length === 1 ? 1 : minimoPorNodo(forma));
    g.paso({ tipo: 'saca', clave: sale, nodo, corren: n - 1 - orden, quedan: n - 1, corto });
    rellenar(g, forma, nodos, camino, n - 1);
    return true;
  },
  recorrer: (g, forma) => {
    const nodos = abrir(g, forma);
    const claves: number[] = [];
    const bajo = (nodo: number, salto: boolean): void => {
      const n = nodos.cuenta(nodo, salto);
      if (nodos.esHoja(nodo)) {
        const estas = Array.from({ length: n }, (_, orden) => nodos.clave(nodo, orden));
        claves.push(...estas);
        g.paso({ tipo: 'recorre', lugar: nodo, claves: estas, viene: 'baja' });
        return;
      }
      for (let orden = 0; orden <= n; orden += 1) {
        bajo(nodos.hijo(nodo, orden), true);
        if (orden === n) return;
        const clave = nodos.clave(nodo, orden);
        claves.push(clave);
        g.paso({ tipo: 'recorre', lugar: nodo, claves: [clave], viene: 'sube' });
      }
    };
    const { raiz } = g.cabecera();
    if (raiz !== NADA) bajo(raiz, false);
    g.paso({ tipo: 'fin-del-recorrido', cuantas: claves.length });
    return claves;
  },
};
