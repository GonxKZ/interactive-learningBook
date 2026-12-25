import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { grupoCon } from './corro.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const CUATRO_VECINAS: Configuracion = {
  paso: 'de-uno-en-uno',
  // Los cuatro primeros llenos, y en los demás, sitio de sobra.
  grupos: [16, 16, 16, 16, 10, 9, 11, 8].map((llenas) => grupoCon(llenas)),
  conocidas: [],
  trucada: false,
  guion: ['a', 'b', 'c', 'd'].map((clave, desde): Accion => ({ tipo: 'meter', clave, desde })),
};

/** En cuántos grupos distintos han acabado. */
const repartidas = ({ acabadas }: Estado): number =>
  new Set(acabadas.flatMap(({ donde }) => (donde === null ? [] : [donde]))).size;

const LA_BORRADA: Configuracion = {
  paso: 'creciente',
  grupos: [
    grupoCon(15, 1),
    grupoCon(12, 0, ['k']),
    ...[10, 13, 9, 11, 14, 8].map((llenas) => grupoCon(llenas)),
  ],
  conocidas: [{ clave: 'k', desde: 0 }],
  trucada: false,
  guion: [{ tipo: 'buscar', clave: 'k', desde: 0 }],
};

export const mesaDelCorro: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-sonda-por-grupos',
    titulo: 'A qué grupo se salta',
    resumen:
      'Los ocho grupos de una tabla suiza puestos en corro. Si en el de una clave no hay sitio, se salta a otro, y se cuenta cuántos se miran.',
    representa: [
      'El primer salto es de un grupo, el segundo de dos y el tercero de tres, como en el programa del capítulo. Con ocho grupos se pasa por todos sin repetir ninguno.',
      'Al buscar, un grupo con alguna casilla vacía corta el camino. Una borrada no lo corta.',
      'Al meter, la clave se queda en el primer grupo de su camino en el que haya una casilla sin clave.',
    ],
    omite: [
      'Las claves no salen de ninguna función de hash. Se dice en qué grupo empieza cada una, que es lo que haría su H1.',
      'No se comparan los H2. De eso trata el dibujo de los dieciséis bytes de control.',
      'Una tabla de verdad se rehace antes de llenarse tanto, así que por delante de una clave hay muchos menos grupos llenos.',
    ],
    fuentes: [{ recurso: 'abseil-2026-swisstables', lugar: '«Metadata Lookup»' }],
  },
  motor,
  escenarios: [
    {
      id: 'cuatro-vecinas',
      titulo: 'Cuatro claves que empiezan juntas',
      invitacion:
        'Hay cuatro grupos llenos seguidos, y a cada uno le llega una clave. Fíjate en dónde acaban las cuatro.',
      configuracion: CUATRO_VECINAS,
      comparar: {
        rotulos: ['De uno en uno', 'Saltos que crecen'],
        configuracion: { ...CUATRO_VECINAS, paso: 'creciente' },
      },
      horizonte: 14,
      fotogramas: [0, 4, 14],
      prediccion: {
        pregunta: '¿En cuántos grupos distintos acaban las cuatro claves?',
        opciones: [
          'En uno, y en las dos historias',
          'En uno yendo de uno en uno, y en tres con los saltos que crecen',
          'En cuatro, uno para cada una',
        ],
        segun: 'las-dos-historias',
        correcta: ([una, otra]) => {
          const [juntas, sueltas] = [repartidas(una.estado), repartidas(otra.estado)];
          return juntas === sueltas ? (juntas === 1 ? 0 : 2) : 1;
        },
        explicacion: ([una, otra]) =>
          `De uno en uno, las cuatro van a parar al primero que hay detrás de los llenos. Ese se llena antes que los demás y el tramo crece. Con los otros saltos acaban en ${repartidas(otra.estado)} grupos distintos. Entre todas han mirado ${una.estado.miradas} grupos en una historia y ${otra.estado.miradas} en la otra.`,
      },
    },
    {
      id: 'una-borrada',
      titulo: 'Buscar por encima de una casilla libre',
      invitacion:
        'La clave k empezaba en el grupo 0, que entonces estaba lleno, y se quedó en el 1. Después se ha quitado otra del 0. Búscala.',
      configuracion: LA_BORRADA,
      comparar: {
        rotulos: ['Con marca de borrada', 'Vaciando sin más'],
        configuracion: {
          ...LA_BORRADA,
          grupos: [grupoCon(15), ...LA_BORRADA.grupos.slice(1)],
          trucada: true,
        },
      },
      horizonte: 2,
      fotogramas: [0, 1, 2],
    },
    {
      id: 'libre',
      titulo: 'Llena los que quieras y busca',
      invitacion:
        'Toca un grupo para llenarlo o vaciarlo, o para que empiece ahí la búsqueda de una clave que no está. ¿Puedes hacer que pase por los ocho?',
      configuracion: {
        paso: 'creciente',
        grupos: [16, 16, 9, 16, 12, 10, 16, 11].map((llenas) => grupoCon(llenas)),
        conocidas: [],
        trucada: false,
        guion: [{ tipo: 'buscar', clave: 'x', desde: 0 }],
      },
      horizonte: 60,
      fotogramas: [0, 5],
    },
  ],
};

export default registrar(mesaDelCorro);
