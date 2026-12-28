/** Los marcos de una base de datos, las listas que piden siempre lo mismo y un informe que lo lee todo. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './narracion.ts';
import { leerPeticiones } from './peticiones.ts';
import { examinar, NOMBRE, piezas } from './piezas.ts';
import { cabenFijas, iniciar, lecturasDe, reducir, siguiente } from './reserva.ts';
import type { Accion, Configuracion, Estado, Politica, Suceso } from './reserva.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-reemplazo-de-paginas',
  iniciar,
  reducir,
  siguiente,
  reloj: {
    momento: ({ atendidas }) => atendidas.length,
    describir: (cuantas) => (cuantas === 0 ? 'sin pedir nada' : `petición ${cuantas}`),
  },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'no hay más páginas que marcos',
      seCumple: ({ dentro, marcos, delInforme, suyos }) =>
        dentro.length <= marcos && delInforme.length <= suyos,
    },
    {
      nombre: 'cada página está en un solo marco',
      seCumple: ({ dentro }) =>
        new Set(dentro.map(({ pagina }) => pagina)).size === dentro.length &&
        new Set(dentro.map(({ marco }) => marco)).size === dentro.length,
    },
    {
      nombre: 'con dos listas siempre hay alguna de paso a la que echar',
      seCumple: ({ politica, dentro, marcos }) =>
        politica !== 'dos-listas' || dentro.filter(({ fija }) => fija).length <= cabenFijas(marcos),
    },
  ],
};

/** Las de esta mesa están escritas a mano, y si una no se entiende es un error de aquí. */
export function pidiendo(texto: string, politica: Politica, marcos = 8, suyos = 0): Configuracion {
  const peticiones = leerPeticiones(texto);
  if ('error' in peticiones) throw new Error(peticiones.error);
  return { politica, marcos, suyos, texto, peticiones };
}

/** Hoy salen dos vuelos. Las listas de uno piden la 1, la 2 y la 3, y las del otro, la 1, la 4 y la 5. */
const HOY = '1 2 3 1 4 5 1 2 3 1 4 5';
const CON_INFORME = `${HOY} 11-20 1 2 3 1 4 5`;
/** Mañana salen otros dos, con la misma raíz y otras hojas. */
const DOS_DIAS = `${HOY} 1 6 7 1 8 9 1 6 7 1 8 9 1 6 7 1 8 9`;
const REPASADAS = 5;

/** Las que las listas han tenido que leer otra vez, además de la primera de cada una. */
const deMas = (estado: Estado): number => lecturasDe(estado, 'listas').leidas - REPASADAS;

