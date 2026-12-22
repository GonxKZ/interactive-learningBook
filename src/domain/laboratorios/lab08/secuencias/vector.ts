/**
 * El vector, con los mismos accesos que `std::vector` de libstdc++ 15 y en el mismo orden. Las copias las hace
 * `memmove`, que no promete ningún orden: aquí van de línea en línea.
 */
import { rango } from '../comun/numeros.ts';
import type { CambioDelPuntero, Casillas, Hecho } from './hechos.ts';
import {
  DATO,
  DEL_VECTOR,
  LINEA,
  NADA,
  POR_LINEA,
  capacidadSiguiente,
  devolver,
  reservar,
  tandaDe,
} from './modelo.ts';
import type { Bloque, Forma, GrabadoraDeSecuencia, SuerteDelPuntero, VectorPorDentro } from './modelo.ts';

type G = GrabadoraDeSecuencia<Hecho>;

/** Lo que el programa lee del vector al empezar una operación. */
interface Leido extends VectorPorDentro {
  readonly fin: number;
}

const leido = (inicio: number, fin: number, tope: number): Leido => ({
  inicio,
  fin,
  n: (fin - inicio) / DATO,
  capacidad: (tope - inicio) / DATO,
});

const leerInicio = (g: G): number => g.leer(DEL_VECTOR.inicio, DATO);
const leerFin = (g: G): number => g.leer(DEL_VECTOR.fin, DATO);
const leerTope = (g: G): number => g.leer(DEL_VECTOR.tope, DATO);

export function vectorVacio(g: G): void {
  for (const direccion of Object.values(DEL_VECTOR)) g.escribir(direccion, DATO, NADA);
}

/** Unas casillas seguidas, partidas por donde empieza cada línea de caché. */
function porLineas({ bloque, desde, hasta }: Casillas): readonly Casillas[] {
  const trozos: Casillas[] = [];
  for (let primera = desde; primera <= hasta;) {
    const direccion = bloque + primera * DATO;
    const enLaLinea = (LINEA - (direccion % LINEA)) / DATO;
    const ultima = Math.min(hasta, primera + enLaLinea - 1);
    trozos.push({ bloque, desde: primera, hasta: ultima });
    primera = ultima + 1;
  }
  return trozos;
}

/** Lo mismo en trozos de una o de varias líneas: lo que avanza cada paso, con `n` números en el vector. */
function porPasos(casillas: Casillas, n: number): readonly Casillas[] {
  const lineas = porLineas(casillas);
  const porPaso = Math.max(1, tandaDe(n) / POR_LINEA);
  return rango(0, Math.ceil(lineas.length / porPaso)).map((paso) => {
    const estas = lineas.slice(paso * porPaso, (paso + 1) * porPaso);
    return {
      bloque: casillas.bloque,
      desde: estas[0]?.desde ?? casillas.desde,
      hasta: estas.at(-1)?.hasta ?? casillas.hasta,
    };
  });
}

/** Copia unas casillas en otro sitio, línea a línea y empezando por donde no se pise nada sin copiar. */
function copiar(g: G, de: Casillas, bloque: number, desde: number): Casillas {
  const distancia = desde - de.desde;
  const lineas = porLineas(de);
  const haciaAtras = bloque === de.bloque && distancia > 0;
  for (const linea of haciaAtras ? lineas.toReversed() : lineas) {
    const numeros = g.leerJuntos(linea.bloque + linea.desde * DATO, DATO, linea.hasta - linea.desde + 1);
    g.escribirJuntos(bloque + (linea.desde + distancia) * DATO, DATO, numeros);
  }
  return { bloque, desde, hasta: de.hasta + distancia };
}

/** Le pasa algo al puntero guardado, si lo hay y no le había pasado ya algo igual o peor. */
function cambiarPuntero(g: G, ahora: SuerteDelPuntero): CambioDelPuntero | null {
  const { puntero: antes } = g.cabecera();
  if (antes === null || antes.suerte === ahora || antes.suerte === 'perdido') return null;
  g.ponerCabecera({ puntero: { ...antes, suerte: ahora } });
  return { antes, ahora };
}

