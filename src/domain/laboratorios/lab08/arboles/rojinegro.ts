/**
 * El árbol rojinegro, con las operaciones de `std::set` de libstdc++: al insertar y al borrar deja la misma
 * forma, los mismos colores y los mismos nodos en las mismas direcciones.
 *
 * Reglas: la raíz es negra, un rojo no tiene hijos rojos y todos los caminos de la raíz abajo pasan por los
 * mismos negros. De ahí sale que ningún camino mide más del doble que otro.
 */
import type { Hecho, Manera, Nombrado, Proposito } from './hechos.ts';
import {
  BYTES_DEL_COLOR,
  CAMPO,
  CLAVE,
  NADA,
  NEGRO,
  NODO,
  PUNTERO,
  ROJO,
  devolver,
  otroLado,
  reservar,
} from './modelo.ts';
import type { Color, Forma, GrabadoraDeArbol, Lado, Libreta } from './modelo.ts';

type Puntero = 'padre' | 'izquierda' | 'derecha';

/**
 * Los nodos vistos a través de la grabadora. La primera lectura de uno es un salto, porque su dirección se
 * acaba de leer en otro. Después el programa ya la tiene en un registro, salvo al recorrer, que solo se
 * acuerda del nodo en el que está.
 */
function abrir(g: GrabadoraDeArbol<Hecho>, recuerda: 'todos' | 'el-ultimo' = 'todos') {
  const conocidos = new Set<number>([g.cabecera().raiz]);
  const salta = (nodo: number): boolean => {
    if (conocidos.has(nodo)) return false;
    if (recuerda === 'el-ultimo') conocidos.clear();
    conocidos.add(nodo);
    return true;
  };
  const seguir = (nodo: number, cual: Puntero): number => g.leer(nodo + CAMPO[cual], PUNTERO, salta(nodo));
  return {
    clave: (nodo: number): number => g.leer(nodo + CAMPO.clave, CLAVE, salta(nodo)),
    color: (nodo: number): number => g.leer(nodo + CAMPO.color, BYTES_DEL_COLOR, salta(nodo)),
    seguir,
    pintar: (nodo: number, color: Color): void => {
      g.escribir(nodo + CAMPO.color, BYTES_DEL_COLOR, color);
    },
    apuntar: (nodo: number, cual: Puntero, a: number): void => {
      g.escribir(nodo + CAMPO[cual], PUNTERO, a);
    },
    estrenar: (nodo: number, clave: number, padre: number): void => {
      conocidos.add(nodo);
      g.escribir(nodo + CAMPO.clave, CLAVE, clave);
      g.escribir(nodo + CAMPO.padre, PUNTERO, padre);
      g.escribir(nodo + CAMPO.izquierda, PUNTERO, NADA);
      g.escribir(nodo + CAMPO.derecha, PUNTERO, NADA);
      g.escribir(nodo + CAMPO.color, BYTES_DEL_COLOR, ROJO);
    },
  };
}
type Nodos = ReturnType<typeof abrir>;

/** Un nodo con su clave, para contar el paso. El programa no la lee para esto. */
const nombrar = (g: Libreta, nodo: number): Nombrado => ({
  nodo,
  clave: g.mirar(nodo + CAMPO.clave),
});

interface Bajada {
  /** El nodo de la clave, si está. */
  readonly hallado: number | null;
  /** El último por el que se ha pasado y por qué lado: de ahí se colgaría. */
  readonly ultimo: number;
  readonly lado: Lado;
}

/**
 * Baja hasta el fondo con una sola comparación por nodo, como `lower_bound`, y al final comprueba el último
 * que no era menor que la clave. No se para antes aunque pase por encima de ella.
 */
function bajar(g: GrabadoraDeArbol<Hecho>, nodos: Nodos, clave: number): Bajada {
  let nodo = g.cabecera().raiz;
  let candidato = NADA;
  let ultimo = NADA;
  let porDonde: Lado = 'izquierda';
  while (nodo !== NADA) {
    const suya = nodos.clave(nodo);
    g.comparar();
    const lado: Lado = suya < clave ? 'derecha' : 'izquierda';
    const hijo = nodos.seguir(nodo, lado);
    if (lado === 'izquierda') candidato = nodo;
    g.paso({ tipo: 'baja', clave, en: { nodo, clave: suya }, lado, hijo });
    ultimo = nodo;
    porDonde = lado;
    nodo = hijo;
  }
  const suya = candidato === NADA ? null : nodos.clave(candidato);
  if (suya !== null) g.comparar();
  const { n } = g.cabecera();
  g.paso({
    tipo: 'confirma',
    clave,
    candidato: suya === null ? null : { en: 'nodo', lugar: candidato, clave: suya },
    n,
  });
  return { hallado: suya === clave ? candidato : null, ultimo, lado: porDonde };
}

