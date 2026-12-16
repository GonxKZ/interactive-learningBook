/** Cómo se llama cada cosa cuando hay que nombrarla fuera de su sitio: en un enlace, una ficha o un buscador. */
import type { Anatomia } from '#dominio/anatomia/anatomia.ts';
import { esIdMito } from '#dominio/compartido/identificadores.ts';
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';
import { capitulosDe, numerar } from '#dominio/curriculo/capitulo.ts';
import type { Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import type { Libro } from './libro.ts';

export interface Rotulo {
  readonly titulo: string;
  /** Qué es y dónde está, para no confundir dos cosas con el mismo título. */
  readonly contexto: string;
}

interface Titulado {
  readonly titulo: string;
}
type AnatomiaTitulada = Titulado & Pick<Anatomia, 'piezas'>;

function si<Cosa>(cosa: Cosa | undefined, rotulo: (cosa: Cosa) => Rotulo | null): Rotulo | null {
  return cosa === undefined ? null : rotulo(cosa);
}

/** Prepara el libro para nombrar elementos. Devuelve `null` si el elemento no existe. */
export function crearRotulador({ biblioteca, contenido }: Libro): (elemento: Elemento) => Rotulo | null {
  const { hipergrafo, recursos } = biblioteca;
  const numeracion = numerar(contenido.plan);
  const titulos = new Map(capitulosDe(contenido.plan).map(({ id, titulo }) => [id, titulo]));
  const hitos = new Map<string, Hito>(hipergrafo.hitos.map((hito) => [hito.id, hito]));
  const porId = (cosas: readonly (Titulado & { readonly id: string })[]): ReadonlyMap<string, Titulado> =>
    new Map(cosas.map((cosa) => [cosa.id, cosa]));
  const fichas = [...contenido.laboratorios.values()];
  // Quien pregunta trae un identificador sin comprobar, así que se busca con texto corriente.
  const laminas: ReadonlyMap<string, AnatomiaTitulada> = contenido.laminas;
  const disecciones: ReadonlyMap<string, AnatomiaTitulada> = contenido.disecciones;

  const titulado =
    (cosas: ReadonlyMap<string, Titulado>, contexto: string) =>
    (id: string): Rotulo | null =>
      si(cosas.get(id), ({ titulo }) => ({ titulo, contexto }));

  const enCapitulo = (id: string, contexto: (capitulo: string) => Rotulo | null): Rotulo | null =>
    si(numeracion.get(id), ({ etiqueta }) =>
      si(titulos.get(id), (titulo) => contexto(`${etiqueta} ${titulo}`)),
    );

  const incrustado =
    (clase: string) =>
    (id: string, elemento: Elemento): Rotulo | null =>
      si(contenido.incrustados.get(elemento), (titulo) =>
        enCapitulo(id.slice(0, id.indexOf('/')), (capitulo) => ({
          titulo,
          contexto: `${clase} de ${capitulo}`,
        })),
      );

  const rotular: Readonly<Record<ClaseDeElemento, (id: string, elemento: Elemento) => Rotulo | null>> = {
    capitulo: (id) =>
      si(titulos.get(id), (titulo) =>
        si(numeracion.get(id), ({ etiqueta }) => ({ titulo, contexto: `Capítulo ${etiqueta}` })),
      ),
    seccion: (id) =>
      enCapitulo(id.slice(0, id.indexOf('#')), (contexto) =>
        si(
          [...contenido.secciones.values()].flat().find((una) => una.id === id),
          ({ titulo }) => ({ titulo, contexto }),
        ),
      ),
    termino: (id) =>
      si(contenido.terminos.get(id), ({ nombre, ingles }) => ({
        titulo: nombre,
        contexto: `Término, en inglés ${ingles}`,
      })),
    lamina: titulado(laminas, 'Lámina'),
    diseccion: titulado(disecciones, 'Símbolo a símbolo'),
    pieza: (id) => {
      const corte = id.indexOf('#');
      const donde = id.slice(0, corte);
      return si(laminas.get(donde) ?? disecciones.get(donde), ({ titulo, piezas }) =>
        si(
          piezas.find((una) => una.id === id.slice(corte + 1)),
          ({ nombre }) => ({ titulo: nombre, contexto: `Pieza de «${titulo}»` }),
        ),
      );
    },
    laboratorio: titulado(porId(fichas.filter(({ id }) => !id.startsWith('ins-'))), 'Laboratorio'),
    instrumento: titulado(porId(fichas.filter(({ id }) => id.startsWith('ins-'))), 'Instrumento'),
    ecuacion: titulado(contenido.ecuaciones, 'Fórmula'),
    secuencia: titulado(contenido.secuencias, 'Paso a paso'),
    mito: (id) => {
      const numero = Number(id);
      // `Number` también entiende «012» o «0xC», y esas direcciones no existen.
      if (!esIdMito(numero) || String(numero) !== id) return null;
      return si(contenido.mitos.get(numero), ({ creencia }) => ({
        titulo: creencia,
        contexto: `Mito ${id}`,
      }));
    },
    rayosx: (_, elemento) =>
      si(contenido.incrustados.get(elemento), (titulo) => ({ titulo, contexto: 'Rayos X' })),
    ejemplo: incrustado('Programa'),
    medicion: incrustado('Medición'),
    prediccion: incrustado('Predicción'),
    ejercicio: incrustado('Ejercicio'),
    hito: (id) => si(hitos.get(id), ({ titulo, anio }) => ({ titulo, contexto: `Historia, ${anio}` })),
    recurso: (id) =>
      si(recursos.get(id), ({ titulo, autores, anio }) => ({
        titulo,
        contexto: [...autores, anio].join(', '),
      })),
    carpeta: titulado(porId(hipergrafo.carpetas), 'Colección de la biblioteca'),
    hiperarista: titulado(porId(hipergrafo.hiperaristas), 'Tema que atraviesa el libro'),
    ruta: titulado(porId(hipergrafo.rutas), 'Ruta de lectura'),
  };

  return (elemento) => {
    const clase = claseDe(elemento);
    return rotular[clase](elemento.slice(clase.length + 1), elemento);
  };
}
