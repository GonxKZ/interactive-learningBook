/** `ins-predictores-en-carrera`: cinco predictores apuestan a la vez sobre los mismos saltos. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { comoLeVa, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { BITS_DE_HISTORIA } from './predictores.ts';
import { delTexto, SI_SON_DISTINTOS } from './tiras.ts';

const ELIGE = {
  ninguno: 'Ninguno de los dos',
  gshare: 'Solo gshare',
  perceptron: 'Solo el perceptrón',
  ambos: 'Los dos',
} as const;

function quienAprende(gshare: boolean, perceptron: boolean): number {
  const respuesta = gshare ? (perceptron ? 'ambos' : 'gshare') : perceptron ? 'perceptron' : 'ninguno';
  return Object.values(ELIGE).indexOf(ELIGE[respuesta]);
}

export const mesaDePredictores: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-predictores-en-carrera',
    titulo: 'Cinco predictores en carrera',
    resumen:
      'La misma tira de saltos pasa por cinco predictores, y se ve qué recuerda cada uno y cuándo deja de fallar.',
    representa: [
      'Que un predictor apuesta con lo que recuerda y corrige sus recuerdos cuando se sabe el resultado.',
      'Que gshare y el perceptrón usan los últimos resultados de todos los saltos, y los otros tres no.',
      'Que un perceptrón no puede aprender una regla que dependa de si dos resultados son distintos.',
    ],
    omite: [
      `Los tamaños. Aquí la historia tiene ${String(BITS_DE_HISTORIA)} resultados y las tablas no se llenan. Un procesador usa cientos de resultados y miles de entradas.`,
      'Los choques. Las direcciones están elegidas para que dos saltos no compartan entrada.',
      'El retraso. Aquí se corrige antes de la apuesta siguiente, y en un núcleo de verdad ya se han hecho varias.',
    ],
    fuentes: [
      { recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar: 'pp. 19, 24 a 27, 40 y 62 a 64' },
      { recurso: 'danluu-2017-branch-prediction', lugar: '«One-bit», «Two-bit» y «gshare»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'solo-si-son-distintos',
      titulo: 'Se toma si los dos anteriores son distintos',
      invitacion:
        'A y B van al azar. C se toma cuando uno de los dos se ha tomado y el otro no. Mira quién deja de fallar C, y qué les pasa a los pesos del perceptrón.',
      configuracion: { tira: SI_SON_DISTINTOS, saltosPorPaso: 3, total: SI_SON_DISTINTOS.length },
      horizonte: 80,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Quién acaba acertando siempre el salto C, gshare o el perceptrón?',
        opciones: [ELIGE.ninguno, ELIGE.gshare, ELIGE.perceptron, ELIGE.ambos],
        correcta: ([{ estado }]) =>
          quienAprende(
            comoLeVa(estado, 'gshare', 'C').fallos === 0,
            comoLeVa(estado, 'perceptron', 'C').fallos === 0,
          ),
        explicacion: ([{ estado }]) => {
          const pesos = comoLeVa(estado, 'perceptron', 'C');
          const tabla = comoLeVa(estado, 'gshare', 'C');
          return `En los últimos ${String(tabla.de)} saltos C, gshare falla ${String(tabla.fallos)} y el perceptrón, ${String(pesos.fallos)}. Gshare tiene un contador para cada combinación de A y B, y le basta con aprenderlas. El perceptrón le da a cada resultado un peso fijo, y aquí el mismo resultado de A unas veces cuenta a favor y otras en contra.`;
        },
      },
      fotogramas: [1, 10, 80],
    },
    {
      id: 'bucle-de-cuatro',
      titulo: 'Un bucle de cuatro vueltas',
      invitacion:
        'El salto se toma tres veces y la cuarta no. Fíjate en qué recuerda cada predictor justo antes de la salida.',
      configuracion: { tira: delTexto('SSSN'), saltosPorPaso: 1, total: 48 },
      horizonte: 48,
      fotogramas: [4, 12, 48],
    },
    {
      id: 'tu-tira',
      titulo: 'Tu tira de ocho saltos',
      invitacion:
        'Cambia los saltos de la tira y déjala repetirse. En cada paso da una vuelta entera. Busca una que gshare acierte siempre y el contador de dos bits falle a menudo.',
      configuracion: { tira: delTexto('SSSSSSSN'), saltosPorPaso: 8, total: 160 },
      horizonte: 20,
      fotogramas: [1, 3, 20],
    },
  ],
};

export default registrar(mesaDePredictores);
