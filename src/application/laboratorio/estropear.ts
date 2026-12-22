/**
 * Estropear a propósito para saber si alguien mira: copias de un estado con una sola cosa cambiada, que
 * algún invariante tiene que notar, y datos que apuntan si alguien los ha leído.
 */
import { esDatoPlano } from './datos.ts';

/** Envuelve un objeto o una lista para saber si una función llega a leer algo de él. */
export function vigilarLectura<Objetivo extends object>(
  objetivo: Objetivo,
): { readonly valor: Objetivo; readonly leido: () => boolean } {
  let vio = false;
  const valor = new Proxy(objetivo, {
    get(blanco, propiedad, receptor): unknown {
      vio = true;
      return Reflect.get(blanco, propiedad, receptor);
    },
    has(blanco, propiedad): boolean {
      vio = true;
      return Reflect.has(blanco, propiedad);
    },
    ownKeys(blanco): (string | symbol)[] {
      vio = true;
      return Reflect.ownKeys(blanco);
    },
  });
  return { valor, leido: () => vio };
}

/** Sitios de un estado que se estropean, repartidos por todo él. */
const SITIOS_POR_ESTADO = 40;
/** Textos del propio estado que se prueban en lugar de otro: «compartida» donde ponía «exclusiva». */
const TEXTOS = 6;

type Ruta = readonly (string | number)[];

interface Sitio {
  readonly ruta: Ruta;
  readonly valor: unknown;
}

/** Todo lo que hay dentro de un dato plano y se puede cambiar por otra cosa: hojas y listas con algo. */
function sitiosDe(dato: unknown): readonly Sitio[] {
  const sitios: Sitio[] = [];
  const visitar = (valor: unknown, ruta: Ruta): void => {
    if (typeof valor !== 'object' || valor === null) {
      sitios.push({ ruta, valor });
      return;
    }
    if (Array.isArray(valor) && valor.length > 0) sitios.push({ ruta, valor });
    for (const [clave, hijo] of Object.entries(valor)) {
      visitar(hijo, [...ruta, Array.isArray(valor) ? Number(clave) : clave]);
    }
  };
  visitar(dato, []);
  return sitios;
}

function reemplazosDe(valor: unknown, textos: readonly string[]): readonly unknown[] {
  if (typeof valor === 'number') return [valor + 1, valor - 1, -valor - 1];
  if (typeof valor === 'bigint') return [valor + 1n, -valor - 1n];
  if (typeof valor === 'boolean') return [!valor];
  if (typeof valor === 'string') return [...textos.filter((otro) => otro !== valor), ''];
  if (Array.isArray(valor)) {
    const lista: readonly unknown[] = valor;
    return [[...lista, lista[0]], lista.slice(1)];
  }
  return [0, 1, ...textos];
}

/** El mismo dato con otra cosa en una ruta. Comparte con él todo lo demás. */
function cambiarEn<Dato>(dato: Dato, ruta: Ruta, nuevo: unknown): Dato;
function cambiarEn(dato: unknown, [paso, ...resto]: Ruta, nuevo: unknown): unknown {
  if (paso === undefined || typeof dato !== 'object' || dato === null) return nuevo;
  if (Array.isArray(dato)) {
    return dato.map((hijo: unknown, posicion) => (posicion === paso ? cambiarEn(hijo, resto, nuevo) : hijo));
  }
  const hijo: unknown = Reflect.get(dato, paso);
  return { ...dato, [paso]: cambiarEn(hijo, resto, nuevo) };
}

/**
 * Copias de un estado con una sola cosa cambiada: un número por el de al lado, un sí por un no, un texto
 * por otro del mismo estado, una lista con un elemento de más o de menos.
 *
 * Un estado grande tiene miles de sitios: se elige uno de cada tantos, empezando por `turno`, para que
 * estados distintos se estropeen por sitios distintos.
 */
export function* estropearEstado<Estado>(estado: Estado, turno = 0): Generator<Estado> {
  if (!esDatoPlano(estado)) return;
  const sitios = sitiosDe(estado);
  const textos = [...new Set(sitios.map(({ valor }) => valor).filter((valor) => typeof valor === 'string'))];
  const cada = Math.ceil(sitios.length / SITIOS_POR_ESTADO);
  for (let lugar = turno % Math.max(cada, 1); lugar < sitios.length; lugar += cada) {
    const sitio = sitios[lugar];
    if (sitio === undefined) return;
    for (const nuevo of reemplazosDe(sitio.valor, textos.slice(0, TEXTOS))) {
      yield cambiarEn(estado, sitio.ruta, nuevo);
    }
  }
}
