/** Lo que dice la mesa de cada caso, con el mismo formato con el que se guardan las medidas. */
import { motor } from '#dominio/laboratorios/lab06/cuando-se-queja/motor.ts';
import { mensajeDe } from '#dominio/laboratorios/lab06/cuando-se-queja/mensajes.ts';
import { textosQueSenala } from '#dominio/laboratorios/lab06/cuando-se-queja/reglas.ts';
import type { CASOS } from './casos.ts';
import { programaDe } from '#dominio/laboratorios/lab06/cuando-se-queja/codigo.ts';
import type { Medida } from './medidas.ts';

/** Lo que se calcula de cada caso. El mensaje entero no: de él se guarda lo que dice y lo que ocupa. */
export type SegunElModelo = Omit<Medida, 'entero'>;

/** Los compiladores señalan la línea del archivo, y la mesa solo enseña de ella lo que importa. */
const lineasEnteras = (programa: string, textos: readonly string[]): string[] =>
  programa
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => textos.some((texto) => linea === texto || linea.includes(`${texto}.n`)));

export function segunElModelo({ lenguaje, configuracion }: (typeof CASOS)[number]): SegunElModelo {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  const { queja, salida } = estado.franjas[lenguaje];
  if (queja === null) {
    return { momento: null, senala: [], mensaje: '', largo: 0, salida: `${salida?.join('\n') ?? ''}\n` };
  }
  const { texto, largo } = mensajeDe(lenguaje, configuracion, queja);
  return {
    momento: queja.momento,
    senala: lineasEnteras(programaDe(lenguaje, configuracion, true), [
      ...textosQueSenala(lenguaje, configuracion, queja),
    ]),
    mensaje: texto,
    largo,
    salida: '',
  };
}