/** Pone a `nuevo` donde colgaba `viejo`. */
function descolgar(g: Libreta, nodos: Nodos, viejo: number, padre: number, nuevo: number): void {
  if (padre === NADA) g.ponerCabecera({ raiz: nuevo });
  else {
    const lado: Lado = nodos.seguir(padre, 'izquierda') === viejo ? 'izquierda' : 'derecha';
    nodos.apuntar(padre, lado, nuevo);
  }
}

/** El hijo del lado contrario sube al sitio del nodo, y el nodo baja hacia `lado`. Devuelve el que sube. */
function girar(g: Libreta, nodos: Nodos, nodo: number, lado: Lado): number {
  const otro = otroLado(lado);
  const sube = nodos.seguir(nodo, otro);
  const nieto = nodos.seguir(sube, lado);
  nodos.apuntar(nodo, otro, nieto);
  if (nieto !== NADA) nodos.apuntar(nieto, 'padre', nodo);
  const padre = nodos.seguir(nodo, 'padre');
  nodos.apuntar(sube, 'padre', padre);
  descolgar(g, nodos, nodo, padre, sube);
  nodos.apuntar(sube, lado, nodo);
  nodos.apuntar(nodo, 'padre', sube);
  return sube;
}

interface Giro {
  readonly nodo: number;
  readonly lado: Lado;
  readonly para: Proposito;
  /** La que se acaba de pintar de negro sin estar en el giro, si hay alguna. */
  readonly sobrina?: number;
}

function contarGiro(
  g: GrabadoraDeArbol<Hecho>,
  nodos: Nodos,
  { nodo, lado, para, sobrina = NADA }: Giro,
): number {
  const sube = girar(g, nodos, nodo, lado);
  const siHay = (uno: number): Nombrado | null => (uno === NADA ? null : nombrar(g, uno));
  const color = (uno: number): Color => (g.mirar(uno + CAMPO.color) === ROJO ? ROJO : NEGRO);
  g.paso({
    tipo: 'gira',
    baja: nombrar(g, nodo),
    sube: nombrar(g, sube),
    lado,
    colorBaja: color(nodo),
    colorSube: color(sube),
    cambiaDeMadre: siHay(g.mirar(nodo + CAMPO[otroLado(lado)])),
    sobrina: siHay(sobrina),
    para,
  });
  return sube;
}

/** Después de colgar un nodo rojo: sube arreglando el sitio donde haya dos rojos seguidos. */
function reequilibrarAlPoner(g: GrabadoraDeArbol<Hecho>, nodos: Nodos, puesto: number): void {
  let nodo = puesto;
  while (nodo !== g.cabecera().raiz) {
    const padre = nodos.seguir(nodo, 'padre');
    if (nodos.color(padre) !== ROJO) {
      g.paso({ tipo: 'padre-negro', hijo: nombrar(g, nodo), padre: nombrar(g, padre) });
      return;
    }
    // Un padre rojo no es la raíz, así que hay abuelo.
    const abuelo = nodos.seguir(padre, 'padre');
    const lado: Lado = nodos.seguir(abuelo, 'izquierda') === padre ? 'izquierda' : 'derecha';
    const tio = nodos.seguir(abuelo, otroLado(lado));
    if (tio !== NADA && nodos.color(tio) === ROJO) {
      nodos.pintar(padre, NEGRO);
      nodos.pintar(tio, NEGRO);
      nodos.pintar(abuelo, ROJO);
      g.paso({
        tipo: 'repinta',
        hijo: nombrar(g, nodo),
        padre: nombrar(g, padre),
        tio: nombrar(g, tio),
        abuelo: nombrar(g, abuelo),
      });
      nodo = abuelo;
      continue;
    }
    let arriba = padre;
    // Si el nodo queda hacia dentro, un primer giro lo pone en fila con su padre y su abuelo.
    if (nodos.seguir(padre, otroLado(lado)) === nodo)
      arriba = contarGiro(g, nodos, { nodo: padre, lado, para: 'poner-en-fila' });
    nodos.pintar(arriba, NEGRO);
    nodos.pintar(abuelo, ROJO);
    contarGiro(g, nodos, { nodo: abuelo, lado: otroLado(lado), para: 'acaba' });
    return;
  }
  nodos.pintar(nodo, NEGRO);
  g.paso({ tipo: 'raiz-negra', raiz: nombrar(g, nodo), sola: nodo === puesto });
}

