/** El bucle de Euclides en marcha. Tres escenas, el suelo, los tres pasos y el bucle que cambia el lector. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { TOPE_DE_VUELTAS } from './bucle.ts';
import type { Estado, Puesta } from './estado.ts';
import type { Accion, Suceso } from './motor.ts';
import { motor } from './motor.ts';

const delCapitulo: Puesta = {
  a: 1071,
  b: 462,
  cuerpo: 'resto',
  guarda: 'b-distinto-de-cero',
  enElSuelo: false,
};

/** Cambia uno de los dos números por el que escribe el lector. */
export const ajustarNumero = (
  puesta: Puesta,
  cual: 'a' | 'b',
  escrito: string,
): Puesta | { readonly error: string } =>
  /^\d{1,4}$/u.test(escrito)
    ? { ...puesta, [cual]: Number(escrito) }
    : { error: 'Escribe un número de 1 a 4 cifras, sin signo ni decimales.' };

export const mesaDelBucle: Mesa<Puesta, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-invariante-en-marcha',
    titulo: 'Un bucle vigilado',
    resumen: 'El bucle de Euclides, con lo que promete y lo que pasa de verdad en cada vuelta.',
    representa: [
      'Cada vuelta hace lo que harían esas líneas de C con esos números.',
      'El invariante y la variante se comprueban después de cada vuelta, y la respuesta, al salir.',
    ],
    omite: [
      'Comprobar que el invariante aguanta con dos números no demuestra que aguante con todos. Eso lo hace el razonamiento del capítulo.',
      'Se dejan de mirar vueltas al llegar a cien, y los números que se escriben no pasan de 9999.',
    ],
    fuentes: [
      { recurso: 'dpv-2006-ch01', lugar: '§1.2.3' },
      { recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: 'pp. 577 y 578' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-suelo',
      titulo: 'Un suelo de 1071 por 462',
      invitacion:
        'Cubre el suelo vuelta a vuelta. En cada una se cortan los cuadrados más grandes que caben.',
      configuracion: { ...delCapitulo, enElSuelo: true },
      horizonte: TOPE_DE_VUELTAS,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'tres-vueltas',
      titulo: 'Los tres pasos, en cada vuelta',
      invitacion: 'Mira los tres pasos en cada vuelta. Después cambia los números o el cuerpo del bucle.',
      configuracion: delCapitulo,
      horizonte: TOPE_DE_VUELTAS,
      fotogramas: [0, 1, 3],
    },
    {
      id: 'tus-cambios',
      titulo: 'Tu bucle',
      invitacion: 'Cambia el cuerpo hasta que el invariante aguante siempre y el bucle no acabe.',
      configuracion: delCapitulo,
      horizonte: TOPE_DE_VUELTAS,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDelBucle);
