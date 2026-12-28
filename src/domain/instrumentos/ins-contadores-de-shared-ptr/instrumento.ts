import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { perdida } from './cuentas.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const alFinal = ({ estado: { devueltos } }: Final<Estado>): number => devueltos.at(-1) ?? 0;
const quienMuere = ({ estado: { nodos } }: Final<Estado>): readonly string[] =>
  nodos.filter(({ vive }) => !vive).map(({ id }) => id);

export const mesaDeContadores: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-contadores-de-shared-ptr',
    titulo: 'Los dos contadores',
    resumen:
      'Unos punteros que comparten un objeto. Se copian y se sueltan, y se ve cómo cambian los dos contadores del bloque, cuándo muere el objeto y cuándo se devuelve la memoria.',
    representa: [
      'Los dos contadores del bloque de control, tal como los lleva la biblioteca de GCC.',
      'Qué memoria se devuelve en cada momento, con `make_shared` y con `new`.',
      'Dos nodos que se tienen el uno al otro, y lo que cambia si uno solo mira.',
    ],
    omite: [
      'Los hilos. Aquí cada copia va detrás de la anterior, y los contadores no tienen que ser atómicos.',
      'El eliminador y el asignador propios, que también se guardan en el bloque.',
      'La dirección del objeto que lleva cada `shared_ptr` además de la del bloque.',
    ],
    fuentes: [
      { recurso: NORMA, lugar: '§20.3.2.2 y §20.3.2.3' },
      { recurso: '07-paper-2003-dimov-n1450-shared-weak-ptr', lugar: '«II» y «III»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cuando-se-devuelve',
      titulo: 'Mil bytes y alguien que mira',
      invitacion:
        'La textura ocupa mil bytes, `p` es su dueño y `w` solo la mira. Suelta primero uno y después el otro, y fíjate en qué memoria se devuelve cada vez.',
      configuracion: { montaje: 'una', pedida: 'junta', vuelta: 'dueno' },
      preparacion: [{ tipo: 'copiar', desde: 'p', a: 'w' }],
      comparar: {
        rotulos: ['Con `make_shared`', 'Con `new`'],
        configuracion: { montaje: 'una', pedida: 'aparte', vuelta: 'dueno' },
      },
      horizonte: 4,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Con cuál se devuelven más bytes cuando `w` deja de mirar?',
        opciones: [
          'Con las dos, los mismos',
          'Con `make_shared`',
          'Con `new`',
          'Con ninguna, ya estaba todo devuelto',
        ],
        correcta: ([junta, aparte]) => {
          const [con, sin] = [alFinal(junta), alFinal(aparte)];
          if (con === 0 && sin === 0) return 3;
          return con === sin ? 0 : con > sin ? 1 : 2;
        },
        explicacion: ([junta, aparte]) =>
          `Con \`make_shared\` se devuelven ${alFinal(junta)}, porque el objeto y el bloque van en la misma petición y no se puede devolver un trozo. Con \`new\` se devuelven ${alFinal(aparte)}, los del bloque, y los de la textura se habían devuelto al morir ella.`,
      },
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'dos-que-se-tienen',
      titulo: 'Dos que se tienen el uno al otro',
      invitacion:
        'El nodo `a` es dueño de `b`. En una historia `b` solo mira a `a`, y en la otra también es dueño suyo. Suelta las dos variables y mira qué contador se queda sin llegar a cero. Prueba también a soltar antes uno de los dos miembros.',
      configuracion: { montaje: 'ciclo', pedida: 'junta', vuelta: 'observador' },
      comparar: {
        rotulos: ['`b` solo mira', 'Los dos son dueños'],
        configuracion: { montaje: 'ciclo', pedida: 'junta', vuelta: 'dueno' },
      },
      horizonte: 6,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Quién muere al irse las dos variables, si `b` solo mira a `a`?',
        opciones: ['Los dos', 'Solo `a`', 'Solo `b`', 'Ninguno'],
        correcta: ([mira]) => {
          const muertos = quienMuere(mira);
          if (muertos.length !== 1) return muertos.length === 0 ? 3 : 0;
          return muertos[0] === 'a' ? 1 : 2;
        },
        explicacion: ([mira, fuerte]) =>
          `${quienMuere(mira).length === 2 ? 'Los dos' : 'No todos'}. A \`a\` ya no la tiene nadie, y al morir suelta a \`b\`. Cuando los dos son dueños no muere ninguno, y se quedan ${perdida(fuerte.estado)} bytes a los que ya no lleva ninguna variable.`,
      },
      fotogramas: [0, 1, 2, 4, 6],
    },
    {
      id: 'a-tu-manera',
      titulo: 'Preguntar sin quedarse',
      invitacion:
        'Copia `p` en `q` y en `w`, y pregunta con `w` antes y después de que muera la textura. Consigue también que muera y que su memoria siga pedida.',
      configuracion: { montaje: 'una', pedida: 'junta', vuelta: 'dueno' },
      horizonte: 6,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDeContadores);
