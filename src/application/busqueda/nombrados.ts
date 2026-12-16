/**
 * Las cosas con nombre del libro, tal como las conoce el buscador.
 *
 * Es poco y cabe entero en la memoria del navegador: capítulos, apartados, términos, láminas y sus
 * piezas, laboratorios, fórmulas, mitos, hitos y obras. Con esto se contesta mientras el lector escribe;
 * el texto completo de las páginas llega después, por otro camino.
 */
import { esIdInstrumento } from '#dominio/compartido/identificadores.ts';
import type { IdTermino } from '#dominio/compartido/identificadores.ts';
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { capitulosDe, numerar } from '#dominio/curriculo/capitulo.ts';
import type { Libro } from '../libro/libro.ts';
import { crearRotulador } from '../libro/rotulos.ts';
import { palabrasDe } from './texto.ts';

export interface Nombrado {
  readonly elemento: Elemento;
  readonly titulo: string;
  /** Qué es y dónde está, tal como lo da el rotulador del libro. */
  readonly contexto: string;
  /** Otros nombres con los que se conoce: en inglés, abreviado, por su número. */
  readonly alias: readonly string[];
  /** Lo que lo describe sin ser su nombre: autores, año. */
  readonly datos: readonly string[];
  /** Términos que explica. Quien busca uno de ellos encuentra también dónde se explica. */
  readonly explica: readonly Elemento[];
}

/** Quita los nombres repetidos, aunque cambien las mayúsculas, las tildes o los signos. */
function distintos(nombres: readonly string[], salvo: string): readonly string[] {
  const clave = (nombre: string): string =>
    palabrasDe(nombre)
      .map(({ forma }) => forma)
      .join(' ');
  const vistos = new Set([clave(salvo)]);
  return nombres.filter((nombre) => {
    const suya = clave(nombre);
    if (suya === '' || vistos.has(suya)) return false;
    vistos.add(suya);
    return true;
  });
}

const porId = <Cosa extends { readonly id: string }>(una: Cosa, otra: Cosa): number =>
  una.id < otra.id ? -1 : una.id > otra.id ? 1 : 0;

/**
 * Todo lo que tiene nombre y página propia, en el orden del libro: términos, capítulos y apartados,
 * láminas y sus piezas, disecciones, laboratorios, fórmulas, secuencias, rayos X, mitos, historia y
 * biblioteca.
 *
 * Se queda fuera lo que no tiene página que abrir: los capítulos sin escribir, las copias de una obra y
 * los documentos de origen. Tampoco van los programas, mediciones, predicciones y ejercicios de dentro
 * de un capítulo: son muchos, sus títulos solo se entienden en su sitio y los encuentra el texto completo.
 */
export function nombrarLibro(libro: Libro): readonly Nombrado[] {
  const { biblioteca, contenido } = libro;
  const rotular = crearRotulador(libro);
  const nombrados: Nombrado[] = [];
  const anotar = (
    elemento: Elemento,
    resto: Partial<Omit<Nombrado, 'elemento' | 'titulo' | 'contexto'>>,
  ): void => {
    const rotulo = rotular(elemento);
    if (rotulo === null) return;
    nombrados.push({ elemento, ...rotulo, alias: [], datos: [], explica: [], ...resto });
  };
  const terminosQueExplica = (desde: Elemento, delPlan: readonly IdTermino[] = []): readonly Elemento[] => [
    ...new Set(
      [
        ...delPlan.map((id): Elemento => `termino:${id}`),
        ...contenido.conexiones
          .salen(desde)
          .filter(({ motivo, hacia }) => motivo === 'explica' && claseDe(hacia) === 'termino')
          .map(({ hacia }) => hacia),
      ].filter((termino) => contenido.terminos.has(termino.slice('termino:'.length))),
    ),
  ];

  for (const termino of [...contenido.terminos.values()].sort(porId)) {
    anotar(`termino:${termino.id}`, {
      alias: distintos([termino.ingles, ...termino.variantes], termino.nombre),
    });
  }

  const numeracion = numerar(contenido.plan);
  for (const capitulo of capitulosDe(contenido.plan)) {
    const secciones = contenido.secciones.get(capitulo.id);
    if (secciones === undefined) continue;
    const etiqueta = numeracion.get(capitulo.id)?.etiqueta;
    anotar(`capitulo:${capitulo.id}`, {
      alias: etiqueta === undefined ? [] : [etiqueta],
      explica: terminosQueExplica(`capitulo:${capitulo.id}`, capitulo.terminos),
    });
    for (const { id } of secciones) anotar(`seccion:${id}`, { explica: terminosQueExplica(`seccion:${id}`) });
  }

  for (const { id } of contenido.laminas.values()) anotar(`lamina:${id}`, {});
  for (const { id } of contenido.disecciones.values()) anotar(`diseccion:${id}`, {});
  for (const anatomia of [...contenido.laminas.values(), ...contenido.disecciones.values()]) {
    for (const { id, nombre, ingles } of anatomia.piezas) {
      anotar(`pieza:${anatomia.id}#${id}`, {
        alias: distintos(ingles === undefined ? [] : [ingles], nombre),
      });
    }
  }

  for (const { id } of [...contenido.laboratorios.values()].sort(porId)) {
    anotar(`laboratorio:${id}`, {
      alias: [id, `Laboratorio ${Number.parseInt(id.slice('lab'.length), 10)}`],
    });
  }
  const instrumentos = [...contenido.mesas.values()].filter(({ id }) => esIdInstrumento(id));
  for (const { id } of instrumentos.sort(porId)) anotar(`instrumento:${id}`, {});
  for (const { id } of contenido.ecuaciones.values()) anotar(`ecuacion:${id}`, {});
  for (const { id } of contenido.secuencias.values()) anotar(`secuencia:${id}`, {});
  for (const elemento of contenido.incrustados.keys())
    if (claseDe(elemento) === 'rayosx') anotar(elemento, {});
  for (const { id } of [...contenido.mitos.values()].sort((uno, otro) => uno.id - otro.id)) {
    anotar(`mito:${id}`, { alias: [`Mito ${id}`] });
  }

  const { hipergrafo, recursos } = biblioteca;
  for (const { id, anio } of hipergrafo.hitos) anotar(`hito:${id}`, { datos: [String(anio)] });
  for (const { id } of hipergrafo.hiperaristas) anotar(`hiperarista:${id}`, {});
  for (const { id } of hipergrafo.rutas) anotar(`ruta:${id}`, {});
  const publicadas = [...recursos.values()].filter(
    ({ copiaDe, acceso }) => copiaDe === null && acceso !== 'documento-de-origen',
  );
  const conObras = new Set(publicadas.map(({ carpeta }) => carpeta));
  for (const { id } of hipergrafo.carpetas) if (conObras.has(id)) anotar(`carpeta:${id}`, {});
  for (const { id, autores, anio, anioOriginal } of publicadas.sort(porId)) {
    const anios = anioOriginal === anio ? [anio] : [anio, anioOriginal];
    anotar(`recurso:${id}`, { datos: [...autores, ...anios.map(String)] });
  }
  return nombrados;
}
