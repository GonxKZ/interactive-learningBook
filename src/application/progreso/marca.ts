/**
 * Lo que vuelve del almacén del navegador puede venir de otra versión del libro o estar roto: antes de
 * usarlo se comprueba que es una marca. Se ignora lo que sobra, para que una versión futura pueda añadir
 * campos sin que las anteriores pierdan el progreso.
 */
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import { esNombreDeApartado } from '#aplicacion/direcciones.ts';
import type { Quitada } from './diario.ts';
import type { ClaseDeMarca, Marca } from './progreso.ts';

const esObjeto = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const CLASES: ReadonlySet<string> = new Set(CLASES_DE_ELEMENTO);
const SECCION: ReadonlySet<string> = new Set(['seccion']);
const CAPITULO: ReadonlySet<string> = new Set(['capitulo']);
const EJERCICIO: ReadonlySet<string> = new Set(['ejercicio']);
/** Sobre qué se puede apostar antes de ver la respuesta. */
const APOSTABLE: ReadonlySet<string> = new Set(['prediccion', 'mito']);

const esApartado = (texto: unknown): boolean =>
  typeof texto === 'string' && /^[^#]+$/u.test(texto) && esNombreDeApartado(texto);
const esCapitulo = (texto: string): boolean => !texto.includes('#');
const esMito = (texto: string): boolean => /^\d+$/u.test(texto);
/** «capítulo#apartado». */
const esSeccion = (texto: string): boolean => {
  const corte = texto.indexOf('#');
  return corte > 0 && esApartado(texto.slice(corte + 1));
};

/** «clase:resto», con el resto no vacío. */
function partes(elemento: string): readonly [clase: string, resto: string] | null {
  const dos = elemento.indexOf(':');
  if (dos === -1 || dos === elemento.length - 1) return null;
  return [elemento.slice(0, dos), elemento.slice(dos + 1)];
}

/** Las clases cuyo identificador tiene una forma fija. Las demás aceptan cualquiera. */
const FORMA: ReadonlyMap<string, (resto: string) => boolean> = new Map([
  ['seccion', esSeccion],
  ['capitulo', esCapitulo],
  ['mito', esMito],
]);

/** Si es un elemento bien escrito, de cualquier clase o de una de las que se piden. */
function esElemento(elemento: string, clases: ReadonlySet<string> = CLASES): boolean {
  const separado = partes(elemento);
  if (separado === null) return false;
  const [clase, resto] = separado;
  return clases.has(clase) && (FORMA.get(clase)?.(resto) ?? true);
}

const DE_MARCA = {
  leido: true,
  posicion: true,
  apuesta: true,
  ejercicio: true,
  nota: true,
  marcador: true,
} as const satisfies Readonly<Record<ClaseDeMarca, true>>;
const esClaseDeMarca = (clase: unknown): clase is ClaseDeMarca =>
  typeof clase === 'string' && Object.hasOwn(DE_MARCA, clase);

/** El apunte de que se borró una marca. */
export function esQuitada(valor: unknown): valor is Quitada {
  if (!esObjeto(valor)) return false;
  const { clase, elemento, quitada } = valor;
  return quitada === true && esClaseDeMarca(clase) && typeof elemento === 'string' && esElemento(elemento);
}

export function esMarca(valor: unknown): valor is Marca {
  if (!esObjeto(valor)) return false;
  const { clase, elemento, cuando } = valor;
  if (typeof elemento !== 'string' || typeof cuando !== 'number' || !Number.isFinite(cuando)) return false;
  switch (clase) {
    case 'leido':
      return esElemento(elemento, SECCION);
    case 'posicion':
      return (
        esElemento(elemento, CAPITULO) &&
        esApartado(valor['apartado']) &&
        (valor['titulo'] === undefined || esApartado(valor['titulo'])) &&
        (valor['tras'] === undefined || Number.isSafeInteger(valor['tras']))
      );
    case 'apuesta': {
      const opcion = valor['opcion'];
      return (
        esElemento(elemento, APOSTABLE) &&
        typeof opcion === 'string' &&
        opcion !== '' &&
        typeof valor['acierto'] === 'boolean'
      );
    }
    case 'ejercicio':
      return esElemento(elemento, EJERCICIO) && typeof valor['resuelto'] === 'boolean';
    case 'nota':
      return esElemento(elemento) && typeof valor['texto'] === 'string';
    case 'marcador':
      return esElemento(elemento);
    default:
      return false;
  }
}