/** El puntero deja de valer si señala a una de las casillas que acaban de cambiar. */
function correrPuntero(g: G, { bloque, desde, hasta }: Casillas): CambioDelPuntero | null {
  const direccion = g.cabecera().puntero?.direccion ?? NADA;
  const casilla = (direccion - bloque) / DATO;
  return casilla >= desde && casilla <= hasta ? cambiarPuntero(g, 'corrido') : null;
}

interface BloquePedido {
  readonly bloque: number;
  readonly reutiliza: boolean;
}

/** Pide un bloque y lo apunta con los demás. Los devueltos que quedan debajo dejan de existir. */
function pedirBloque(g: G, forma: Forma, capacidad: number): BloquePedido {
  const bloque = reservar(g, forma, capacidad * DATO);
  const final = bloque + capacidad * DATO;
  const { bloques, techo } = g.cabecera();
  const sinPisar = bloques.filter(
    ({ direccion, capacidad: suya }) => direccion >= final || direccion + suya * DATO <= bloque,
  );
  g.ponerCabecera({
    bloques: [...sinPisar, { direccion: bloque, capacidad, suerte: 'recien-pedido' }],
    techo: Math.max(techo, final),
  });
  return { bloque, reutiliza: bloque < techo };
}

/** Devuelve el bloque viejo, apunta el nuevo y da por perdido el puntero que señalaba al viejo. */
function cambiarDeBloque(
  g: G,
  forma: Forma,
  viejo: number,
  { inicio, n, capacidad }: VectorPorDentro,
): CambioDelPuntero | null {
  if (viejo !== NADA) devolver(g, forma, viejo);
  g.ponerCabecera({
    bloques: g.cabecera().bloques.map((uno): Bloque => {
      if (uno.direccion === viejo) return { ...uno, suerte: 'devuelto' };
      return uno.direccion === inicio ? { ...uno, suerte: 'en-uso' } : uno;
    }),
  });
  g.escribir(DEL_VECTOR.inicio, DATO, inicio);
  g.escribir(DEL_VECTOR.fin, DATO, inicio + n * DATO);
  g.escribir(DEL_VECTOR.tope, DATO, inicio + capacidad * DATO);
  return cambiarPuntero(g, 'perdido');
}

/** Se muda a un bloque mayor y deja sitio en `posicion` para un número nuevo. */
function mudarse(g: G, forma: Forma, { inicio, n, capacidad }: Leido, posicion: number, valor: number): void {
  const mayor = capacidadSiguiente(forma.crecimiento, capacidad);
  const { bloque, reutiliza } = pedirBloque(g, forma, mayor);
  g.paso({ tipo: 'pide-bloque', n, bloque, capacidad: mayor, reutiliza });
  g.escribir(bloque + posicion * DATO, DATO, valor);
  g.paso({ tipo: 'estrena', bloque, casilla: posicion, valor });
  const deDelante = porPasos({ bloque: inicio, desde: 0, hasta: posicion - 1 }, n);
  const deDetras = porPasos({ bloque: inicio, desde: posicion, hasta: n - 1 }, n);
  for (const de of deDelante) g.paso({ tipo: 'muda', de, a: copiar(g, de, bloque, de.desde) });
  for (const de of deDetras) g.paso({ tipo: 'muda', de, a: copiar(g, de, bloque, de.desde + 1) });
  const puntero = cambiarDeBloque(g, forma, inicio, { inicio: bloque, n: n + 1, capacidad: mayor });
  g.paso({ tipo: 'cambia-de-bloque', viejo: inicio, nuevo: bloque, puntero });
}

/** Lo que hace `push_back` antes de saber si cabe. */
function leerFinal(g: G): { readonly fin: number; readonly tope: number } {
  const fin = leerFin(g);
  return { fin, tope: leerTope(g) };
}

