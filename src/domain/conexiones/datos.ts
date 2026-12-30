/**
 * Lo que cada dato del libro aporta al índice de conexiones: los elementos que crea y adónde apunta.
 *
 * Un término, un mito o una lámina se escriben una vez y se nombran en muchos sitios. Para que cada uno
 * sepa dónde aparece y por qué, cada dato declara aquí sus elementos y sus conexiones, y el índice los
 * junta todos.
 */
import type { Anatomia } from '../anatomia/anatomia.ts';
import type { Diseccion } from '../anatomia/diseccion.ts';
import type { Lamina } from '../anatomia/lamina.ts';
import { esIdInstrumento } from '../compartido/identificadores.ts';
import type { Cita, IdRecurso } from '../compartido/identificadores.ts';
import type { PlanDeVolumen } from '../curriculo/capitulo.ts';
import type { Ecuacion } from '../explicaciones/ecuacion.ts';
import type { Secuencia } from '../explicaciones/secuencia.ts';
import type { Hipergrafo } from '../hipergrafo/hipergrafo.ts';
import type { FichaDeMesa, Laboratorio } from '../laboratorios/nucleo/motor.ts';
import type { Mito } from '../mitos/mito.ts';
import type { Termino } from '../ontologia/termino.ts';
import { terminosMencionados } from '../texto/marcado.ts';
import type { Conexion, Elemento, Motivo } from './conexiones.ts';

export interface Aportacion {
  readonly elementos: readonly Elemento[];
  readonly conexiones: readonly Conexion[];
}

/** Lo que distingue a una conexión de otra: sus dos extremos y su motivo. */
export function claveDe({ desde, motivo, hacia }: Conexion): string {
  return `${desde} ${motivo} ${hacia}`;
}

/** Junta lo aportado sin repetir conexiones: dos caminos que llevan al mismo sitio cuentan una vez. */
export function aportacion(elementos: readonly Elemento[], conexiones: readonly Conexion[]): Aportacion {
  const unicas = new Map(conexiones.map((una) => [claveDe(una), una]));
  return { elementos, conexiones: [...unicas.values()] };
}

function hacia(desde: Elemento, motivo: Motivo, destinos: readonly Elemento[]): readonly Conexion[] {
  return destinos.map((destino) => ({ desde, hacia: destino, motivo }));
}

/** Todos los textos que lleva un dato, a cualquier profundidad. Las funciones no son texto. */
function textosDe(valor: unknown): readonly string[] {
  if (typeof valor === 'string') return [valor];
  if (Array.isArray(valor)) return valor.flatMap(textosDe);
  if (typeof valor === 'object' && valor !== null) return Object.values(valor).flatMap(textosDe);
  return [];
}

/** Los términos enlazados con `[[id]]` en cualquier texto del dato, salvo el propio dato. */
function mencionesEn(desde: Elemento, dato: unknown): readonly Conexion[] {
  const destinos = textosDe(dato)
    .flatMap(terminosMencionados)
    .map((termino): Elemento => `termino:${termino}`)
    .filter((destino) => destino !== desde);
  return hacia(desde, 'menciona', destinos);
}

function citas(desde: Elemento, fuentes: readonly Cita[]): readonly Conexion[] {
  return hacia(
    desde,
    'cita',
    fuentes.map(({ recurso }): Elemento => `recurso:${recurso}`),
  );
}

/** Lo que se lee de un término. En su código, `[[nodiscard]]` es un atributo de C++ y no un enlace. */
function prosaDe(termino: Termino): unknown {
  const lenguajes = Object.values(termino.lenguajes ?? {}).map((en) =>
    'como' in en ? en.como : en.noExiste,
  );
  return { ...termino, lenguajes };
}

export function aportaTermino(termino: Termino): Aportacion {
  const aqui: Elemento = `termino:${termino.id}`;
  return aportacion(
    [aqui],
    [
      ...termino.vecinos.map(({ termino: vecino, vinculo }): Conexion => ({
        desde: aqui,
        hacia: `termino:${vecino}`,
        motivo: vinculo === 'presupone' ? 'requiere' : 'menciona',
      })),
      ...citas(aqui, termino.citas),
      ...mencionesEn(aqui, prosaDe(termino)),
    ],
  );
}

