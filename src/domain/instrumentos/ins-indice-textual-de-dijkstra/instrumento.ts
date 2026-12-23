import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { lasMasRepetidas, motor, sinContarEn } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const carta = { recurso: '05-1968-dijkstra-ewd215-go-to-considered-harmful-transcription', lugar: 'EWD215' };

const VECES = ['Una en los dos', 'Una y cuatro', 'Una y cinco', 'Cinco en los dos'] as const;
const FALTAN = [
  'Nunca, y por eso se puede preguntar ahí',
  'Siempre falta una',
  'Unas veces no falta nadie y otras falta una',
  'Unas veces falta una y otras faltan dos',
] as const;

export const mesaDeLasCoordenadas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-indice-textual-de-dijkstra',
    titulo: 'Decir por dónde va un programa',
    resumen:
      'Ejecuta un programa que cuenta a la gente que entra en una habitación y enseña con qué coordenadas se puede decir por dónde va, con repeticiones y con saltos.',
    representa: [
      'Los índices textuales y los dinámicos de Dijkstra, uno por cada procedimiento y cada repetición en los que se está.',
      'Que con repeticiones y procedimientos las coordenadas no se repiten y van siempre hacia delante.',
      'Que con saltos varios momentos comparten las mismas.',
    ],
    omite: [
      'Dijkstra habla de puntos entre dos acciones. Aquí cada momento es el de antes de ejecutar una línea.',
      'Una repetición escrita con dos saltos se entiende igual de bien que la otra. El programa enredado está hecho para que no se entienda.',
      'En la habitación caben seis personas.',
    ],
    fuentes: [carta],
  },
  motor,
  escenarios: [
    {
      id: 'una-repeticion',
      titulo: 'Un sitio y una vuelta',
      invitacion:
        'Con la línea no basta, porque se pasa por ella varias veces. Mira qué segundo número aparece al entrar en la repetición, y dónde deja `n` de decir la verdad.',
      configuracion: { programa: 'una-puerta', personas: 3 },
      horizonte: 40,
      fotogramas: [0, 3, 6, 11],
    },
    {
      id: 'lo-mismo-con-saltos',
      titulo: 'Lo mismo con saltos',
      invitacion:
        'Los dos programas hacen lo mismo en el mismo orden. En el de la derecha no hay ninguna repetición, solo saltos. Cuenta los momentos que tienen las mismas coordenadas.',
      configuracion: { programa: 'una-puerta', personas: 4 },
      comparar: {
        rotulos: ['Con una repetición', 'Con saltos'],
        configuracion: { programa: 'con-saltos', personas: 4 },
      },
      horizonte: 40,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos momentos llegan a tener las mismas coordenadas en cada programa?',
        opciones: VECES,
        correcta: ([repite, salta]) => {
          const [uno, otro] = [lasMasRepetidas(repite.estado), lasMasRepetidas(salta.estado)];
          return uno > 1 ? 3 : otro === 1 ? 0 : otro === 4 ? 1 : 2;
        },
        explicacion: ([repite, salta]) =>
          `A la izquierda, ${lasMasRepetidas(repite.estado)}. A la derecha, ${lasMasRepetidas(salta.estado)}, los de la línea 2, que se ejecuta una vez por persona y otra para ver que no queda nadie. Sin la vuelta, solo queda decir la línea.`,
      },
      fotogramas: [0, 4, 8, 12],
    },
    {
      id: 'desde-un-procedimiento',
      titulo: 'Dentro de una llamada',
      invitacion:
        'A `abre` se la llama dos veces. Para saber en cuál de las dos está el programa hace falta también la línea desde la que se ha llamado.',
      configuracion: { programa: 'dos-autobuses', personas: 4 },
      horizonte: 60,
      fotogramas: [0, 3, 12, 15],
    },
    {
      id: 'saltos-que-se-cruzan',
      titulo: 'Cuando la línea no dice nada',
      invitacion:
        'Aquí hay tres sitios desde los que se vuelve atrás. Párate cada vez que llegue a la línea 2 y compara la gente que hay dentro con `n`.',
      configuracion: { programa: 'enredada', personas: 5 },
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Falta alguien por contar cuando se llega a la línea 2?',
        opciones: FALTAN,
        correcta: ([{ estado }]) => {
          const faltan = sinContarEn(estado, 2).join(' ');
          return faltan === '0' ? 0 : faltan === '1' ? 1 : faltan === '0 1' ? 2 : 3;
        },
        explicacion: ([{ estado }]) =>
          `Unas veces faltan ${sinContarEn(estado, 2).join(' y otras ')}. A la línea 2 se llega desde la 7, con todos contados, y desde la 4, con uno sin contar. Saber que el programa está ahí no dice lo que vale \`n\`.`,
      },
      fotogramas: [0, 4, 8, 16],
    },
  ],
};

export default registrar(mesaDeLasCoordenadas);