/**
 * Después de sacar un nodo negro, a los caminos que pasan por `nodo`, que puede no ser ninguno, les falta un
 * negro. Se arregla con el hermano, o la falta sube al padre.
 */
function reequilibrarAlQuitar(
  g: GrabadoraDeArbol<Hecho>,
  nodos: Nodos,
  desde: { readonly nodo: number; readonly padre: number },
): void {
  let { nodo, padre } = desde;
  while (padre !== NADA && (nodo === NADA || nodos.color(nodo) === NEGRO)) {
    const lado: Lado = nodos.seguir(padre, 'izquierda') === nodo ? 'izquierda' : 'derecha';
    const otro = otroLado(lado);
    let hermano = nodos.seguir(padre, otro);
    if (nodos.color(hermano) === ROJO) {
      nodos.pintar(hermano, NEGRO);
      nodos.pintar(padre, ROJO);
      contarGiro(g, nodos, { nodo: padre, lado, para: 'hermano-negro' });
      hermano = nodos.seguir(padre, otro);
    }
    const esRojo = (uno: number): boolean => uno !== NADA && nodos.color(uno) === ROJO;
    const cerca = nodos.seguir(hermano, lado);
    const lejos = nodos.seguir(hermano, otro);
    const lejosRojo = esRojo(lejos);
    if (!lejosRojo && !esRojo(cerca)) {
      nodos.pintar(hermano, ROJO);
      g.paso({ tipo: 'sube-la-falta', hermano: nombrar(g, hermano), padre: nombrar(g, padre) });
      nodo = padre;
      padre = nodos.seguir(nodo, 'padre');
      continue;
    }
    if (!lejosRojo) {
      nodos.pintar(cerca, NEGRO);
      nodos.pintar(hermano, ROJO);
      hermano = contarGiro(g, nodos, { nodo: hermano, lado: otro, para: 'sobrino-fuera' });
    }
    nodos.pintar(hermano, nodos.color(padre) === ROJO ? ROJO : NEGRO);
    nodos.pintar(padre, NEGRO);
    const sobrina = nodos.seguir(hermano, otro);
    nodos.pintar(sobrina, NEGRO);
    contarGiro(g, nodos, { nodo: padre, lado, para: 'acaba', sobrina });
    return;
  }
  if (nodo !== NADA) {
    // La raíz puede ser roja: si quien se ha ido era la de antes, la que ocupa su sitio era su hija.
    const porque = g.mirar(nodo + CAMPO.color) === ROJO ? 'era-rojo' : 'es-la-raiz';
    nodos.pintar(nodo, NEGRO);
    g.paso({ tipo: 'tapa-la-falta', en: nombrar(g, nodo), porque });
  }
}

