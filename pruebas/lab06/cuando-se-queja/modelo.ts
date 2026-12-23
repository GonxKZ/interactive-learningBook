/** Lo que dice la mesa de cada caso, con el mismo formato con el que se guardan las medidas. */
import { motor } from '#dominio/laboratorios/lab06/cuando-se-queja/motor.ts';
import { mensajeDe } from '#dominio/laboratorios/lab06/cuando-se-queja/mensajes.ts';
import { textosQueSenala } from '#dominio/laboratorios/lab06/cuando-se-queja/reglas.ts';
import type { Caso } from './casos.ts';
import { programaDe } from '#dominio/laboratorios/lab06/cuando-se-queja/codigo.ts';
import type { QuejaMedida } from './medidas.ts';

/** Lo que se calcula de cada caso. El mensaje entero no: de él se guarda lo que dice y lo que ocupa. */
export interface SegunElModelo {
  readonly quejas: readonly Omit<QuejaMedida, 'entero'>[];
  readonly salida: string;
}

/** Los compiladores señalan la línea del archivo, y la mesa solo enseña de ella lo que importa. */
const lineasEnteras = (programa: string, textos: readonly string[]): string[] =>
  programa
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => textos.some((texto) => linea === texto || linea.includes(`${texto}.n`)));

export function segunElModelo({ lenguaje, configuracion }: Caso): SegunElModelo {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  const { quejas, salida } = estado.franjas[lenguaje];
  const programa = programaDe(lenguaje, configuracion, true);
  return {
    quejas: quejas.map((queja) => {
      const { texto, largo } = mensajeDe(lenguaje, configuracion, queja);
      return {
        momento: queja.momento,
        senala: lineasEnteras(programa, textosQueSenala(lenguaje, configuracion, queja)),
        mensaje: texto,
        largo,
      };
    }),
    salida: salida === null ? '' : `${salida.join('\n')}\n`,
  };
}
