/** Lo que se lee en una escena de principio a fin, para revisarlo como texto y ver qué cambia. */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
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
  escena: Escenario<Configuracion, Estado, Accion>,
  pasosQueSeCopian: number,
): EscenaTranscrita<Estado> {
  const { titulo, invitacion, configuracion, comparar, prediccion, horizonte } = escena;
  const primera = contarHistoria(motor, configuracion, horizonte);
  const segunda = comparar === undefined ? null : contarHistoria(motor, comparar.configuracion, horizonte);
  const respuesta = (): string => {
    if (prediccion === undefined) return '';
    // La misma respuesta que da el sitio: si hacen falta todas las historias, las busca.
    const hallada = responderEscena(motor, escena);
    if (hallada?.clase !== 'respondida') throw new Error(`La escena «${titulo}» no tiene respuesta`);
    const opciones = prediccion.opciones.map(
      (opcion, indice) => `  ${indice === hallada.opcion ? '(x)' : '( )'} ${opcion}`,
    );
    return [prediccion.pregunta, ...opciones, '', hallada.explicacion].join('\n');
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
