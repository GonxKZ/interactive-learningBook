/** Lo que se lee en una escena de principio a fin, para revisarlo como texto y ver qué cambia. */
import type { Escenario, Final, Motor } from '#dominio/laboratorios/nucleo/motor.ts';

export interface HistoriaTranscrita<Estado> {
  readonly renglones: readonly string[];
  readonly final: Final<Estado>;
  readonly pasos: number;
}

export function contarHistoria<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  configuracion: Configuracion,
  horizonte: number,
): HistoriaTranscrita<Estado> {
  let estado = motor.iniciar(configuracion);
  const renglones: string[] = [];
  for (
    let accion = motor.siguiente(estado);
    accion !== null && renglones.length < horizonte;
    accion = motor.siguiente(estado)
  ) {
    const antes = motor.describir(accion, estado);
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    estado = despues;
    const contado = sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
    renglones.push(`${renglones.length + 1}. ${antes}\n   ${contado}`);
  }
  return {
    renglones,
    final: { estado, terminada: motor.siguiente(estado) === null },
    pasos: renglones.length,
  };
}

export interface EscenaTranscrita<Estado> {
  readonly historias: readonly [HistoriaTranscrita<Estado>, ...HistoriaTranscrita<Estado>[]];
  readonly texto: string;
}

/** Una escena con su pregunta contestada y sus historias. De cada historia se copian los primeros pasos. */
export function transcribir<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  {
    titulo,
    invitacion,
    configuracion,
    comparar,
    prediccion,
    horizonte,
  }: Escenario<Configuracion, Estado, Accion>,
  pasosQueSeCopian: number,
): EscenaTranscrita<Estado> {
  const primera = contarHistoria(motor, configuracion, horizonte);
  const segunda = comparar === undefined ? null : contarHistoria(motor, comparar.configuracion, horizonte);
  const respuesta = (): string => {
    if (prediccion === undefined) return '';
    const finales = [primera.final, segunda?.final ?? primera.final] as const;
    const [correcta, explicacion] =
      prediccion.segun === 'las-dos-historias'
        ? [prediccion.correcta(finales), prediccion.explicacion(finales)]
        : [prediccion.correcta([primera.final]), prediccion.explicacion([primera.final])];
    const opciones = prediccion.opciones.map(
      (opcion, indice) => `  ${indice === correcta ? '(x)' : '( )'} ${opcion}`,
    );
    return [prediccion.pregunta, ...opciones, '', explicacion].join('\n');
  };
  const copiar = (rotulo: string, { pasos, renglones }: HistoriaTranscrita<Estado>): string =>
    `${rotulo} (${pasos} pasos)\n${renglones.slice(0, pasosQueSeCopian).join('\n')}`;
  const partes = [
    titulo,
    invitacion,
    respuesta(),
    copiar(comparar?.rotulos[0] ?? 'Historia', primera),
    ...(segunda === null ? [] : [copiar(comparar?.rotulos[1] ?? '', segunda)]),
  ];
  return {
    historias: segunda === null ? [primera] : [primera, segunda],
    texto: `${partes.join('\n\n')}\n`,
  };
}
