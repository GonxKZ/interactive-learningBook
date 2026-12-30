import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { motor, paradasDe, resumesDe } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'ins-estados-de-una-corutina',
  titulo: 'Quién corre en cada momento',
  resumen:
    'Una corutina que se para y sigue, quién tiene el control mientras tanto y lo que contesta cada una de las tres preguntas de `co_await`.',
  representa: [
    'Las tres preguntas de `co_await` y su orden, también en la parada del principio y en la del final.',
    'A quién va el control según lo que devuelva `await_suspend`: nada, un `bool` o el mango de otra corutina.',
    'Un dato que llega antes de pedirlo, mientras se lo espera o entre una pregunta y la siguiente.',
    'Llamar a `resume` antes de tiempo o cuando ya ha acabado, y destruir el marco a medias.',
  ],
  omite: [
    'Los hilos. Los datos llegan de fuera, y todo lo demás corre en uno solo. Si quien trae el dato fuera otro hilo y llamara a `resume`, la corutina seguiría en él.',
    'El cuidado que hace falta con dos hilos para que apuntarse y volver a mirar no se crucen con la llegada del dato.',
    'Que al pasar de una corutina a otra la pila no crezca. Depende del compilador y de cuánto se le pida que optimice.',
    'El resto de lo que hay en el marco, que está en su lámina.',
  ],
  fuentes: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.2.4, párr. 5' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.5.4, párr. 5' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§17.12.4.6, párr. 2' },
  ],
};

const LEE: Configuracion = { cuerpo: 'espera', seParaAlEmpezar: true, devuelve: 'void' };

export const insEstadosDeUnaCorutina: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: [
    {
      id: 'dos-numeros',
      titulo: 'Da dos números',
      invitacion:
        '`da` entrega un número y se para. La línea de arriba está siempre en el carril de quien corre, y baja y sube con cada llamada.',
      configuracion: { cuerpo: 'da', seParaAlEmpezar: true, devuelve: 'void' },
      horizonte: 12,
      fotogramas: [0, 4, 9],
      prediccion: {
        pregunta: '¿Cuántas veces hay que llamar a `resume` para que `da` llegue al final?',
        opciones: ['Una', 'Dos', 'Tres', 'Cuatro'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => resumesDe(estado) - 1,
        explicacion: ([{ estado }]) =>
          `Se para ${paradasDe(estado)} veces, y de la última ya no sale. La primera es antes de dar nada, así que con un \`resume\` por número no basta.`,
      },
    },
    {
      id: 'dos-datos',
      titulo: 'Espera dos datos',
      invitacion:
        '`lee` pide dos datos que llegan de fuera. Haz que lleguen cuando quieras, también antes de que los pida, y cuenta las paradas.',
      configuracion: LEE,
      horizonte: 24,
      fotogramas: [0, 5, 14],
    },
    {
      id: 'a-otra',
      titulo: 'Le cede el sitio a otra',
      invitacion:
        'En la primera, `await_suspend` no devuelve nada. En la segunda devuelve el mango de `otra`. Mira a quién va el control cada vez que `lee` se para.',
      configuracion: { ...LEE, seParaAlEmpezar: false },
      comparar: {
        rotulos: ['Sin devolver nada', 'Con el mango de otra'],
        configuracion: { ...LEE, seParaAlEmpezar: false, devuelve: 'mango' },
      },
      horizonte: 24,
      fotogramas: [0, 4, 14],
    },
  ],
};

export default registrar(insEstadosDeUnaCorutina);
