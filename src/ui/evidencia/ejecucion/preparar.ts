/**
 * Lo que `<Ejecucion>` necesita para imprimirse: el programa, sus instantes, la mesa de cada anchura y cada paso
 * contado. Todo sale de la ejecución grabada con el depurador.
 */
import type { Evidencia } from '#aplicacion/libro/libro.ts';
import type { InstanteDeEjecucion } from '#dominio/evidencia/evidencia.ts';
import { idDeEjemplo, prepararCodigo } from '../codigo/preparar.ts';
import type { LineaPreparada } from '../codigo/preparar.ts';
import { Historia } from './cambios.ts';
import { contarPaso, dichaEntera, explicarDato } from './contar.ts';
import { principioDeFuncion } from './funcion.ts';

export interface ListadoDeEjecucion {
  readonly archivo: string;
  readonly digitos: number;
  readonly lineas: readonly LineaPreparada[];
}

export interface EjecucionPreparada {
  readonly instantes: readonly InstanteDeEjecucion[];
  readonly fuentes: ReadonlyMap<string, string>;
  readonly listados: readonly ListadoDeEjecucion[];
  /** Lo que hace cada paso, con el marcado mínimo de los datos. */
  readonly pasos: readonly {
    readonly linea: number | null;
    readonly archivo: string;
    readonly frase: string;
  }[];
  /** Las letras de lo más largo que se puede leer al pie: su sitio se guarda siempre, y nada se mueve. */
  readonly letrasDeFrase: number;
}

/** Las líneas por las que pasa el programa, por archivo. */
function lineasPisadas(instantes: readonly InstanteDeEjecucion[]): ReadonlyMap<string, readonly number[]> {
  const pisadas = new Map<string, number[]>();
  for (const { hilos } of instantes) {
    const [{ archivo, linea }] = hilos;
    if (linea === null) continue;
    const suyas = pisadas.get(archivo) ?? [];
    pisadas.set(archivo, suyas);
    suyas.push(linea);
  }
  return pisadas;
}

export async function prepararEjecucion(
  evidencia: Evidencia,
  {
    id,
    desde = 1,
    hasta,
  }: { readonly id: string; readonly desde?: number | undefined; readonly hasta?: number | undefined },
): Promise<EjecucionPreparada> {
  const ejemplo = idDeEjemplo(id);
  const [{ fuentes }, ejecucion] = await Promise.all([
    evidencia.ejemplo(ejemplo),
    evidencia.ejecucion(ejemplo),
  ]);
  const total = ejecucion.instantes.length;
  const fin = hasta ?? total;
  if (!Number.isInteger(desde) || !Number.isInteger(fin) || desde < 1 || fin > total || desde >= fin) {
    throw new Error(`${ejemplo} tiene ${total} instantes: no se puede enseñar del ${desde} al ${fin}`);
  }
  const instantes = ejecucion.instantes.slice(desde - 1, fin);
  const historia = new Historia(instantes, fuentes);
  const listados = await Promise.all(
    [...lineasPisadas(instantes)].map(async ([archivo, pisadas]) => {
      const { lineas, digitos } = await prepararCodigo(evidencia, { ejemplo, archivo });
      // Del archivo, solo lo que se ejecuta: de la cabecera de la primera función por la que se pasa a la última llave.
      const primera = principioDeFuncion(fuentes.get(archivo) ?? '', Math.min(...pisadas));
      const ultima = Math.max(...pisadas);
      return {
        archivo,
        digitos,
        lineas: lineas.filter(({ numero }) => numero >= primera && numero <= ultima),
      };
    }),
  );
  const pasos = instantes.slice(1).map((_, indice) => {
    const { linea } = historia.cambios(indice);
    return {
      linea: linea?.numero ?? null,
      archivo: linea?.archivo ?? '',
      frase: contarPaso(historia, indice),
    };
  });
  return { instantes, fuentes, listados, pasos, letrasDeFrase: letrasDeLaMayor(historia, pasos) };
}

const sinMarcas = (frase: string): number => frase.replaceAll('`', '').length;
/** «línea 14 de circulo.c. », que va delante de lo que hace cada paso. */
const LETRAS_DE_LA_LINEA = 'línea 100. '.length;

/** También cuenta lo que se dice al tocar una casilla. */
function letrasDeLaMayor(historia: Historia, pasos: EjecucionPreparada['pasos']): number {
  const deArchivo = (archivo: string): number => (historia.archivos.length > 1 ? ` de ${archivo}`.length : 0);
  let mayor = Math.max(
    ...pasos.map(({ frase, archivo }) => LETRAS_DE_LA_LINEA + deArchivo(archivo) + sinMarcas(frase)),
  );
  for (const indice of historia.instantes.keys()) {
    for (const [id, { dato }] of historia.memoria(indice).fichas) {
      if (dato.partes.length > 0) continue;
      const explicacion = explicarDato(historia, indice, id);
      if (explicacion === null) continue;
      mayor = Math.max(mayor, sinMarcas(dichaEntera(explicacion)));
    }
  }
  return mayor;
}
