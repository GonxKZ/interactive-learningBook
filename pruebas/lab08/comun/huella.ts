/**
 * La huella de una traza: un número de 32 bits que cambia si cambia un acceso, su orden o un resultado.
 *
 * Guardar en el repositorio los millones de accesos de un contraste no tendría sentido. Se guarda la
 * huella de cada caso, sacada de lo que grabó lackey, y la CI la compara con la del motor.
 */
export interface AccesoRelativo {
  readonly tipo: 'lectura' | 'escritura';
  /** Bytes desde el principio de la estructura. */
  readonly desplazamiento: number;
  readonly bytes: number;
}

export interface OperacionObservada {
  readonly accesos: readonly AccesoRelativo[];
  /** Lo que devolvió la operación, como texto. */
  readonly resultado: string;
}

export const escribirOperacion = ({ accesos, resultado }: OperacionObservada): string =>
  `${accesos.map(({ tipo, desplazamiento, bytes }) => `${tipo === 'lectura' ? 'L' : 'E'}${desplazamiento.toString(16)},${bytes}`).join(' ')} = ${resultado}`;

/** FNV-1a de 32 bits. */
export function huellaDeTexto(texto: string): string {
  let valor = 0x81_1c_9d_c5;
  for (const letra of texto) valor = Math.imul(valor ^ (letra.codePointAt(0) ?? 0), 0x01_00_01_93);
  return (valor >>> 0).toString(16).padStart(8, '0');
}

export const huella = (operaciones: readonly OperacionObservada[]): string =>
  huellaDeTexto(operaciones.map(escribirOperacion).join('\n'));

export interface Diferencia {
  readonly caso: number;
  readonly operacion: number;
  readonly motor: string;
  readonly programa: string;
}

/** La primera operación de cada caso en la que el motor y el programa no hacen lo mismo. */
export function diferencias(
  motor: readonly (readonly OperacionObservada[])[],
  programa: readonly (readonly OperacionObservada[])[],
): readonly Diferencia[] {
  return motor.flatMap((suyas, caso) => {
    const otras = programa[caso] ?? [];
    const operacion = suyas.findIndex((una, orden) => {
      const otra = otras[orden];
      return otra === undefined || escribirOperacion(una) !== escribirOperacion(otra);
    });
    const [una, otra] = [suyas[operacion], otras[operacion]];
    if (una === undefined) return [];
    return [
      {
        caso,
        operacion,
        motor: escribirOperacion(una),
        programa: otra === undefined ? 'nada' : escribirOperacion(otra),
      },
    ];
  });
}
