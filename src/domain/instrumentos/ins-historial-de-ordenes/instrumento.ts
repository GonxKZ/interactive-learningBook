/** Pintar, deshacer y rehacer, y lo que ocupa poder hacerlo. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { iniciar, ocupanTodas, reducir, siguiente } from './historial.ts';
import type { Accion, Configuracion, Estado, Orden, Suceso } from './historial.ts';
import { EN_BLANCO, pintar } from './lienzo.ts';
import { describir, narrar } from './narracion.ts';
import { examinar, NOMBRE, piezas } from './piezas.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-historial-de-ordenes',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'mientras no se tire ninguna, el lienzo es el de pintar las hechas por orden',
      seCumple: ({ ordenes, hechas, lienzo, tiradas }) =>
        tiradas > 0 ||
        ordenes
          .slice(0, hechas)
          .reduce((actual, { pintura }) => pintar(actual, pintura), EN_BLANCO)
          .join() === lienzo.join(),
    },
    {
      nombre: 'no hay más hechas que órdenes en la lista',
      seCumple: ({ ordenes, hechas }) => hechas >= 0 && hechas <= ordenes.length,
    },
    {
      nombre: 'el historial no pasa del tope, si queda más de una orden',
      seCumple: ({ ordenes, tope }) => tope === null || ordenes.length <= 1 || ocupanTodas(ordenes) <= tope,
    },
  ],
};

const hacer = (...tipos: readonly Orden['tipo'][]): readonly Orden[] => tipos.map((tipo) => ({ tipo }));

const TRES_Y_EL_CUBO: Configuracion = {
  modo: 'cambios',
  tope: null,
  guion: hacer('pinta', 'pinta', 'pinta', 'llena'),
};
/** Caben dos copias del lienzo, y no tres. */
const TOPE = 1100;
const CON_TOPE: Configuracion = {
  modo: 'cambios',
  tope: TOPE,
  guion: hacer('pinta', 'pinta', 'pinta', 'pinta', 'pinta'),
};

const queSePuedenRehacer = ({ ordenes, hechas }: Estado): number => ordenes.length - hechas;