export function aportaMito(mito: Mito): Aportacion {
  const aqui: Elemento = `mito:${mito.id}`;
  return aportacion(
    [aqui],
    [
      { desde: aqui, hacia: `ejemplo:${mito.contraejemplo.ejemplo}`, motivo: 'ejecuta' },
      ...citas(aqui, mito.citas),
      ...mencionesEn(aqui, mito),
    ],
  );
}

/** Lámina o disección: las dos están hechas de piezas, que se nombran `pieza:<dónde>#<pieza>`. */
function aportaAnatomia(
  aqui: `lamina:${string}` | `diseccion:${string}`,
  anatomia: Anatomia,
  fuentes: readonly Cita[],
): Aportacion {
  const donde = aqui.slice(aqui.indexOf(':') + 1);
  const piezaDe = (id: string, en = donde): Elemento => `pieza:${en}#${id}`;
  const conexiones: Conexion[] = [];
  const citadas: Cita[] = [...fuentes];
  for (const pieza of anatomia.piezas) {
    const esta = piezaDe(pieza.id);
    conexiones.push({ desde: aqui, hacia: esta, motivo: 'contiene' });
    if (pieza.termino !== undefined) {
      conexiones.push({ desde: esta, hacia: `termino:${pieza.termino}`, motivo: 'muestra' });
    }
    if (pieza.capitulo !== undefined) {
      conexiones.push({ desde: `capitulo:${pieza.capitulo}`, hacia: esta, motivo: 'explica' });
    }
    if (pieza.hito !== undefined)
      conexiones.push({ desde: esta, hacia: `hito:${pieza.hito}`, motivo: 'menciona' });
    if (pieza.abre !== undefined)
      conexiones.push({ desde: esta, hacia: `lamina:${pieza.abre}`, motivo: 'abre' });
    if (pieza.cita !== undefined) citadas.push(pieza.cita);
    for (const cifra of pieza.cifras ?? []) if (cifra.cita !== undefined) citadas.push(cifra.cita);
  }
  for (const relacion of anatomia.relaciones) {
    if (relacion.enLamina !== undefined) {
      conexiones.push({
        desde: piezaDe(relacion.desde),
        hacia: piezaDe(relacion.hacia, relacion.enLamina),
        motivo: 'menciona',
      });
    }
    if (relacion.cita !== undefined) citadas.push(relacion.cita);
  }
  return aportacion(
    [aqui, ...anatomia.piezas.map((pieza) => piezaDe(pieza.id))],
    [...conexiones, ...citas(aqui, citadas), ...mencionesEn(aqui, anatomia)],
  );
}

export function aportaLamina(lamina: Lamina): Aportacion {
  return aportaAnatomia(`lamina:${lamina.id}`, lamina, lamina.fuentes);
}

export function aportaDiseccion(diseccion: Diseccion): Aportacion {
  // El texto que desmonta es código. El de los pasos de un recorrido es prosa y sí lleva enlaces.
  const sinCodigo = { ...diseccion, texto: '' };
  return aportaAnatomia(`diseccion:${diseccion.id}`, sinCodigo, diseccion.fuentes);
}

export function aportaEcuacion(ecuacion: Ecuacion): Aportacion {
  const aqui: Elemento = `ecuacion:${ecuacion.id}`;
  return aportacion([aqui], [...citas(aqui, [ecuacion.cita]), ...mencionesEn(aqui, ecuacion)]);
}

export function aportaSecuencia(secuencia: Secuencia): Aportacion {
  const aqui: Elemento = `secuencia:${secuencia.id}`;
  return aportacion(
    [aqui],
    [
      ...hacia(
        aqui,
        'menciona',
        secuencia.participantes.flatMap(({ termino }): Elemento[] =>
          termino === undefined ? [] : [`termino:${termino}`],
        ),
      ),
      ...citas(aqui, secuencia.citas),
      ...mencionesEn(aqui, secuencia),
    ],
  );
}

