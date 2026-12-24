/**
 * Cuándo el motor y los compiladores dicen lo mismo de un programa.
 *
 * - Si el motor dice que el programa termina, las cinco construcciones imprimen exactamente lo mismo
 *   que el motor y ningún detector protesta, salvo LeakSanitizer, que tiene que contar las mismas
 *   fugas: los mismos bloques y los mismos bytes.
 * - Si el motor se para por comportamiento indefinido, las construcciones sin optimizar imprimen al
 *   menos lo que el motor imprimió antes de pararse. Lo que venga después no cuenta: la norma no
 *   exige nada.
 * - Y el detector que vigila esa clase de error tiene que saltar en la misma línea. Se exige a Clang
 *   sin optimizar, que traduce cada operación tal como está escrita. A GCC solo se le exige en las
 *   liberaciones: su analizador simplifica expresiones antes de instrumentarlas, incluso con -O0, y
 *   `e - *p + *p` se queda en `e`, sin leer `*p`. Un aviso del compilador en esa línea (`-Woverflow`
 *   cuando pliega una multiplicación que desborda) cuenta como detección.
 * - MemorySanitizer solo protesta cuando un valor sin inicializar se usa: se imprime, se pasa a una
 *   función o se devuelve. Se le exige cuando la lectura que para el motor se imprime o se devuelve
 *   tal cual. Si lo que no tiene valor es un puntero y se sigue, UBSan mira antes si es nulo o está mal
 *   alineado, y con basura dentro puede saltar una de esas comprobaciones en la misma línea.
 * - Las construcciones optimizadas solo cuentan si el programa no tiene comportamiento indefinido:
 *   con él, el compilador puede cambiar también lo que pasa antes.
 */
import {
  esDelMonton,
  type Maquina,
  type MotivoIndefinido,
} from '#dominio/instrumentos/ins-texto-y-tiempo/maquina.ts';
import { sentenciaEn } from '#dominio/instrumentos/ins-texto-y-tiempo/programa.ts';
import type { ClaseDeInforme, Construccion, Fuga, Observacion } from './oraculo.ts';

export interface Resumen {
  readonly final: 'terminado' | 'indefinido' | 'indeterminado' | 'no-compila';
  readonly motivo: MotivoIndefinido | null;
  readonly salida: readonly string[];
  readonly linea: number | null;
  readonly fugas: Fuga;
  /** Dónde vivía el objeto implicado en el error, si lo hay. */
  readonly objetivo: 'automatico' | 'monton' | 'otro' | null;
  /** La sentencia que para al motor imprime o devuelve tal cual el valor que lee. */
  readonly directa: boolean;
  /** Y ese valor es el de un puntero sin valor que la sentencia sigue con `*`. */
  readonly sigue: boolean;
}

export function resumir(maquina: Maquina): Resumen {
  const final = maquina.final;
  const linea = maquina.columnas.at(-1)?.linea ?? null;
  const salida = maquina.salida;
  const sinFugas = { bytes: 0, bloques: 0 };
  if (final === null || final.clase === 'no-compila') {
    return {
      final: 'no-compila',
      motivo: null,
      salida,
      linea: null,
      fugas: sinFugas,
      objetivo: null,
      directa: false,
      sigue: false,
    };
  }
  if (final.clase === 'terminado') {
    const bloques = final.fugas.map((id) => maquina.objetos[id - 1]);
    const bytes = bloques.reduce((suma, objeto) => suma + (objeto?.bytes ?? 0), 0);
    const fugas = { bytes, bloques: bloques.length };
    return {
      final: 'terminado',
      motivo: null,
      salida,
      linea,
      fugas,
      objetivo: null,
      directa: false,
      sigue: false,
    };
  }
  const objeto = final.objeto === null ? undefined : maquina.objetos[final.objeto - 1];
  const objetivo =
    objeto === undefined
      ? null
      : objeto.duracion === 'automatica'
        ? 'automatico'
        : esDelMonton(objeto)
          ? 'monton'
          : 'otro';
  const sentencia = sentenciaEn(maquina.programa, final.sentencia);
  const valor =
    sentencia?.clase === 'impresion'
      ? sentencia.valor
      : sentencia?.clase === 'retorno'
        ? sentencia.valor
        : null;
  return {
    final: final.clase,
    motivo: final.clase === 'indefinido' ? final.motivo : null,
    salida,
    linea,
    fugas: sinFugas,
    objetivo,
    directa: valor?.clase === 'nombre' || valor?.clase === 'contenido',
    sigue: valor?.clase === 'contenido' && objeto?.tipo.endsWith('*') === true,
  };
}

export interface Veredicto {
  readonly acuerdan: boolean;
  /** Por qué no, si no acuerdan. */
  readonly desacuerdos: readonly string[];
  /** Construcciones cuyo detector ha visto el error que señala el motor. */
  readonly detectado: readonly Construccion[];
}

const lineasDe = (salida: string): readonly string[] => {
  const lineas = salida.split('\n');
  if (lineas.at(-1) === '') lineas.pop();
  return lineas;
};

const SIN_OPTIMIZAR: readonly Construccion[] = ['gcc-asan', 'clang-asan', 'clang-msan'];
const CON_LEAKSANITIZER: readonly Construccion[] = ['gcc-asan', 'clang-asan'];

interface Esperado {
  /** Los informes que señalan este error. */
  readonly validos: readonly ClaseDeInforme[];
  /** Los avisos del compilador que lo señalan en la misma línea. */
  readonly avisos: readonly string[];
  /** Las construcciones que tienen que señalarlo, en la línea donde se para el motor. */
  readonly obligatorio: readonly Construccion[];
}

