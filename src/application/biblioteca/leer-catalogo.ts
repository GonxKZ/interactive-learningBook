/**
 * El catálogo compacto llega por la red como JSON. Antes de indexarlo se comprueba que tiene la forma
 * que sale de `compactar`: si algo no encaja, el explorador sigue con lo que trae el HTML y no rompe.
 */
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import type { CatalogoCompacto, Opcion } from './catalogo.ts';
import { FACETAS } from './filtro.ts';
import type { Faceta } from './filtro.ts';
import { esEntero, esLugarEntre, esObjeto, esTexto, listaDe } from './leer-json.ts';

const esOpcion = (valor: unknown): valor is Opcion =>
  esObjeto(valor) && esTexto(valor['clave']) && esTexto(valor['etiqueta']);

function intervalo(valor: unknown): Intervalo | null {
  if (!esObjeto(valor)) return null;
  const { desde, hasta } = valor;
  return esEntero(desde) && esEntero(hasta) ? { desde, hasta } : null;
}

/** Lo de cada faceta, si están todas y cada una pasa `leer`. */
function porCadaFaceta<T>(
  valor: unknown,
  leer: (uno: unknown) => T | null,
): Readonly<Record<Faceta, T>> | null {
  if (!esObjeto(valor)) return null;
  const carpeta = leer(valor['carpeta']);
  const tipo = leer(valor['tipo']);
  const nivel = leer(valor['nivel']);
  const acceso = leer(valor['acceso']);
  const licencia = leer(valor['licencia']);
  const tema = leer(valor['tema']);
  const ruta = leer(valor['ruta']);
  const capitulo = leer(valor['capitulo']);
  if (
    carpeta === null ||
    tipo === null ||
    nivel === null ||
    acceso === null ||
    licencia === null ||
    tema === null ||
    ruta === null ||
    capitulo === null
  ) {
    return null;
  }
  return { carpeta, tipo, nivel, acceso, licencia, tema, ruta, capitulo };
}

export function leerCatalogo(valor: unknown): CatalogoCompacto | null {
  if (!esObjeto(valor)) return null;
  const anios = intervalo(valor['anios']);
  const opciones = porCadaFaceta(valor['opciones'], (uno) => listaDe(uno, esOpcion));
  const obras = valor['obras'];
  if (anios === null || opciones === null || !esObjeto(obras)) return null;

  const ids = listaDe(obras['ids'], esTexto);
  const carpetas = listaDe(obras['carpetas'], esEntero);
  const titulos = listaDe(obras['titulos'], esTexto);
  const autores = listaDe(
    obras['autores'],
    (uno): uno is readonly string[] => listaDe(uno, esTexto) !== null,
  );
  const aniosDeEdicion = listaDe(obras['anios'], esEntero);
  const aniosOriginales = listaDe(obras['aniosOriginales'], esEntero);
  if (
    ids === null ||
    carpetas === null ||
    titulos === null ||
    autores === null ||
    aniosDeEdicion === null ||
    aniosOriginales === null
  ) {
    return null;
  }
  const cuantas = ids.length;
  const iguales = [carpetas, titulos, autores, aniosDeEdicion, aniosOriginales].every(
    (lista) => lista.length === cuantas,
  );
  const esPosicion = esLugarEntre(cuantas);
  const miembros = porCadaFaceta(valor['miembros'], (uno) =>
    listaDe(uno, (grupo): grupo is readonly number[] => listaDe(grupo, esPosicion) !== null),
  );
  if (!iguales || miembros === null) return null;
  const encajan = FACETAS.every((faceta) => miembros[faceta].length === opciones[faceta].length);
  const carpetasValidas = carpetas.every(esLugarEntre(opciones.carpeta.length));
  if (!encajan || !carpetasValidas) return null;

  return {
    anios,
    opciones,
    miembros,
    obras: { ids, carpetas, titulos, autores, anios: aniosDeEdicion, aniosOriginales },
  };
}
