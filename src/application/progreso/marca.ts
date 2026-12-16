/**
 * Lo que vuelve del almacén del navegador puede venir de otra versión del libro o estar roto: antes de
 * usarlo se comprueba que es una marca. Se ignora lo que sobra, para que una versión futura pueda añadir
 * campos sin que las anteriores pierdan el progreso.
 */
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import { esNombreDeApartado } from '#aplicacion/direcciones.ts';
import type { Marca } from './progreso.ts';

const esObjeto = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const ID_DE_SECCION = /^[^#]+#.+$/u;
const CLASES: ReadonlySet<string> = new Set(CLASES_DE_ELEMENTO);

const esSeccion = (texto: unknown): boolean => typeof texto === 'string' && ID_DE_SECCION.test(texto);
const esApartado = (texto: unknown): boolean =>
  typeof texto === 'string' && /^[^#]+$/u.test(texto) && esNombreDeApartado(texto);
const esCapitulo = (texto: string | null): boolean => texto !== null && !texto.includes('#');

/** «clase:resto», con el resto no vacío. */
function partes(elemento: string): readonly [clase: string, resto: string] | null {
  const dos = elemento.indexOf(':');
  if (dos <= 0 || dos === elemento.length - 1) return null;
  return [elemento.slice(0, dos), elemento.slice(dos + 1)];
}

function esElemento(elemento: string): boolean {
  const separado = partes(elemento);
  return separado !== null && CLASES.has(separado[0]);
}

const deClase = (elemento: string, clase: string): string | null => {
  const separado = partes(elemento);
  return separado?.[0] === clase ? separado[1] : null;
};

export function esMarca(valor: unknown): valor is Marca {
  if (!esObjeto(valor)) return false;
  const { clase, elemento, cuando } = valor;
  if (typeof elemento !== 'string' || typeof cuando !== 'number' || !Number.isFinite(cuando)) return false;
  switch (clase) {
    case 'leido':
      return esSeccion(deClase(elemento, 'seccion'));
    case 'posicion':
      return esCapitulo(deClase(elemento, 'capitulo')) && esApartado(valor['apartado']);
    case 'apuesta': {
      const opcion = valor['opcion'];
      const apuesta = deClase(elemento, 'prediccion') !== null || /^mito:\d+$/u.test(elemento);
      return apuesta && typeof opcion === 'string' && opcion !== '' && typeof valor['acierto'] === 'boolean';
    }
    case 'ejercicio':
      return deClase(elemento, 'ejercicio') !== null && typeof valor['resuelto'] === 'boolean';
    case 'nota':
      return esElemento(elemento) && typeof valor['texto'] === 'string';
    case 'marcador':
      return esElemento(elemento);
    default:
      return false;
  }
}