/**
 * La ficha de una mesa o de un instrumento. El plan y los capítulos nombran el laboratorio, nunca la mesa:
 * lo que cita una mesa lo cita su laboratorio, que existe por su portada.
 */
export function aportaFicha(ficha: FichaDeMesa): Aportacion {
  const { id } = ficha;
  if (esIdInstrumento(id)) {
    const aqui: Elemento = `instrumento:${id}`;
    return aportacion([aqui], [...citas(aqui, ficha.fuentes), ...mencionesEn(aqui, ficha)]);
  }
  const aqui: Elemento = `laboratorio:${id.slice(0, id.indexOf('/'))}`;
  return aportacion([], [...citas(aqui, ficha.fuentes), ...mencionesEn(aqui, ficha)]);
}

/** La portada de un laboratorio, que es lo que le da existencia. */
export function aportaLaboratorio(portada: Laboratorio): Aportacion {
  const aqui: Elemento = `laboratorio:${portada.id}`;
  return aportacion([aqui], mencionesEn(aqui, portada));
}

export function aportaPlan(plan: readonly PlanDeVolumen[]): Aportacion {
  const capitulos = plan.flatMap((volumen) => volumen.capitulos);
  return aportacion(
    capitulos.map(({ id }): Elemento => `capitulo:${id}`),
    capitulos.flatMap((capitulo) => {
      const aqui: Elemento = `capitulo:${capitulo.id}`;
      return [
        ...hacia(
          aqui,
          'requiere',
          capitulo.prerrequisitos.map((id): Elemento => `capitulo:${id}`),
        ),
        ...hacia(
          aqui,
          'dialoga',
          capitulo.dialogaCon.map((id): Elemento => `capitulo:${id}`),
        ),
        ...hacia(
          aqui,
          'narra',
          capitulo.hitos.map((id): Elemento => `hito:${id}`),
        ),
        ...hacia(
          aqui,
          'narra',
          capitulo.hiperaristas.map((id): Elemento => `hiperarista:${id}`),
        ),
        ...hacia(
          aqui,
          'refuta',
          capitulo.mitos.map((id): Elemento => `mito:${id}`),
        ),
        ...hacia(
          aqui,
          'ejecuta',
          capitulo.laboratorios.map((id): Elemento => `laboratorio:${id}`),
        ),
        ...hacia(
          aqui,
          'ejecuta',
          capitulo.instrumentos.map((id): Elemento => `instrumento:${id}`),
        ),
        ...hacia(
          aqui,
          'muestra',
          capitulo.laminas.map((id): Elemento => `lamina:${id}`),
        ),
        ...hacia(
          aqui,
          'muestra',
          capitulo.rayosx.map((id): Elemento => `rayosx:${id}`),
        ),
        ...hacia(
          aqui,
          'explica',
          capitulo.terminos.map((id): Elemento => `termino:${id}`),
        ),
        ...hacia(
          aqui,
          'cita',
          [...capitulo.fuentes, ...capitulo.lecturas].map((id): Elemento => `recurso:${id}`),
        ),
      ];
    }),
  );
}

/** Lo que pone la biblioteca: sus elementos existen aunque ningún capítulo los nombre todavía. */
export function aportaHipergrafo(hipergrafo: Hipergrafo, recursos: Iterable<IdRecurso>): Aportacion {
  return aportacion(
    [
      ...hipergrafo.hitos.map(({ id }): Elemento => `hito:${id}`),
      ...hipergrafo.hiperaristas.map(({ id }): Elemento => `hiperarista:${id}`),
      ...hipergrafo.rutas.map(({ id }): Elemento => `ruta:${id}`),
      ...hipergrafo.carpetas.map(({ id }): Elemento => `carpeta:${id}`),
      ...[...recursos].map((id): Elemento => `recurso:${id}`),
    ],
    [],
  );
}
