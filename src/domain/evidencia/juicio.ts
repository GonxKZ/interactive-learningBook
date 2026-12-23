/**
 * Juicio de un ejemplo: de lo que escribieron dos ejecuciones reales a lo que se guarda, o a la lista
 * de motivos por los que no se puede guardar.
 *
 * Se ejecuta dos veces para separar lo que es del programa de lo que es azar. Lo que se guarda es la
 * primera ejecución, limpia de lo que delata la máquina y con las direcciones de memoria cambiadas
 * por nombres. Si el manifiesto dice que el ejemplo es determinista, las dos tienen que coincidir.
 */
import {
  delatores,
  describirDesenlace,
  describirExpectativa,
  LIMITE_DE_MEMORIA,
  LIMITE_DE_SEGUNDOS,
} from './defectos.ts';
import { sustituirDirecciones } from './direcciones.ts';
import { cumple } from './evidencia.ts';
import type {
  EstadoDeLaMaquina,
  HuellasDeFuentes,
  ManifiestoDeEjemplo,
  PasoDeEjemplo,
  ResultadoDeEjemplo,
  ResultadoDePaso,
} from './evidencia.ts';
import { limpiarEscrito } from './limpieza.ts';
import type { MaquinaDeEjecucion } from './limpieza.ts';

/** Lo que pasó al ejecutar un paso, tal cual, antes de limpiarlo. */
export interface PasoEjecutado {
  readonly codigo: number | null;
  readonly senal: string | null;
  readonly salida: string;
  readonly errores: string;
  /** Si se cortó por pasarse de un límite. */
  readonly cortado: 'tiempo' | 'memoria' | 'salida' | null;
}

export interface Ejecutado {
  readonly manifiesto: ManifiestoDeEjemplo;
  readonly rondas: readonly [readonly PasoEjecutado[], readonly PasoEjecutado[]];
  readonly maquina: MaquinaDeEjecucion;
  readonly huella: { readonly valor: string; readonly fuentes: HuellasDeFuentes };
  readonly herramientas: Readonly<Record<string, string>>;
  readonly estado?: EstadoDeLaMaquina;
  /** Fecha y hora en ISO 8601. */
  readonly ejecutado: string;
}

export type Veredicto =
  | { readonly bien: true; readonly resultado: ResultadoDeEjemplo }
  | { readonly bien: false; readonly errores: readonly string[] };

const LARGO_DE_UNA_CITA = 100;
const recortar = (texto: string): string =>
  texto.length > LARGO_DE_UNA_CITA ? `${texto.slice(0, LARGO_DE_UNA_CITA - 1)}…` : texto;
const contarPasos = (cuantos: number): string => `${String(cuantos)} paso${cuantos === 1 ? '' : 's'}`;

function porQueSeCorto(paso: PasoDeEjemplo, cortado: NonNullable<PasoEjecutado['cortado']>): string {
  switch (cortado) {
    case 'tiempo':
      return `tardó más de ${String(paso.limites?.segundos ?? LIMITE_DE_SEGUNDOS.omision)} s; si de verdad necesita más, súbelo con «limites.segundos»`;
    case 'memoria':
      return `se quedó sin memoria (${String(paso.limites?.memoriaMiB ?? LIMITE_DE_MEMORIA.omision)} MiB); si de verdad necesita más, súbela con «limites.memoriaMiB»`;
    case 'salida':
      return 'escribió más de 1 MiB';
  }
}

const como = ({ senal, codigoDeSalida }: ResultadoDePaso): string =>
  senal === null ? `terminó con el código ${String(codigoDeSalida)}` : `lo mató la señal ${senal}`;

const citarLinea = (linea: string | undefined): string => {
  if (linea === undefined) return 'no existe';
  return linea === '' ? 'está vacía' : `dice «${recortar(linea)}»`;
};

/** La primera diferencia entre dos ejecuciones de un paso, o `null` si son iguales. */
function primeraDiferencia(una: ResultadoDePaso, otra: ResultadoDePaso): string | null {
  if (una.senal !== otra.senal || una.codigoDeSalida !== otra.codigoDeSalida) {
    return una.senal === null && otra.senal === null
      ? `terminó con el código ${String(una.codigoDeSalida)} la primera vez y con el código ${String(otra.codigoDeSalida)} la segunda`
      : `la primera vez ${como(una)} y la segunda ${como(otra)}`;
  }
  const canales = [
    ['la salida', una.salida, otra.salida],
    ['los errores', una.errores, otra.errores],
  ] as const;
  for (const [canal, primero, segundo] of canales) {
    if (primero === segundo) continue;
    const [lineas, suyas] = [primero.split('\n'), segundo.split('\n')];
    let indice = 0;
    while (lineas[indice] === suyas[indice]) indice += 1;
    return `la línea ${String(indice + 1)} de ${canal} ${citarLinea(lineas[indice])} la primera vez y ${citarLinea(suyas[indice])} la segunda`;
  }
  return null;
}

