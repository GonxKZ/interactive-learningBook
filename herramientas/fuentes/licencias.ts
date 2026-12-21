/** El texto de licencia que se publica junto a cada familia del libro. */

export interface DatosDeLicencia {
  readonly familia: string;
  /** Nombre y versión de la fuente original: «Charis 7.000». */
  readonly origen: string;
  /** Nombres que la licencia original reserva. */
  readonly reservados: readonly string[];
  /** Texto íntegro de la licencia original. */
  readonly licencia: string;
}

const CORREO = /,?\s*[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu;

const enumerar = (nombres: readonly string[]): string => {
  const citados = nombres.map((nombre) => `«${nombre}»`);
  return citados.length <= 1
    ? citados.join('')
    : `${citados.slice(0, -1).join(', ')} y ${citados.at(-1) ?? ''}`;
};

/**
 * Una cabecera en español y, debajo, la licencia original. Las direcciones de correo se quitan porque
 * el repositorio es público y no las publica; el aviso de copyright completo sigue dentro de cada
 * archivo de letra, como permite la propia licencia.
 */
export function textoDeLicencia({ familia, origen, reservados, licencia }: DatosDeLicencia): string {
  const original = licencia.replace(/\r\n?/gu, '\n');
  const sinCorreos = original.replace(CORREO, '');
  const cabecera = [
    `${familia} es un recorte de ${origen} hecho para el libro Estratos: solo lleva los caracteres que el libro usa.`,
    'Se distribuye con la misma licencia, la SIL Open Font License 1.1, que se copia debajo.',
    ...(reservados.length > 0
      ? [
          `La licencia reserva ${reservados.length === 1 ? 'el nombre' : 'los nombres'} ${enumerar(reservados)}; ` +
            'por eso esta versión modificada se llama de otra manera.',
        ]
      : []),
    ...(sinCorreos === original
      ? []
      : [
          'El aviso de copyright original incluye la dirección de correo del autor. Aquí se omite; ' +
            'el aviso completo va dentro de cada archivo de letra, en el registro 0 de la tabla «name».',
        ]),
  ];
  return `${cabecera.join('\n')}\n\n${sinCorreos}`;
}
