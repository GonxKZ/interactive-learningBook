import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Operacion } from './bolsas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const liskov = (lugar: string) => ({ recurso: '05-1994-liskov-wing-behavioral-notion-of-subtyping', lugar });

const mete = (numero: number): Operacion => ({ tipo: 'mete', numero });
const SACA: Operacion = { tipo: 'saca' };

const CUAL = [
  'En ninguna',
  'Con quien esperaba una bolsa',
  'Con quien esperaba una pila',
  'En las dos',
] as const;
const CUANDO = ['No falla nada', 'Al meter el 7 por segunda vez', 'Al sacar', 'Al meter el primero'] as const;

export const mesaDeLaSustitucion: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-sustitucion-de-liskov',
    titulo: 'Dar una cosa por otra',
    resumen:
      'Un programa espera una bolsa o una pila y se le da otra cosa con los mismos métodos. Después de cada operación se mira si sigue siendo verdad todo lo que prometía el tipo que esperaba.',
    representa: [
      'Que un subtipo tiene que cumplir todo lo que se puede demostrar del tipo de arriba.',
      'Que la misma cola puede valer en lugar de una bolsa y no en lugar de una pila.',
      'Que también cuentan las promesas sobre el paso del tiempo, como que el tope no cambie.',
    ],
    omite: [
      'Se prueba una historia. Encontrar un fallo demuestra que no es un subtipo, y no encontrarlo no demuestra que lo sea.',
      'En el artículo, los dos tipos pueden llamar de otra manera a sus métodos. Aquí se llaman igual.',
      'El objeto lo usa una sola persona. Con varias a la vez hay más cosas que se pueden romper.',
    ],
    fuentes: [liskov('pp. 1811 a 1814 y 1833')],
  },
  motor,
  escenarios: [
    {
      id: 'una-cola-en-dos-sitios',
      titulo: 'La misma cola en dos programas',
      invitacion:
        'A la izquierda, el programa se escribió pensando en una bolsa, que promete dar uno cualquiera. A la derecha, en una pila. Los dos reciben una cola y hacen lo mismo con ella.',
      configuracion: { tipo: 'bolsa', candidato: 'cola', guion: [mete(4), mete(7), SACA, SACA] },
      comparar: {
        rotulos: ['Esperaba una bolsa', 'Esperaba una pila'],
        configuracion: { tipo: 'pila', candidato: 'cola', guion: [mete(4), mete(7), SACA, SACA] },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál de los dos programas deja de ser verdad algo?',
        opciones: CUAL,
        correcta: ([bolsa, pila]) =>
          (bolsa.estado.rota === null ? 0 : 1) + (pila.estado.rota === null ? 0 : 2),
        explicacion: ([bolsa, pila]) =>
          `La bolsa recibe ${bolsa.estado.hechas.length} operaciones y ${bolsa.estado.rota === null ? 'todo sigue valiendo' : 'algo falla'}. En la pila se para en la ${pila.estado.hechas.length}.ª, porque sale el primero y se esperaba el último. La cola es la misma. Cambia lo que se había prometido.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'una-pila-por-una-bolsa',
      titulo: 'Una pila donde se pedía una bolsa',
      invitacion:
        'La bolsa no dice cuál sale al sacar. La pila siempre da el último, que es una de las maneras de cumplirlo. Pide más cosas y prueba a romper una promesa.',
      configuracion: {
        tipo: 'bolsa',
        candidato: 'pila',
        guion: [mete(4), mete(7), mete(7), SACA, SACA, SACA],
      },
      horizonte: 12,
      fotogramas: [0, 3, 4, 6],
    },
    {
      id: 'sin-repetidos',
      titulo: 'Un conjunto donde se pedía una bolsa',
      invitacion:
        'El conjunto tiene los mismos métodos con los mismos tipos, y no guarda dos veces el mismo número. Quien lo recibe cree que es una bolsa.',
      configuracion: { tipo: 'bolsa', candidato: 'conjunto', guion: [mete(4), mete(7), mete(7), SACA] },
      horizonte: 8,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En qué momento deja de ser verdad algo de lo que promete la bolsa?',
        opciones: CUANDO,
        correcta: ([{ estado }]) =>
          estado.rota === null
            ? 0
            : estado.hechas.at(-1)?.operacion.tipo === 'saca'
              ? 2
              : estado.hechas.length === 1
                ? 3
                : 1,
        explicacion: ([{ estado }]) =>
          `Después de meter ${estado.hechas.length} números hay ${estado.objeto.dentro.length} dentro. Un programa que los cuente al meterlos y saque otros tantos se quedará sin ninguno antes de acabar.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'la-que-se-ensancha',
      titulo: 'Una bolsa que se ensancha',
      invitacion:
        'Parece mejor que la de verdad, porque le cabe más. Mira qué promesa se rompe cuando se llena, y piensa quién podía estar contando con ella.',
      configuracion: { tipo: 'bolsa', candidato: 'creciente', guion: [mete(4), mete(7), mete(1), mete(8)] },
      horizonte: 8,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDeLaSustitucion);
