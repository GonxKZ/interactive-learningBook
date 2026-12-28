/**
 * Qué significa que falte algo que el libro nombra.
 *
 * El libro lo escriben muchas manos a la vez, así que casi todo lo que falta está por hacer y no es culpa
 * de quien lo nombra. Aquí se separa la errata, que hay que corregir ya, de lo que otro no ha terminado y
 * de lo que quien escribe el capítulo entregará después.
 */
import { esIdLaboratorio, LABORATORIOS, MITOS } from '../compartido/identificadores.ts';
import type { IdCapitulo } from '../compartido/identificadores.ts';
import { claseDe } from '../conexiones/conexiones.ts';
import type { ClaseDeElemento, Elemento } from '../conexiones/conexiones.ts';
import { capitulosDe } from './capitulo.ts';
import type { PlanDeVolumen } from './capitulo.ts';
import { parecido } from './parecido.ts';

export interface LibroAMedias {
  readonly plan: readonly PlanDeVolumen[];
  /** Lo que ya existe, incluidos los apartados de los capítulos escritos. */
  readonly elementos: ReadonlySet<Elemento>;
  readonly escritos: ReadonlySet<IdCapitulo>;
}

export type Falta =
  | {
      /**
       * `error`: hay que corregirlo, porque es una errata o porque tenía que venir con quien lo nombra.
       * `por-hacer`: es de quien lo nombra, y puede llegar en otra entrega.
       */
      readonly clase: 'error' | 'por-hacer';
      readonly que: string;
      readonly arreglo: string;
    }
  | {
      /** Es de otro, que aún no lo ha hecho: quien lo nombra no tiene que tocar nada. */
      readonly clase: 'en-espera';
      readonly que: string;
      /** El capítulo que lo hará; `null` si lo hace un equipo que no escribe capítulos. */
      readonly de: IdCapitulo | null;
    };

/** Cómo se llama cada clase dentro de una frase. */
const NOMBRES: Readonly<Record<ClaseDeElemento, string>> = {
  capitulo: 'el capítulo',
  seccion: 'el apartado',
  termino: 'el término',
  lamina: 'la lámina',
  pieza: 'la pieza',
  laboratorio: 'el laboratorio',
  instrumento: 'el instrumento',
  diseccion: 'la disección',
  ecuacion: 'la ecuación',
  secuencia: 'la secuencia',
  mito: 'el mito',
  rayosx: 'la vista de rayos X',
  ejemplo: 'el ejemplo',
  medicion: 'la medición',
  prediccion: 'la predicción',
  ejercicio: 'el ejercicio',
  hito: 'el hito',
  recurso: 'la obra',
  carpeta: 'la carpeta',
  hiperarista: 'la hiperarista',
  ruta: 'la ruta',
};

/** En qué archivo se escribe cada cosa. Lo que no está se escribe en el texto o viene de la biblioteca. */
const ARCHIVOS: Partial<Readonly<Record<ClaseDeElemento, (id: string) => string>>> = {
  termino: (id) => `contenido/ontologia/${id}.ts`,
  mito: (id) => `contenido/mitos/${id.padStart(2, '0')}.ts`,
  diseccion: (id) => `contenido/disecciones/${id}.ts`,
  ecuacion: (id) => `contenido/ecuaciones/${id}.ts`,
  secuencia: (id) => `contenido/secuencias/${id}.ts`,
  lamina: (id) => `contenido/laminas/${id}/lamina.ts`,
  instrumento: (id) => `src/domain/instrumentos/${id}/instrumento.ts`,
  rayosx: (id) => `rayosx/${id}/manifiesto.json`,
  ejemplo: (id) => `ejemplos/${id}/manifiesto.json`,
  medicion: (id) => `ejemplos/${id}/medidas.json`,
};

/** Dónde buscar el nombre bueno cuando ninguno se parece al escrito. */
const DONDE_MIRAR: Partial<Readonly<Record<ClaseDeElemento, string>>> = {
  capitulo: 'Los capítulos están en contenido/plan/',
  termino: 'Si es nuevo, añádelo a «terminos» en el plan del capítulo que lo construye',
  lamina: 'Si es de este capítulo, añádela a «laminas» en su plan',
  instrumento: 'Si es de este capítulo, añádelo a «instrumentos» en su plan',
  rayosx: 'Si es de este capítulo, añádela a «rayosx» en su plan',
  laboratorio: `Van de ${LABORATORIOS[0]} a ${LABORATORIOS.at(-1) ?? ''}`,
  mito: `Van del 1 al ${MITOS.length}, y cada uno está en «mitos» del plan del capítulo que lo desmiente`,
  prediccion: 'Comprueba su id en el texto',
  ejercicio: 'Comprueba su id en el texto',
};

/** Lo que se dibuja o se programa se puede entregar después del texto, en otra rama. */
const SE_ENTREGA_DESPUES: ReadonlySet<ClaseDeElemento> = new Set(['lamina', 'instrumento', 'rayosx']);

/** Cuántos apartados se enseñan cuando ninguno se parece al escrito. */
const APARTADOS_A_LA_VISTA = 8;

const enEspera = (que: string, de: IdCapitulo | null): Falta => ({
  clase: 'en-espera',
  que: `todavía no existe ${que}`,
  de,
});

const error = (que: string, arreglo: string): Falta => ({ clase: 'error', que, arreglo });