/** Qué informes valen para cada motivo, y a qué construcciones se les exige. */
function esperado(resumen: Resumen): Esperado | null {
  const sinValor: Esperado = {
    validos: resumen.sigue ? ['uninit', 'null', 'otro'] : ['uninit'],
    avisos: [],
    obligatorio: resumen.directa ? ['clang-msan'] : [],
  };
  switch (resumen.motivo) {
    case 'desbordamiento':
      return {
        validos: ['overflow'],
        avisos: ['-Woverflow', '-Winteger-overflow'],
        obligatorio: ['clang-asan'],
      };
    case 'division-por-cero':
      return {
        validos: ['div-zero'],
        avisos: ['-Wdiv-by-zero', '-Wdivision-by-zero'],
        obligatorio: ['clang-asan'],
      };
    case 'cociente-irrepresentable':
      return { validos: ['div-overflow'], avisos: [], obligatorio: ['clang-asan'] };
    case 'indireccion-nula':
      return { validos: ['null', 'segv'], avisos: [], obligatorio: ['clang-asan'] };
    case 'liberacion-doble':
      return { validos: ['double-free'], avisos: [], obligatorio: ['gcc-asan', 'clang-asan'] };
    case 'liberacion-ajena':
      // GCC cambia por un nulo la dirección de una variable automática que una función devuelve,
      // y liberar un nulo no hace nada.
      return {
        validos: ['bad-free'],
        avisos: [],
        obligatorio: resumen.objetivo === 'automatico' ? ['clang-asan'] : ['gcc-asan', 'clang-asan'],
      };
    case 'indireccion-invalida':
      return resumen.objetivo === 'monton'
        ? { validos: ['heap-use-after-free'], avisos: [], obligatorio: ['clang-asan'] }
        : {
            validos: ['stack-use-after-return', 'stack-use-after-scope', 'null', 'segv'],
            avisos: [],
            obligatorio: ['clang-asan'],
          };
    case 'lectura-sin-valor':
      return sinValor;
    case 'lectura-fuera-de-vida':
    case 'miembro-fuera-de-vida':
    case 'destruccion-fuera-de-vida':
      return { validos: ['uninit'], avisos: [], obligatorio: [] };
    case 'puntero-colgante':
      // Copiar un puntero colgante no lo vigila ningún detector.
      return null;
    case null:
      return resumen.final === 'indeterminado' ? sinValor : null;
  }
}

export function comparar(resumen: Resumen, observaciones: readonly Observacion[]): Veredicto {
  const desacuerdos: string[] = [];
  const detectado: Construccion[] = [];
  for (const observacion of observaciones) {
    const { construccion } = observacion;
    if (observacion.errores !== null) {
      desacuerdos.push(`${construccion} no compila: ${observacion.errores.join(' | ')}`);
      continue;
    }
    const impresas = lineasDe(observacion.salida);
    if (resumen.final === 'terminado') {
      if (impresas.join('\n') !== resumen.salida.join('\n')) {
        desacuerdos.push(
          `${construccion} imprime ${JSON.stringify(impresas)} y el motor ${JSON.stringify(resumen.salida)}`,
        );
      }
      if (observacion.informe !== null) {
        desacuerdos.push(
          `${construccion} informa de ${observacion.informe} en la línea ${observacion.linea ?? '?'}`,
        );
      }
      if (CON_LEAKSANITIZER.includes(construccion)) {
        const fuga = observacion.fuga ?? { bytes: 0, bloques: 0 };
        if (fuga.bytes !== resumen.fugas.bytes || fuga.bloques !== resumen.fugas.bloques) {
          desacuerdos.push(
            `${construccion} ve ${fuga.bloques} fugas (${fuga.bytes} bytes) y el motor ${resumen.fugas.bloques} (${resumen.fugas.bytes} bytes)`,
          );
        }
      }
      const conFugas = CON_LEAKSANITIZER.includes(construccion) && resumen.fugas.bloques > 0;
      if (!conFugas && observacion.codigo !== 0) {
        desacuerdos.push(`${construccion} acaba con el código ${observacion.codigo ?? 'sin código'}`);
      }
      continue;
    }
    if (!SIN_OPTIMIZAR.includes(construccion)) continue;
    const previas = resumen.salida.join('\n');
    if (!`${impresas.join('\n')}\n`.startsWith(previas === '' ? '' : `${previas}\n`)) {
      desacuerdos.push(
        `${construccion} imprime ${JSON.stringify(impresas)} antes de parar y el motor ${JSON.stringify(resumen.salida)}`,
      );
    }
    const espera = esperado(resumen);
    const informa =
      espera !== null &&
      observacion.informe !== null &&
      espera.validos.includes(observacion.informe) &&
      (espera.obligatorio.length === 0 || observacion.linea === resumen.linea);
    const avisa =
      espera?.avisos.some((opcion) =>
        observacion.avisos.some(([linea, suya]) => suya === opcion && linea === resumen.linea),
      ) === true;
    const casa = informa || avisa;
    if (casa) detectado.push(construccion);
    else if (espera?.obligatorio.includes(construccion) === true) {
      desacuerdos.push(
        `${construccion} debía informar de ${espera.validos.join(' o ')} en la línea ${resumen.linea ?? '?'} y informa de ${observacion.informe ?? 'nada'} en la ${observacion.linea ?? '?'}`,
      );
    }
  }
  return { acuerdan: desacuerdos.length === 0, desacuerdos, detectado };
}
