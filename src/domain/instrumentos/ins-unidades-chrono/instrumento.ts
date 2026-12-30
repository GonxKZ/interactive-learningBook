import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { loQueSale, sePasaSola } from './reglas.ts';
import { conUnidad } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

/** Cuál de «en las dos», «solo en la primera», «solo en la segunda» y «en ninguna» es verdad. */
function enCual(finales: readonly [Final<Estado>, Final<Estado>], pasa: (estado: Estado) => boolean): number {
  const [una, otra] = finales.map(({ estado }) => pasa(estado));
  if (una === true) return otra === true ? 0 : 1;
  return otra === true ? 2 : 3;
}

const sale = (manera: 'cast' | 'floor', estado: Estado): string =>
  conUnidad(loQueSale(manera, estado) ?? 0, estado.a);

export const mesaDeUnidades: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-unidades-chrono',
    titulo: 'De una unidad a otra',
    resumen:
      'Un tiempo y seis líneas que lo pasan a otra unidad. Se pone sobre una regla que tiene una raya por unidad, y se ve cuáles compilan, cuál guarda los decimales y a qué raya va cada una de las demás.',
    representa: [
      'Cuándo se convierte sola una duración en otra, con cuentas enteras y con decimales.',
      'Hacia dónde van `duration_cast`, `floor`, `round` y `ceil`, también con tiempos negativos.',
      'Que lo que decide si compila son los tipos, y no el número.',
    ],
    omite: [
      'Las cuentas que no caben. En `milliseconds` caben casi 300 millones de años.',
      'Los nanosegundos y los días, que siguen las mismas reglas.',
      'Las cifras que pierde un `double` cuando la cuenta es muy larga.',
    ],
    fuentes: [{ recurso: NORMA, lugar: '§29.5.2, párr. 3, y §29.5.8' }],
  },
  motor,
  escenarios: [
    {
      id: 'solo-los-tipos',
      titulo: 'Dos segundos justos',
      invitacion:
        'Es el mismo tiempo escrito en dos unidades, y en cada historia se quiere pasar a la otra. Prueba las seis líneas en las dos.',
      configuracion: { cuenta: 2000, de: 'ms', a: 's' },
      comparar: {
        rotulos: ['2000 ms a segundos', '2 s a milisegundos'],
        configuracion: { cuenta: 2, de: 's', a: 'ms' },
      },
      horizonte: 6,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál de las dos compila la primera línea?',
        opciones: [
          'En las dos',
          'Solo de milisegundos a segundos',
          'Solo de segundos a milisegundos',
          'En ninguna',
        ],
        correcta: (finales) => enCual(finales, sePasaSola),
        explicacion: ([aSegundos, aMilisegundos]) =>
          `Salen ${conUnidad(loQueSale('cast', aSegundos.estado) ?? 0, 's')} justos, y aun así ${sePasaSola(aSegundos.estado) ? 'compila' : 'no compila'}. El compilador solo ve los dos tipos, y con otros milisegundos se perdería algo. Al revés ${sePasaSola(aMilisegundos.estado) ? 'compila' : 'no compila'}, porque cualquier número de segundos es un número entero de milisegundos.`,
      },
      fotogramas: [0, 1, 2, 4, 6],
    },
    {
      id: 'con-signo',
      titulo: 'Hacia dónde se corta',
      invitacion:
        'Segundo y medio, y segundo y medio hacia atrás. Los dos caen a la mitad entre dos rayas. Mira a cuál va cada línea.',
      configuracion: { cuenta: 1500, de: 'ms', a: 's' },
      comparar: {
        rotulos: ['1500 ms', '−1500 ms'],
        configuracion: { cuenta: -1500, de: 'ms', a: 's' },
      },
      horizonte: 6,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Con cuál dan distinto `duration_cast` y `floor`?',
        opciones: ['Con los dos', 'Solo con 1500 ms', 'Solo con −1500 ms', 'Con ninguno'],
        correcta: (finales) =>
          enCual(finales, (estado) => loQueSale('cast', estado) !== loQueSale('floor', estado)),
        explicacion: ([positivo, negativo]) =>
          `Con el positivo las dos dan ${sale('floor', positivo.estado)}. Con el negativo, \`duration_cast\` da ${sale('cast', negativo.estado)}, porque va hacia el cero, y \`floor\` da ${sale('floor', negativo.estado)}, porque va siempre hacia abajo.`,
      },
      fotogramas: [0, 2, 3, 4, 5, 6],
    },
    {
      id: 'tu-tiempo',
      titulo: 'Elige el tiempo',
      invitacion:
        'Cambia el número y las dos unidades. Busca uno que caiga a la mitad entre dos rayas y mira a cuál lo lleva `round`. Después cámbiale el signo.',
      configuracion: { cuenta: 150, de: 's', a: 'min' },
      horizonte: 6,
      fotogramas: [0, 1, 2, 3, 5, 6],
    },
  ],
};

export default registrar(mesaDeUnidades);