export function anadir(g: G, forma: Forma, valor: number): number {
  const { fin, tope } = leerFinal(g);
  if (fin === tope) {
    const dentro = leido(leerInicio(g), fin, tope);
    mudarse(g, forma, dentro, dentro.n, valor);
    return dentro.n;
  }
  g.escribir(fin, DATO, valor);
  g.escribir(DEL_VECTOR.fin, DATO, fin + DATO);
  const bloque = g.mirar(DEL_VECTOR.inicio);
  const casilla = (fin - bloque) / DATO;
  g.paso({ tipo: 'pone', bloque, casilla, valor, quedan: (tope - fin) / DATO - 1 });
  return 0;
}

export interface Mudanzas {
  readonly copias: number;
  readonly mudanzas: number;
}

/** Añade muchos. Un paso por cada tanda que cabe y otro por cada mudanza. */
export function anadirSeguidos(g: G, forma: Forma, valor: number, cuantos: number): Mudanzas {
  let copias = 0;
  let mudanzas = 0;
  for (let puestos = 0; puestos < cuantos;) {
    const { fin, tope } = leerFinal(g);
    if (fin === tope) {
      const { inicio, n, capacidad } = leido(leerInicio(g), fin, tope);
      const mayor = capacidadSiguiente(forma.crecimiento, capacidad);
      const { bloque, reutiliza } = pedirBloque(g, forma, mayor);
      g.escribir(bloque + n * DATO, DATO, valor + puestos);
      if (n > 0) copiar(g, { bloque: inicio, desde: 0, hasta: n - 1 }, bloque, 0);
      const puntero = cambiarDeBloque(g, forma, inicio, { inicio: bloque, n: n + 1, capacidad: mayor });
      g.paso({
        tipo: 'se-muda',
        copias: n,
        viejo: inicio,
        nuevo: bloque,
        capacidad: mayor,
        valor: valor + puestos,
        reutiliza,
        puntero,
      });
      copias += n;
      mudanzas += n === 0 ? 0 : 1;
      puestos += 1;
      continue;
    }
    const caben = Math.min(cuantos - puestos, (tope - fin) / DATO);
    for (const orden of rango(0, caben)) {
      if (orden > 0) leerFinal(g);
      g.escribir(fin + orden * DATO, DATO, valor + puestos + orden);
      g.escribir(DEL_VECTOR.fin, DATO, fin + (orden + 1) * DATO);
    }
    const bloque = g.mirar(DEL_VECTOR.inicio);
    const desde = (fin - bloque) / DATO;
    g.paso({
      tipo: 'pone-seguidos',
      casillas: { bloque, desde, hasta: desde + caben - 1 },
      quedan: (tope - fin) / DATO - caben,
    });
    puestos += caben;
  }
  return { copias, mudanzas };
}

/** `reserve` sobre un vector vacío: pide el bloque y no hay nada que mudar. */
export function reservarCasillas(g: G, forma: Forma, capacidad: number): void {
  const { bloque } = pedirBloque(g, forma, capacidad);
  cambiarDeBloque(g, forma, NADA, { inicio: bloque, n: 0, capacidad });
}

/**
 * Uno solo se copia con dos instrucciones. Para más se llama a `memmove`, que podría haber escrito en cualquier
 * parte: el compilador no se fía de lo que había leído del vector y lo vuelve a leer.
 */
const llamaAMemmove = (cuantos: number): boolean => cuantos > 1;

/** Lo que hacen `insert` y `erase` antes de nada. */
function leerTodo(g: G): Leido {
  const inicio = leerInicio(g);
  const fin = leerFin(g);
  return leido(inicio, fin, leerTope(g));
}

/**
 * Mete un número en una posición y dice cuántos han cambiado de casilla. `diDonde` es para quien va a usar lo que
 * devuelve `insert`, que sale de dónde empieza el bloque.
 */
