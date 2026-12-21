/** Cómo cuenta la orden lo que ha encontrado: para leerlo en la terminal o para otra herramienta. */
import type { Hallazgo } from '#dominio/prosa/documento.ts';

export interface Revisado {
  /** Ruta del archivo, tal como se le pasó a la orden. */
  readonly ruta: string;
  readonly fuente: string;
  readonly hallazgos: readonly Hallazgo[];
}

export interface Posicion {
  readonly linea: number;
  readonly columna: number;
}

/** Línea y columna, contadas desde uno, del carácter que ocupa `indice` en el archivo. */
export function lineaYColumna(fuente: string, indice: number): Posicion {
  const antes = fuente.slice(0, indice);
  const ultimoSalto = antes.lastIndexOf('\n');
  return { linea: antes.split('\n').length, columna: indice - ultimoSalto };
}

const LARGO_DE_CITA = 100;

function citar(fragmento: string): string {
  const seguido = fragmento.replace(/\s+/gu, ' ').trim();
  return seguido.length > LARGO_DE_CITA ? `${seguido.slice(0, LARGO_DE_CITA)}…` : seguido;
}

const cuantos = (numero: number, singular: string, plural: string): string =>
  `${numero} ${numero === 1 ? singular : plural}`;

function cuenta(revisados: readonly Revisado[]): string {
  const todos = revisados.flatMap(({ hallazgos }) => hallazgos);
  const errores = todos.filter(({ gravedad }) => gravedad === 'error').length;
  const avisos = todos.length - errores;
  const archivos = cuantos(revisados.length, 'archivo', 'archivos');
  if (todos.length === 0) return `Ningún error ni aviso en ${archivos}.`;
  const conAlgo = revisados.filter(({ hallazgos }) => hallazgos.length > 0).length;
  const deErrores = errores === 0 ? 'Ningún error' : cuantos(errores, 'error', 'errores');
  const deAvisos = avisos === 0 ? 'ningún aviso' : cuantos(avisos, 'aviso', 'avisos');
  return `${deErrores} y ${deAvisos} en ${conAlgo} de ${archivos}.`;
}

/** El informe para leer: cada hallazgo en su sitio, la cuenta y cómo se arregla cada regla que ha salido. */
export function aTexto(revisados: readonly Revisado[], arreglos: ReadonlyMap<string, string>): string {
  const lineas: string[] = [];
  const reglas = new Set<string>();
  for (const { ruta, fuente, hallazgos } of revisados) {
    for (const { regla, gravedad, inicio, fragmento, mensaje } of hallazgos) {
      const { linea, columna } = lineaYColumna(fuente, inicio);
      lineas.push(
        `${ruta}:${linea}:${columna}  ${gravedad}  ${regla}`,
        `    «${citar(fragmento)}»`,
        `    ${mensaje}`,
        '',
      );
      reglas.add(regla);
    }
  }
  lineas.push(cuenta(revisados), '');
  if (reglas.size > 0) {
    lineas.push(
      'Cómo se arregla:',
      ...[...reglas].map((regla) => `  ${regla}: ${arreglos.get(regla) ?? ''}`),
      '',
    );
  }
  return lineas.join('\n');
}

/** El informe para otras herramientas: los mismos datos, con el sitio de principio a fin. */
export function aJson(revisados: readonly Revisado[], arreglos: ReadonlyMap<string, string>): string {
  const hallazgos = revisados.flatMap(({ ruta, fuente, hallazgos: deEste }) =>
    deEste.map(({ regla, gravedad, inicio, fin, fragmento, mensaje }) => {
      const desde = lineaYColumna(fuente, inicio);
      const hasta = lineaYColumna(fuente, fin);
      return {
        ruta,
        linea: desde.linea,
        columna: desde.columna,
        lineaFinal: hasta.linea,
        columnaFinal: hasta.columna,
        regla,
        gravedad,
        fragmento,
        mensaje,
        arreglo: arreglos.get(regla) ?? '',
      };
    }),
  );
  const errores = hallazgos.filter(({ gravedad }) => gravedad === 'error').length;
  return JSON.stringify(
    { archivos: revisados.length, errores, avisos: hallazgos.length - errores, hallazgos },
    null,
    2,
  );
}