/** Saca el nodo y pone a otro en su sitio. Ninguna clave cambia de nodo: quien tuviera uno apuntado, lo conserva. */
function sacar(g: GrabadoraDeArbol<Hecho>, forma: Forma, nodos: Nodos, nodo: number): void {
  const izquierda = nodos.seguir(nodo, 'izquierda');
  const derecha = nodos.seguir(nodo, 'derecha');
  const padre = nodos.seguir(nodo, 'padre');
  let sustituto = izquierda === NADA ? derecha : izquierda;
  let colorQueSeVa = nodos.color(nodo);
  let seQueda = NADA;
  // Por dónde empieza a faltar un negro.
  let falta = { nodo: sustituto, padre };
  const conSucesor = izquierda !== NADA && derecha !== NADA;
  if (conSucesor) {
    const sucesor = elMenor(nodos, derecha);
    g.paso({ tipo: 'busca-sucesor', sale: nombrar(g, nodo), sucesor: nombrar(g, sucesor) });
    const suHijo = nodos.seguir(sucesor, 'derecha');
    const colorDelSucesor = nodos.color(sucesor);
    if (sucesor === derecha) falta = { nodo: suHijo, padre: sucesor };
    else {
      const suPadre = nodos.seguir(sucesor, 'padre');
      falta = { nodo: suHijo, padre: suPadre };
      seQueda = suHijo;
      if (suHijo !== NADA) nodos.apuntar(suHijo, 'padre', suPadre);
      nodos.apuntar(suPadre, 'izquierda', suHijo);
      nodos.apuntar(sucesor, 'derecha', derecha);
      nodos.apuntar(derecha, 'padre', sucesor);
    }
    nodos.apuntar(sucesor, 'izquierda', izquierda);
    nodos.apuntar(izquierda, 'padre', sucesor);
    nodos.apuntar(sucesor, 'padre', padre);
    nodos.pintar(sucesor, colorQueSeVa === ROJO ? ROJO : NEGRO);
    colorQueSeVa = colorDelSucesor;
    sustituto = sucesor;
  } else if (sustituto !== NADA) nodos.apuntar(sustituto, 'padre', padre);
  descolgar(g, nodos, nodo, padre, sustituto);
  devolver(g, forma, nodo);
  g.ponerCabecera({ n: g.cabecera().n - 1 });
  const vacio = g.cabecera().n === 0;
  const faltaUno = colorQueSeVa === NEGRO && !vacio;
  g.paso({
    tipo: 'descuelga',
    sale: nombrar(g, nodo),
    sustituto: sustituto === NADA ? null : nombrar(g, sustituto),
    conSucesor,
    seQueda: seQueda === NADA ? null : nombrar(g, seQueda),
    faltaUno,
    vacio,
  });
  if (faltaUno) reequilibrarAlQuitar(g, nodos, falta);
}

export const rojinegro: Manera = {
  buscar: (g, _, clave) => bajar(g, abrir(g), clave).hallado,
  poner: (g, forma, clave) => {
    const nodos = abrir(g);
    const { hallado, ultimo, lado } = bajar(g, nodos, clave);
    if (hallado !== null) return false;
    const nodo = reservar(g, forma, NODO);
    nodos.estrenar(nodo, clave, ultimo);
    if (ultimo === NADA) g.ponerCabecera({ raiz: nodo });
    else nodos.apuntar(ultimo, lado, nodo);
    g.ponerCabecera({ n: g.cabecera().n + 1 });
    const padre = ultimo === NADA ? null : nombrar(g, ultimo);
    g.paso({ tipo: 'cuelga', nuevo: { nodo, clave }, padre, lado });
    reequilibrarAlPoner(g, nodos, nodo);
    return true;
  },
  quitar: (g, forma, clave) => {
    const nodos = abrir(g);
    const { hallado } = bajar(g, nodos, clave);
    if (hallado === null) return false;
    sacar(g, forma, nodos, hallado);
    return true;
  },
  recorrer: (g) => {
    const nodos = abrir(g, 'el-ultimo');
    const claves: number[] = [];
    let nodo = g.cabecera().raiz;
    if (nodo !== NADA) {
      nodo = elMenor(nodos, nodo);
      g.paso({ tipo: 'primer-nodo', en: nombrar(g, nodo) });
    }
    let viene: 'baja' | 'sube' = 'baja';
    while (nodo !== NADA) {
      const clave = nodos.clave(nodo);
      claves.push(clave);
      g.paso({ tipo: 'recorre', lugar: nodo, claves: [clave], viene });
      ({ nodo, viene } = siguiente(nodos, nodo));
    }
    g.paso({ tipo: 'fin-del-recorrido', cuantas: claves.length });
    return claves;
  },
};

/** El nodo de más a la izquierda de los que hay debajo de uno. */
function elMenor(nodos: Nodos, desde: number): number {
  let nodo = desde;
  let menor = nodos.seguir(nodo, 'izquierda');
  while (menor !== NADA) {
    nodo = menor;
    menor = nodos.seguir(nodo, 'izquierda');
  }
  return nodo;
}

/** El siguiente en orden: el menor de los de su derecha o, si no hay, el primer antepasado que quede a la derecha. */
function siguiente(nodos: Nodos, desde: number): { nodo: number; viene: 'baja' | 'sube' } {
  let nodo = nodos.seguir(desde, 'derecha');
  if (nodo !== NADA) return { nodo: elMenor(nodos, nodo), viene: 'baja' };
  let hijo = desde;
  nodo = nodos.seguir(desde, 'padre');
  while (nodo !== NADA && nodos.seguir(nodo, 'derecha') === hijo) {
    hijo = nodo;
    nodo = nodos.seguir(nodo, 'padre');
  }
  return { nodo, viene: 'sube' };
}