/** Quién hace cada cosa que los planes reparten. */
export function duenos(plan: readonly PlanDeVolumen[]): ReadonlyMap<Elemento, IdCapitulo> {
  return new Map(
    capitulosDe(plan).flatMap(({ id, terminos, laminas, instrumentos, rayosx, mitos }) =>
      [
        ...terminos.map((termino): Elemento => `termino:${termino}`),
        ...laminas.map((lamina): Elemento => `lamina:${lamina}`),
        ...instrumentos.map((instrumento): Elemento => `instrumento:${instrumento}`),
        ...rayosx.map((vista): Elemento => `rayosx:${vista}`),
        ...mitos.map((mito): Elemento => `mito:${mito}`),
      ].map((elemento) => [elemento, id] as const),
    ),
  );
}

/**
 * Prepara la respuesta a «¿qué pasa si falta esto?». Lo pregunta el capítulo que lo nombra, o `null` si lo
 * nombra algo que no es de ningún capítulo. Responde `null` si la falta ya la explica la de otra cosa: de
 * una lámina que no existe no se echan en falta sus piezas.
 */
export function crearJuez({
  plan,
  elementos,
  escritos,
}: LibroAMedias): (hacia: Elemento, quien: IdCapitulo | null) => Falta | null {
  const dueno = duenos(plan);
  const previstos = capitulosDe(plan).map(({ id }): Elemento => `capitulo:${id}`);
  const nombrables = new Set<Elemento>([...elementos, ...dueno.keys(), ...previstos]);
  /** Los nombres que hay, o que habrá, detrás de un prefijo como `termino:` o `seccion:pila#`. */
  const nombresTras = (prefijo: string): readonly string[] =>
    [...nombrables].flatMap((uno) => (uno.startsWith(prefijo) ? [uno.slice(prefijo.length)] : []));
  const quizas = (nombre: string, prefijo: string, siNo: string): string => {
    const cercano = parecido(nombre, nombresTras(prefijo));
    return cercano === null ? siNo : `Quizá querías escribir «${cercano}»`;
  };
  const noExiste = (clase: ClaseDeElemento, id: string): Falta =>
    error(
      `no existe ${NOMBRES[clase]} «${id}»`,
      quizas(
        id,
        `${clase}:`,
        DONDE_MIRAR[clase] ??
          (ARCHIVOS[clase] === undefined
            ? 'Busca su identificador en datos/instantanea/'
            : `Si es de este capítulo, va en ${ARCHIVOS[clase](id)}`),
      ),
    );

  const apartado = (capitulo: IdCapitulo, ancla: string): Falta => {
    if (!nombrables.has(`capitulo:${capitulo}`)) return noExiste('capitulo', capitulo);
    if (!escritos.has(capitulo)) return enEspera(`el apartado «${ancla}» de «${capitulo}»`, capitulo);
    const suyos = nombresTras(`seccion:${capitulo}#`);
    const vista = suyos.slice(0, APARTADOS_A_LA_VISTA).join(', ');
    const lista = suyos.length > APARTADOS_A_LA_VISTA ? `${vista}…` : vista;
    return error(
      `«${capitulo}» no tiene ningún apartado «${ancla}»`,
      quizas(
        ancla,
        `seccion:${capitulo}#`,
        suyos.length === 0 ? 'Enlaza el capítulo entero, sin «a»' : `Sus apartados son: ${lista}`,
      ),
    );
  };

  const pieza = (donde: string, cual: string): Falta | null => {
    const clase = donde.startsWith('dis-') ? 'diseccion' : 'lamina';
    if (!elementos.has(`${clase}:${donde}`)) return null;
    return error(
      `«${donde}» no tiene ninguna pieza «${cual}»`,
      quizas(cual, `pieza:${donde}#`, `Sus piezas están en ${ARCHIVOS[clase]?.(donde) ?? ''}`),
    );
  };

  return (hacia, quien) => {
    const clase = claseDe(hacia);
    const id = hacia.slice(clase.length + 1);
    const [antes = '', despues = ''] = id.split('#');
    if (clase === 'seccion') return apartado(antes, despues);
    if (clase === 'pieza') return pieza(antes, despues);

    const cual = `${NOMBRES[clase]} «${id}»`;
    if (clase === 'laboratorio' && esIdLaboratorio(id)) return enEspera(cual, null);
    // Un ejemplo es del capítulo que da nombre a su carpeta.
    const carpeta = clase === 'ejemplo' || clase === 'medicion' ? id.slice(0, id.indexOf('/')) : null;
    const responsable =
      dueno.get(hacia) ??
      (carpeta !== null && carpeta !== quien && nombrables.has(`capitulo:${carpeta}`) ? carpeta : null);
    if (responsable === null) {
      return clase === 'medicion' && elementos.has(`ejemplo:${id}`)
        ? error(
            `el ejemplo «${id}» no tiene medidas`,
            'Escribe «medicion» en su manifiesto y guarda sus repeticiones en medidas.json',
          )
        : noExiste(clase, id);
    }
    if (responsable !== quien) {
      // De un capítulo ya escrito se espera que tenga sus ejemplos: si falta uno, el nombre está mal.
      return carpeta !== null && escritos.has(responsable)
        ? noExiste(clase, id)
        : enEspera(cual, responsable);
    }
    return {
      clase: SE_ENTREGA_DESPUES.has(clase) ? 'por-hacer' : 'error',
      que: `falta ${cual}, que es de este capítulo`,
      arreglo: `Va en ${ARCHIVOS[clase]?.(id) ?? ''}`,
    };
  };
}
