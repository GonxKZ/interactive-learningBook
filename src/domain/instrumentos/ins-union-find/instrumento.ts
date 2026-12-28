import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { jefeDe, profundidadDe } from './conjuntos.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const unir = (uno: number, otro: number): Accion => ({ tipo: 'unir', uno, otro });
const buscar = (quien: number): Accion => ({ tipo: 'buscar', quien });

const SIETE = 7;
/** El 0 con cada uno de los demás, que es como sale la cadena más larga. */
const EL_PRIMERO_CON_TODOS: readonly Accion[] = Array.from({ length: SIETE - 1 }, (_, lugar) =>
  unir(0, lugar + 1),
);

const SIN_CUIDADO: Configuracion = {
  cuantos: SIETE,
  porRango: false,
  aplanando: false,
  guion: [...EL_PRIMERO_CON_TODOS, buscar(0)],
};

const PREGUNTAR: Configuracion = {
  ...SIN_CUIDADO,
  guion: [...EL_PRIMERO_CON_TODOS, buscar(1), buscar(2), buscar(3), buscar(4)],
};

export const mesaDelBosque: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-union-find',
    titulo: 'Quién cuelga de quién',
    resumen:
      'Unos cuantos elementos que se van juntando en grupos. Cada uno cuelga de otro, y siguiendo los enlaces se llega al jefe del grupo.',
    representa: [
      'Cada unión busca a los dos jefes y cambia un solo enlace, como en el programa del capítulo.',
      'Con el rango cuelga el jefe que tiene menos, y solo sube cuando los dos tenían el mismo.',
      'Al aplanar, los que están en el camino de una búsqueda se quedan colgando del jefe. Los demás no se mueven.',
    ],
    omite: [
      'Son siete o dieciséis elementos. Con millones importa además cuántas líneas de la caché hay que traer, y aquí no se cuentan.',
      'Dos hilos que preguntan a la vez. Al aplanar escriben los dos, y habría que ponerlos de acuerdo.',
    ],
    fuentes: [
      { recurso: 'dpv-2006-ch05', lugar: 'pp. 145 a 149' },
      {
        recurso: 'cpalg-2026-disjoint_set_union_dsu',
        lugar: '«Path compression optimization» y «Union by size / rank»',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'en-fila',
      titulo: 'El primero, con todos los demás',
      invitacion:
        'El 0 se junta con el 1, después con el 2 y así hasta el 6. Las dos historias hacen las mismas uniones, y solo una mira el rango.',
      configuracion: SIN_CUIDADO,
      comparar: {
        rotulos: ['Sin ningún cuidado', 'Por rango'],
        configuracion: { ...SIN_CUIDADO, porRango: true },
      },
      horizonte: SIN_CUIDADO.guion.length,
      fotogramas: [1, 4, 7],
      prediccion: {
        pregunta: '¿Quién es el jefe de todos cuando ya están juntos?',
        opciones: [
          'El 0 en las dos historias, que está en todas las uniones',
          'El 6 en las dos, que llega el último',
          'El 6 en la primera y el 1 en la segunda',
        ],
        segun: 'las-dos-historias',
        correcta: ([una, otra]) => {
          const [jefe, delOtro] = [jefeDe(una.estado.padre, 0), jefeDe(otra.estado.padre, 0)];
          return jefe !== delOtro ? 2 : jefe === 0 ? 0 : 1;
        },
        explicacion: ([una, otra]) =>
          `Sin mirar nada, el jefe que había cuelga cada vez del que llega, y al final manda el ${jefeDe(una.estado.padre, 0)}. Con el rango, quien llega solo tiene menos y cuelga él. El ${jefeDe(otra.estado.padre, 0)} se queda de jefe desde la primera unión.`,
      },
    },
    {
      id: 'aplanar',
      titulo: 'Preguntar por el segundo',
      invitacion:
        'Es la fila de antes, sin rango. En la segunda historia se ha aplanado siempre el camino del 0, y los demás siguen en cadena. Pregunta ahora por el 1.',
      configuracion: PREGUNTAR,
      preparacion: EL_PRIMERO_CON_TODOS,
      comparar: {
        rotulos: ['Sin aplanar', 'Aplanando'],
        configuracion: { ...PREGUNTAR, aplanando: true },
      },
      horizonte: 4,
      fotogramas: [0, 1, 4],
      prediccion: {
        pregunta: '¿A cuántos enlaces de su jefe queda el 2, después de preguntar por el 1?',
        opciones: [
          'A cuatro en las dos historias',
          'A cuatro en la primera y a uno en la segunda',
          'A cuatro en la primera y a dos en la segunda',
        ],
        segun: 'las-dos-historias',
        correcta: ([una, otra]) => {
          const [lejos, enLaOtra] = [profundidadDe(una.estado.padre, 2), profundidadDe(otra.estado.padre, 2)];
          return lejos === enLaOtra ? 0 : enLaOtra;
        },
        explicacion: ([una, otra]) =>
          `Se había preguntado por el 1, y el 2 estaba en su camino, así que se colgó del jefe con todos los demás. Está a ${profundidadDe(otra.estado.padre, 2)}, y sin aplanar sigue a ${profundidadDe(una.estado.padre, 2)}. En total van ${una.estado.enlaces} enlaces en una historia y ${otra.estado.enlaces} en la otra.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Júntalos como quieras',
      invitacion:
        'Toca un elemento y después otro, y únelos. Puedes quitar el rango o ponerte a aplanar antes de empezar.',
      configuracion: {
        cuantos: 16,
        porRango: true,
        aplanando: false,
        guion: [unir(0, 1), unir(0, 2), unir(0, 3)],
      },
      horizonte: 40,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDelBosque);