export const mesaDelReemplazo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-reemplazo-de-paginas',
    titulo: '¿A qué página se echa?',
    resumen:
      'Ocho marcos, unas listas que piden siempre las mismas páginas y un informe que lee la tabla entera. Las páginas están en fila, y la de delante es la primera que se va.',
    representa: [
      'Las cinco maneras de elegir del capítulo, que echan a las mismas páginas que sus programas.',
      'Un informe lee cada página una vez y no vuelve a mirarla. Para LRU acaba de usarse, y es la última que echaría.',
      'LRU-2 se fija en el penúltimo uso. Una página nueva no tiene, y se va antes que las que se piden a menudo.',
      'Con marcos solo para el informe, las páginas de los demás no se mueven.',
    ],
    omite: [
      'Las páginas sucias. Aquí solo se lee, y echar a una no cuesta nada. Con cambios habría que escribirla antes.',
      'Las páginas fijadas, que no se pueden echar mientras alguien las usa.',
      'En el capítulo hay 3000 marcos y un informe de casi 8700 páginas. Aquí son 8 y 10, y ocurre lo mismo.',
    ],
    fuentes: [{ recurso: '16_gui_2024_cmu_15445_06_bufferpool', lugar: '§4, pp. 3-5' }],
  },
  motor,
  escenarios: [
    {
      id: 'un-recorrido',
      titulo: 'Alguien hace un informe',
      invitacion:
        'Dos vuelos salen hoy, y sus listas piden siempre las páginas de la 1 a la 5. En medio, un informe lee de la 11 a la 20. Después siguen las listas.',
      configuracion: pidiendo(CON_INFORME, 'lru'),
      horizonte: 28,
      fotogramas: [0, 12, 18, 22, 28],
      comparar: { rotulos: [NOMBRE.lru, NOMBRE.lru2], configuracion: pidiendo(CON_INFORME, 'lru2') },
      prediccion: {
        pregunta: '¿Cuántas de las cinco páginas de las listas hay que volver a leer después del informe?',
        opciones: ['Ninguna en las dos', 'Las cinco con LRU y ninguna con LRU-2', 'Las cinco en las dos'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: lru }, { estado: lru2 }]) => (deMas(lru) === 0 ? 0 : deMas(lru2) === 0 ? 1 : 2),
        explicacion: ([{ estado: lru }, { estado: lru2 }]) =>
          `Con LRU, ${deMas(lru)}. El informe ha metido diez páginas en ocho marcos, y cuando acaba no queda ninguna de las que se usaban. Con LRU-2, ${deMas(lru2) === 0 ? 'ninguna' : deMas(lru2)}, porque las del informe solo se han usado una vez y se echan unas a otras.`,
      },
    },
    {
      id: 'cambia-el-dia',
      titulo: 'Mañana salen otros vuelos',
      invitacion:
        'Los vuelos de hoy ya han salido, y las listas de mañana piden de la 6 a la 9. LRU-2 aguanta bien los informes, y con esto se atasca.',
      configuracion: pidiendo(DOS_DIAS, 'lru2'),
      horizonte: 30,
      fotogramas: [0, 12, 18, 24, 30],
      comparar: {
        rotulos: ['LRU-2', 'Recuerda las que se fueron'],
        configuracion: pidiendo(DOS_DIAS, 'lru2-recuerda'),
      },
      prediccion: {
        pregunta: '¿En cuál de las dos dejan de leerse del disco las páginas de mañana?',
        opciones: ['En ninguna', 'Solo en la que recuerda', 'En las dos'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: olvida }, { estado: recuerda }]) => {
          const alFinal = ({ atendidas }: Estado): boolean =>
            atendidas.slice(-6).every(({ leida }) => !leida);
          if (alFinal(olvida)) return 2;
          return alFinal(recuerda) ? 1 : 0;
        },
        explicacion: ([{ estado: olvida }, { estado: recuerda }]) =>
          `LRU-2 ha ido ${lecturasDe(olvida, 'listas').leidas} veces al disco. Las de ayer tienen penúltimo uso y no se van, y las nuevas se echan unas a otras antes de llegar al segundo. Acordándose de cuándo se usaron las que ya no están, son ${lecturasDe(recuerda, 'listas').leidas}.`,
      },
    },
    {
      id: 'con-sus-marcos',
      titulo: 'Marcos solo para el informe',
      invitacion:
        'La política es LRU en las dos historias. En la segunda, el informe tiene dos marcos suyos y no toca los otros seis.',
      configuracion: pidiendo(CON_INFORME, 'lru'),
      horizonte: 28,
      fotogramas: [0, 12, 18, 22, 28],
      comparar: {
        rotulos: ['Ocho para todos', 'Seis y dos'],
        configuracion: pidiendo(CON_INFORME, 'lru', 6, 2),
      },
    },
    {
      id: 'libre',
      titulo: 'Tus peticiones',
      invitacion:
        'Escribe qué páginas se piden, con `11-20` para un informe, y elige la política. También puedes tocar una página del disco para pedirla ahora.',
      configuracion: pidiendo(CON_INFORME, 'clock'),
      horizonte: 60,
      fotogramas: [0, 12, 22],
    },
  ],
};

export default registrar(mesaDelReemplazo);
