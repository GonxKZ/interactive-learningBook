/** Lo que se puede cambiar en la escena libre antes de empezar. */
import { nombreDePolitica } from '#dominio/laboratorios/lab03/reemplazo/textos.ts';
import { PAGINA_MAXIMA, POLITICAS } from '#dominio/laboratorios/lab03/reemplazo/tipos.ts';
import type { ConfiguracionDeReemplazo, Peticion } from '#dominio/laboratorios/lab03/reemplazo/tipos.ts';
import { literal } from '#dominio/texto/marcado.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const PETICIONES_MAXIMAS = 24;
/** Con más, los hilos no caben en un teléfono. */
const PAGINAS_DISTINTAS = 8;

/** «1, 2w, 3»: las páginas que se piden, con una «w» en las que se escriben. */
export function leerPeticiones(texto: string): readonly Peticion[] | { readonly error: string } {
  const partes = texto.split(/[\s,]+/u).filter((parte) => parte !== '');
  if (partes.length > PETICIONES_MAXIMAS)
    return { error: `Caben ${PETICIONES_MAXIMAS} peticiones, y has escrito ${partes.length}.` };
  const peticiones: Peticion[] = [];
  for (const parte of partes) {
    const leida = /^(\d+)(w?)$/iu.exec(parte);
    const pagina = Number(leida?.[1]);
    if (leida === null || pagina > PAGINA_MAXIMA)
      return {
        error: `«${literal(parte)}» no es una página: escribe un número hasta el ${PAGINA_MAXIMA}, como 3 o 3w.`,
      };
    peticiones.push({ pagina, escritura: leida[2] !== '' });
  }
  const distintas = new Set(peticiones.map(({ pagina }) => pagina)).size;
  return distintas > PAGINAS_DISTINTAS
    ? { error: `Caben ${PAGINAS_DISTINTAS} páginas distintas, y has escrito ${distintas}.` }
    : peticiones;
}

const escribirPeticiones = (peticiones: readonly Peticion[]): string =>
  peticiones.map(({ pagina, escritura }) => `${pagina}${escritura === true ? 'w' : ''}`).join(', ');

const suLista = (lugar: number, letra: string): Ajuste<ConfiguracionDeReemplazo> => ({
  clase: 'texto',
  id: `peticiones-${letra.toLowerCase()}`,
  rotulo: `Lo que pide el proceso ${letra}`,
  ayuda: 'Números de página separados por comas. Con una w detrás, escribe en ella: 1, 2w, 3.',
  renglones: 1,
  disponible: ({ programas }) => programas[lugar] !== undefined,
  leer: ({ programas }) => escribirPeticiones(programas[lugar]?.peticiones ?? []),
  poner: (configuracion, valor) => {
    const peticiones = leerPeticiones(valor);
    if ('error' in peticiones) return peticiones;
    return {
      ...configuracion,
      programas: configuracion.programas.map((programa, cual) =>
        cual === lugar ? { ...programa, peticiones } : programa,
      ),
    };
  },
});

export const ajustes: readonly Ajuste<ConfiguracionDeReemplazo>[] = [
  {
    clase: 'elegir',
    id: 'politica',
    rotulo: 'Qué página sale',
    opciones: POLITICAS.map((politica) => ({ valor: politica, rotulo: nombreDePolitica(politica) })),
    leer: ({ politica }) => politica,
    poner: (configuracion, valor) => ({
      ...configuracion,
      politica: POLITICAS.find((una) => una === valor) ?? configuracion.politica,
    }),
  },
  {
    clase: 'numero',
    id: 'marcos',
    rotulo: 'Marcos',
    minimo: 1,
    maximo: 8,
    leer: ({ marcos }) => marcos,
    poner: (configuracion, marcos) => ({ ...configuracion, marcos }),
  },
  suLista(0, 'A'),
  suLista(1, 'B'),
  {
    clase: 'numero',
    id: 'turno',
    rotulo: 'Peticiones seguidas de cada proceso',
    minimo: 1,
    maximo: 6,
    leer: ({ turno }) => turno,
    poner: (configuracion, turno) => ({ ...configuracion, turno }),
  },
  {
    clase: 'numero',
    id: 'ventana',
    rotulo: 'Peticiones que mira el conjunto de trabajo',
    minimo: 1,
    maximo: 8,
    disponible: ({ politica }) => politica === 'conjunto-de-trabajo',
    leer: ({ ventana }) => ventana,
    poner: (configuracion, ventana) => ({ ...configuracion, ventana }),
  },
  {
    clase: 'numero',
    id: 'semilla',
    rotulo: 'Otra tirada',
    ayuda: 'Con cada número salen otras páginas, y con el mismo, siempre las mismas.',
    minimo: 1,
    maximo: 20,
    disponible: ({ politica }) => politica === 'azar',
    leer: ({ semilla }) => semilla,
    poner: (configuracion, semilla) => ({ ...configuracion, semilla }),
  },
  {
    clase: 'activar',
    id: 'guardar',
    rotulo: 'Guarda en el disco las páginas escritas antes de echarlas',
    leer: ({ escribirSucias }) => escribirSucias,
    poner: (configuracion, escribirSucias) => ({ ...configuracion, escribirSucias }),
  },
];
