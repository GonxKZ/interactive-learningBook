/**
 * Con qué se compila un archivo, sacado de la orden de un paso.
 *
 * Una orden suele compilar, ejecutar y quedarse con lo que interesa, todo seguido:
 * `gcc nota.c -o nota && ./nota 2>&1 | grep 'freed by'`. Lo que va detrás de compilar cuenta cómo acaba.
 */
import type { ManifiestoDeEjemplo, ResultadoDeEjemplo } from '#dominio/evidencia/evidencia.ts';
import { aparece, versionesEn } from '../comprobacion.ts';
import type { Pregunta } from './pregunta.ts';

export interface OrdenDeCompilar {
  readonly orden: string;
  readonly herramientas: readonly string[];
}

const COMPILADORES =
  /^(?:[\w.]+-)*(?:gcc|g\+\+|cc|c\+\+|clang|clang\+\+|rustc|javac|nvcc|tsc|as|nasm|llvm-mc)(?:-[\d.]+)?$/u;
/** Lo que no se compila se da a su intérprete. */
const INTERPRETES = /^(?:bash|dash|sh|python[\d.]*|node|java|ruby)$/u;
/** Lo que puede ir delante de una orden dentro de un bucle, un grupo o una condición. */
const DELANTE = /^(?:(?:do|then|else|time)\s+|[!({]\s*)+/u;

/** Las órdenes sueltas de una línea de terminal, sin lo que desvía su salida. */
function ordenesSueltas(linea: string): readonly string[] {
  const sueltas: string[] = [];
  let actual = '';
  let comillas = '';
  let desviando = false;
  const cerrar = (): void => {
    sueltas.push(actual.trim().replace(DELANTE, '').trim());
    actual = '';
    desviando = false;
  };
  for (const [signo] of linea.replace(/\s*\\\n\s*/gu, ' ').matchAll(/[<>]&|\\?[^]/gu)) {
    if (comillas !== '') {
      if (signo === comillas) comillas = '';
    } else if (signo === '"' || signo === "'") {
      comillas = signo;
    } else if (/^[;&|\n()]$/u.test(signo)) {
      cerrar();
      continue;
    } else if (/^[<>]/u.test(signo)) {
      desviando = true;
      actual = actual.replace(/\s\d$/u, '');
    }
    if (!desviando) actual += signo;
  }
  cerrar();
  return sueltas;
}

function preparaElPrograma(orden: string): boolean {
  // En un bucle de la terminal, `$nivel` cambia en cada vuelta: suelta, esa orden no se puede escribir.
  if (orden.includes('$')) return false;
  const palabras = orden.split(/\s+/u).filter((palabra) => !/^\w+=/u.test(palabra));
  const programa = palabras[0]?.replace(/^.*\//u, '') ?? '';
  return (
    COMPILADORES.test(programa) ||
    (INTERPRETES.test(programa) && !palabras.some((palabra) => /^-\w*[ce]$/u.test(palabra)))
  );
}

/** Si una orden usa el ejecutable que deja la otra: `valgrind ./nota` y `gcc nota.c -o nota`. */
function usaLoQueDeja(orden: string, compila: string): boolean {
  const ejecutable = /\s-o\s*(?<nombre>\S+)/u.exec(compila)?.groups?.['nombre'];
  return ejecutable !== undefined && aparece(ejecutable, orden);
}

/**
 * La orden con la que se compila el archivo. Si hay varias, la del paso por el que se pregunta o la que hizo
 * el ejecutable que ese paso usa, y si no, la primera. A una cabecera, que ninguna orden nombra, le toca una
 * de las del ejemplo.
 */
export function ordenDeCompilar(
  manifiesto: ManifiestoDeEjemplo,
  resultado: ResultadoDeEjemplo,
  archivo: string,
  preguntas: readonly Pregunta[],
): OrdenDeCompilar | null {
  const todas = manifiesto.pasos.flatMap(({ id, orden }) =>
    ordenesSueltas(orden)
      .filter(preparaElPrograma)
      .map((suelta) => ({ id, orden: suelta })),
  );
  const suyas = todas.filter(({ orden }) => aparece(archivo, orden));
  const candidatas = suyas.length > 0 ? suyas : todas;
  const preguntado =
    preguntas[0] === undefined ? null : (preguntas[0].pasos[0] ?? manifiesto.pasos.at(-1)?.id);
  const usa = manifiesto.pasos.find(({ id }) => id === preguntado)?.orden ?? '';
  const elegida =
    candidatas.find(({ id }) => id === preguntado) ??
    candidatas.find(({ orden }) => usaLoQueDeja(usa, orden)) ??
    candidatas[0];
  return elegida === undefined
    ? null
    : { orden: elegida.orden, herramientas: versionesEn(elegida.orden, resultado) };
}