export function juzgarEjemplo(ejecutado: Ejecutado): Veredicto {
  const { manifiesto, rondas, maquina, huella } = ejecutado;
  const [primera, segunda] = rondas;
  const total = manifiesto.pasos.length;
  if (primera.length !== total || segunda.length !== total) {
    return {
      bien: false,
      errores: [
        `el manifiesto tiene ${contarPasos(total)}, pero las ejecuciones han dado ${String(primera.length)} y ${String(segunda.length)}`,
      ],
    };
  }

  const errores: string[] = [];
  const pasos: ResultadoDePaso[] = [];
  manifiesto.pasos.forEach((paso, indice) => {
    const una = primera[indice];
    const otra = segunda[indice];
    if (una === undefined || otra === undefined) return;
    const cortado = una.cortado ?? otra.cortado;
    if (cortado !== null) {
      errores.push(`el paso «${paso.id}» se cortó porque ${porQueSeCorto(paso, cortado)}`);
      return;
    }
    const [limpia, otraLimpia] = sustituirDirecciones(
      limpiarEscrito(una, maquina),
      limpiarEscrito(otra, maquina),
    );
    const guardar = (ejecutada: PasoEjecutado, escrito: typeof limpia): ResultadoDePaso => ({
      id: paso.id,
      orden: paso.orden,
      codigoDeSalida: ejecutada.senal === null ? ejecutada.codigo : null,
      senal: ejecutada.senal,
      salida: escrito.salida,
      errores: escrito.errores,
    });
    const [guardado, comparado] = [guardar(una, limpia), guardar(otra, otraLimpia)];
    pasos.push(guardado);

    const [cumplePrimera, cumpleSegunda] = [cumple(paso.espera, guardado), cumple(paso.espera, comparado)];
    if (!cumplePrimera && !cumpleSegunda) {
      errores.push(
        `el paso «${paso.id}» no hace lo que dice el manifiesto: espera ${describirExpectativa(paso.espera)}, pero ${describirDesenlace(guardado)}`,
      );
    } else if (!cumplePrimera || !cumpleSegunda) {
      const [cuando, fallo] = cumplePrimera ? ['la segunda vez', comparado] : ['la primera vez', guardado];
      errores.push(
        `el paso «${paso.id}» hace lo que dice el manifiesto solo a veces: ${cuando} ${describirDesenlace(fallo)}`,
      );
    }
    const diferencia = manifiesto.determinista ? primeraDiferencia(guardado, comparado) : null;
    if (diferencia !== null) {
      errores.push(
        `el manifiesto dice que el ejemplo es determinista, pero el paso «${paso.id}» cambia de una ejecución a otra: ${diferencia}`,
      );
    }
    for (const delator of delatores(guardado, [maquina.usuario, maquina.nombre])) {
      errores.push(`el paso «${paso.id}» guardaría ${delator}`);
    }
  });

  if (errores.length > 0) return { bien: false, errores };
  return {
    bien: true,
    resultado: {
      id: manifiesto.id,
      huella: huella.valor,
      huellas: huella.fuentes,
      ejecutado: ejecutado.ejecutado,
      herramientas: ejecutado.herramientas,
      ...(manifiesto.determinista || ejecutado.estado === undefined ? {} : { estado: ejecutado.estado }),
      pasos,
    },
  };
}

const CITAS = /'[^']*'|"(?:[^"\\]|\\.)*"/gu;
const SEPARADORES = /&&|\|\||[;|\n()&]/u;
const ASIGNACION = /^[A-Za-z_]\w*=/u;
/** Palabras que preceden al programa sin serlo. */
const PREFIJOS = new Set(['time', 'exec', 'env', 'command', 'nohup']);

/** Los programas que lanza una orden de shell, para saber de cuáles hay que anotar la versión. */
export function programasDeUnaOrden(orden: string): readonly string[] {
  const programas: string[] = [];
  for (const trozo of orden.replace(CITAS, '""').split(SEPARADORES)) {
    const programa = trozo
      .trim()
      .split(/\s+/u)
      .find(
        (palabra) =>
          palabra !== '' && !ASIGNACION.test(palabra) && !PREFIJOS.has(palabra) && !palabra.startsWith('-'),
      );
    if (programa === undefined || programa.includes('/') || programas.includes(programa)) continue;
    programas.push(programa);
  }
  return programas;
}