export function meter(g: G, forma: Forma, posicion: number, valor: number, diDonde = false): number {
  const dentro = leerTodo(g);
  const { inicio, fin, n, capacidad } = dentro;
  if (n === capacidad) {
    mudarse(g, forma, dentro, posicion, valor);
    return n;
  }
  if (posicion === n) {
    g.escribir(fin, DATO, valor);
    g.escribir(DEL_VECTOR.fin, DATO, fin + DATO);
    g.paso({ tipo: 'pone', bloque: inicio, casilla: n, valor, quedan: capacidad - n - 1 });
    return 0;
  }
  const ultimo = g.leer(fin - DATO, DATO, true);
  g.escribir(fin, DATO, ultimo);
  g.escribir(DEL_VECTOR.fin, DATO, fin + DATO);
  g.paso({ tipo: 'alarga', bloque: inicio, casilla: n, valor: ultimo });
  // De atrás adelante: al revés, cada número pisaría al siguiente antes de que nadie lo hubiera copiado.
  for (const casillas of porPasos({ bloque: inicio, desde: posicion, hasta: n - 2 }, n).toReversed()) {
    const a = copiar(g, casillas, inicio, casillas.desde + 1);
    g.paso({ tipo: 'corre', casillas, hacia: 'atras', puntero: correrPuntero(g, a) });
  }
  if (diDonde && llamaAMemmove(n - 1 - posicion)) leerInicio(g);
  g.escribir(inicio + posicion * DATO, DATO, valor);
  const puntero = correrPuntero(g, { bloque: inicio, desde: posicion, hasta: posicion });
  g.paso({ tipo: 'mete', bloque: inicio, casilla: posicion, valor, puntero });
  return n - posicion;
}

/** Quita el de una posición y dice cuántos han cambiado de casilla. */
export function quitar(g: G, posicion: number): number {
  const inicio = leerInicio(g);
  const fin = leerFin(g);
  const n = (fin - inicio) / DATO;
  for (const casillas of porPasos({ bloque: inicio, desde: posicion + 1, hasta: n - 1 }, n)) {
    const a = copiar(g, casillas, inicio, casillas.desde - 1);
    g.paso({ tipo: 'corre', casillas, hacia: 'delante', puntero: correrPuntero(g, a) });
  }
  if (llamaAMemmove(n - 1 - posicion)) leerFin(g);
  g.escribir(DEL_VECTOR.fin, DATO, fin - DATO);
  const puntero = correrPuntero(g, { bloque: inicio, desde: n - 1, hasta: n - 1 });
  const capacidad = (g.mirar(DEL_VECTOR.tope) - inicio) / DATO;
  g.paso({ tipo: 'acorta', bloque: inicio, n: n - 1, capacidad, puntero });
  return n - 1 - posicion;
}

export function recorrer(g: G): number {
  const inicio = leerInicio(g);
  const fin = leerFin(g);
  let lleva = 0;
  if (inicio === fin) {
    const cambiaLaSuma = g.cabecera().lleva !== lleva;
    g.ponerCabecera({ lleva });
    g.paso({ tipo: 'suma-nada', cambiaLaSuma });
  }
  const n = (fin - inicio) / DATO;
  for (const casillas of porPasos({ bloque: inicio, desde: 0, hasta: n - 1 }, n)) {
    let suman = 0;
    for (const casilla of rango(casillas.desde, casillas.hasta + 1))
      suman += g.leer(inicio + casilla * DATO, DATO, casilla === 0);
    const cambiaLaSuma = g.cabecera().lleva !== lleva + suman;
    lleva += suman;
    g.ponerCabecera({ lleva });
    g.paso({ tipo: 'suma-casillas', casillas, suman, lleva, cambiaLaSuma });
  }
  return lleva;
}

/** La dirección de una casilla, que sale de leer dónde empieza el bloque. */
export const direccionDeCasilla = (g: G, posicion: number): number => leerInicio(g) + posicion * DATO;
