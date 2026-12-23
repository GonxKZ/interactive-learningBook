import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { CABEN, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const MARCOS = [
  'Los mismos en los dos lados',
  'Seis guardándolo y uno reutilizándolo',
  'Uno guardándolo y seis reutilizándolo',
  'Seis guardándolo y dos reutilizándolo',
] as const;

const maximos = (finales: readonly [Final<Estado>, Final<Estado>]): readonly [number, number] => [
  finales[0].estado.maximo,
  finales[1].estado.maximo,
];

export const mesaDeLaCola: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-llamada-de-cola-en-espacio-constante',
    titulo: 'Repetir sin que crezca la pila',
    resumen:
      'Ejecuta una función que se llama a sí misma y enseña la pila, guardando el marco de quien llama o reutilizándolo cuando ya no le queda nada por hacer.',
    representa: [
      'Que una llamada con algo pendiente necesita su marco hasta que vuelva.',
      'Que en una llamada de cola el marco de quien llama no se va a usar más.',
      'Que si se reutiliza, repetir con llamadas ocupa siempre lo mismo.',
    ],
    omite: [
      'Que quien reutiliza el marco tiene que calcular todos los argumentos nuevos antes de pisar los viejos.',
      `El tamaño de una pila de verdad. Aquí caben ${CABEN} marcos, y en un ordenador, muchos miles.`,
      'Que en los sistemas de Lisp los marcos pueden no estar en una pila. Scheme no dice dónde van.',
    ],
    fuentes: [
      { recurso: '05-2013-shinn-cowan-gleckler-r7rs-scheme-report', lugar: '§3.5, p. 11' },
      { recurso: '05-1993-steele-gabriel-hopl2-evolution-of-lisp', lugar: '§2.8, p. 33 y 34' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'con-algo-pendiente',
      titulo: 'Con una suma pendiente',
      invitacion:
        'Mira cuándo se hace la primera suma. Hasta entonces, cada marco guarda el número que le toca sumar.',
      configuracion: { programa: 'suma', n: 5, reutiliza: true },
      horizonte: 30,
      fotogramas: [0, 3, 6, 9, 11],
    },
    {
      id: 'sin-nada-pendiente',
      titulo: 'Sin nada pendiente',
      invitacion:
        'La suma viaja en un argumento, y al llamar ya está hecha. Compara lo que guarda la pila de la izquierda con lo que le hace falta.',
      configuracion: { programa: 'suma-y-sigue', n: 5, reutiliza: false },
      comparar: {
        rotulos: ['Guardando el marco', 'Reutilizándolo'],
        configuracion: { programa: 'suma-y-sigue', n: 5, reutiliza: true },
      },
      horizonte: 30,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos marcos llega a haber a la vez en cada lado?',
        opciones: MARCOS,
        correcta: (finales) => {
          const [guardando, reutilizando] = maximos(finales);
          if (guardando === reutilizando) return 0;
          if (guardando < reutilizando) return 2;
          return reutilizando === 1 ? 1 : 3;
        },
        explicacion: (finales) => {
          const [guardando, reutilizando] = maximos(finales);
          return `Llega a haber ${guardando} y ${reutilizando}. Cada marco de la izquierda espera un resultado y lo devuelve sin tocarlo. A la derecha no se guarda ninguno de esos, y sale el mismo ${String(finales[1].estado.devuelto)}.`;
        },
      },
      fotogramas: [0, 3, 6, 11],
    },
    {
      id: 'dos-que-se-llaman',
      titulo: 'Dos funciones que se turnan',
      invitacion:
        '`par?` llama a `impar?` e `impar?` llama a `par?`. Prueba con el 30, y luego haz que guarde todos los marcos.',
      configuracion: { programa: 'par-o-impar', n: 9, reutiliza: true },
      horizonte: 40,
      fotogramas: [0, 1, 9, 10],
    },
  ],
};

export default registrar(mesaDeLaCola);