export const mesaDelHistorial: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-historial-de-ordenes',
    titulo: '¿Qué hay que guardar para volver atrás?',
    resumen:
      'Un lienzo pequeño y la lista de lo que se ha pintado. De cada orden se ve en miniatura lo que ha guardado para poder deshacerse.',
    representa: [
      'El historial del capítulo, que es una lista de órdenes y un número que dice cuántas están hechas.',
      'Las tres maneras de guardar lo que había. Los bytes salen de cuatro por píxel, y otros cuatro si hay que apuntar su sitio.',
      'Pintar algo nuevo después de deshacer tira lo que se podía rehacer.',
      'Un tope en bytes, que se cumple tirando las órdenes más viejas.',
    ],
    omite: [
      'En el capítulo el lienzo es de 2000 por 1500 y las baldosas de 64. Aquí es de 16 por 8, con baldosas de 4, y las proporciones cambian.',
      'Lo que ocupa cada orden además de los píxeles, que son unas decenas de bytes.',
      'Algunas órdenes se deshacen sin guardar nada, como invertir los colores.',
    ],
    fuentes: [{ recurso: '15_lib_2014_nystrom_gpp_command', lugar: '«Undo and Redo»' }],
  },
  motor,
  escenarios: [
    {
      id: 'pintar-despues-de-deshacer',
      titulo: 'Pintar después de deshacer',
      invitacion:
        'Se pintan tres cosas y se deshacen dos. Después se pinta otra nueva. Las deshechas siguen en la lista mientras se puedan rehacer.',
      configuracion: {
        modo: 'cambios',
        tope: null,
        guion: hacer('pinta', 'pinta', 'pinta', 'deshaz', 'deshaz', 'pinta'),
      },
      horizonte: 6,
      fotogramas: [0, 3, 5, 6],
      prediccion: {
        pregunta: '¿Cuántas se pueden rehacer después de pintar la nueva?',
        opciones: ['Las dos', 'Solo la última que se deshizo', 'Ninguna'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => 2 - Math.min(2, queSePuedenRehacer(estado)),
        explicacion: ([{ estado }]) =>
          `${queSePuedenRehacer(estado) === 0 ? 'Ninguna' : queSePuedenRehacer(estado)}. Las deshechas partían de un dibujo que ya no es este. La lista se queda con ${estado.ordenes.length}, la primera y la nueva.`,
      },
    },
    {
      id: 'lo-que-cambia-o-una-copia',
      titulo: 'Tres trazos y un cubo de pintura',
      invitacion:
        'Las dos historias pintan lo mismo. Una guarda los píxeles que tapa, con su sitio, y la otra copia el lienzo entero cada vez.',
      configuracion: TRES_Y_EL_CUBO,
      horizonte: 4,
      fotogramas: [0, 1, 3, 4],
      comparar: {
        rotulos: [NOMBRE.cambios, NOMBRE.copia],
        configuracion: { ...TRES_Y_EL_CUBO, modo: 'copia' },
      },
      prediccion: {
        pregunta: '¿Qué historial ocupa más al final, contando también el cubo?',
        opciones: ['El que guarda lo que cambia', 'El de las copias', 'Lo mismo'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: cambios }, { estado: copias }]) => {
          const diferencia = ocupanTodas(cambios.ordenes) - ocupanTodas(copias.ordenes);
          if (diferencia === 0) return 2;
          return diferencia > 0 ? 0 : 1;
        },
        explicacion: ([{ estado: cambios }, { estado: copias }]) =>
          `El de las copias, con ${ocupanTodas(copias.ordenes)} bytes contra ${ocupanTodas(cambios.ordenes)}. En el cubo gana la copia, que ocupa ${copias.ordenes.at(-1)?.bytes ?? 0} y no ${cambios.ordenes.at(-1)?.bytes ?? 0}, porque no apunta los sitios. Pero ha pagado lo mismo por cada uno de los tres trazos.`,
      },
    },
    {
      id: 'con-un-tope',
      titulo: 'Un tope en bytes',
      invitacion: `Se pintan cinco cosas, y el historial no puede pasar de ${TOPE} bytes. Cuando no cabe otra se tira la más vieja.`,
      configuracion: CON_TOPE,
      horizonte: 5,
      fotogramas: [0, 2, 3, 5],
      comparar: {
        rotulos: [NOMBRE.cambios, NOMBRE.copia],
        configuracion: { ...CON_TOPE, modo: 'copia' },
      },
      prediccion: {
        pregunta: '¿Cuántas de las cinco se pueden deshacer al final?',
        opciones: [
          'Las cinco, en las dos',
          'Las cinco guardando lo que cambia, y menos con copias',
          'Menos de cinco, en las dos',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado: cambios }, { estado: copias }]) => {
          if (cambios.hechas < 5) return 2;
          return copias.hechas < 5 ? 1 : 0;
        },
        explicacion: ([{ estado: cambios }, { estado: copias }]) =>
          `Guardando lo que cambia, ${cambios.hechas}, y ocupan ${ocupanTodas(cambios.ordenes)} bytes. Con copias caben ${copias.hechas}, y las otras ${copias.tiradas} se han tirado. Un tope de cinco pasos no habría visto la diferencia.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tu historial',
      invitacion:
        'Pinta, llena, deshaz y rehaz. Elige antes qué se guarda y si hay un tope, y mira qué órdenes salen caras.',
      configuracion: {
        modo: 'baldosas',
        tope: null,
        guion: hacer('pinta', 'pinta', 'deshaz', 'pinta', 'llena', 'deshaz', 'pinta'),
      },
      horizonte: 60,
      fotogramas: [0, 4, 7],
    },
  ],
};

export default registrar(mesaDelHistorial);
