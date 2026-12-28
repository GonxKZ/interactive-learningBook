import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { lineasDeTodos, saltosDe } from './funcion.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { cuantas } from './palabras.ts';
import { CORRIENTE } from './perfil.ts';

const saltos = ({ estado: { tramos } }: Final<Estado>): number => saltosDe(tramos);
const lineas = ({ estado: { tramos } }: Final<Estado>): string =>
  cuantas(lineasDeTodos(tramos).length, 'línea', 'líneas');
const escritos = (final: Final<Estado>): string =>
  saltos(final) === 0 ? 'ninguno' : cuantas(saltos(final), 'salto', 'saltos');

/** Los tramos que tiene como mucho un pedido, con cualquier disposición. */
const LOS_MAS_LARGOS = 7;

export const mesaDeLaDisposicion: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-disposicion-por-perfil',
    titulo: 'Dónde pone GCC cada trozo',
    resumen:
      'La función `cobrar`, compilada sin perfil y con veintisiete perfiles distintos. Se ve en qué orden quedan sus trozos y por dónde pasa el procesador con un pedido.',
    representa: [
      'Los trozos están donde los dejó GCC 15.2, con los bytes que ocupan.',
      'Los saltos y las líneas de la caché son los que se contaron al ejecutar cada pedido instrucción a instrucción.',
      'Lo que en el perfil no pasó nunca va a otra zona del programa, y lo que pasó pocas veces se queda cerca.',
    ],
    omite: [
      'El tiempo. Un salto que se acierta cuesta muy poco, y una línea de código que ya está en la caché, también. Se nota en programas grandes, que no caben.',
      'La función se ha compilado para que empiece al principio de una línea. Si no, podría tocar una más.',
      'El procesador va leyendo por adelantado, y puede traer líneas por las que luego no pasa.',
    ],
    fuentes: [
      {
        recurso: '04-especificacion-2025-gcc-optimize-strict-aliasing',
        lugar: '«-freorder-blocks-and-partition»',
      },
      { recurso: 'panchenko-2019-bolt', lugar: '§2.2, p. 3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'un-error-que-casi-no-pasa',
      titulo: 'Un error que casi no pasa',
      invitacion:
        'Un pedido corriente, en el que no pasa nada raro. En el perfil faltaban unidades una vez de cada cien, y nadie traía vales ni compraba desde fuera.',
      configuracion: { perfil: null, pedido: CORRIENTE },
      comparar: {
        rotulos: ['Sin perfil', 'Con el perfil'],
        configuracion: { perfil: { falta: 1, vale: 0, fuera: 0 }, pedido: CORRIENTE },
      },
      horizonte: LOS_MAS_LARGOS,
      fotogramas: [0, 1, 4],
      prediccion: {
        pregunta: '¿Cuántas veces hay que saltar para cobrar un pedido en el que no pasa nada?',
        opciones: [
          'Ninguna en los dos programas',
          'Tres sin perfil y ninguna con él',
          'Una en cada uno',
          'Ninguna sin perfil y tres con él',
        ],
        segun: 'las-dos-historias',
        correcta: ([sin, con]) =>
          saltos(sin) === saltos(con) ? (saltos(sin) === 0 ? 0 : 2) : saltos(sin) > saltos(con) ? 1 : 3,
        explicacion: ([sin, con]) =>
          `Sin perfil, ${escritos(sin)}. No entrar en un \`if\` es saltar por encima de lo que lleva dentro, y los tres están en medio. Con el perfil, ${escritos(con)}. Lo que casi no pasa ya no está en el camino, y en vez de ${lineas(sin)} de la caché hace falta ${lineas(con)}.`,
      },
    },
    {
      id: 'el-perfil-de-otra-tienda',
      titulo: 'El perfil de otra tienda',
      invitacion:
        'El perfil es de una tienda en la que todos los pedidos eran corrientes. El que llega trae un vale y va fuera, y ese código está aparte.',
      configuracion: {
        perfil: { falta: 0, vale: 0, fuera: 0 },
        pedido: { falta: false, vale: true, fuera: true },
      },
      comparar: {
        rotulos: ['Con ese perfil', 'Sin perfil'],
        configuracion: { perfil: null, pedido: { falta: false, vale: true, fuera: true } },
      },
      horizonte: LOS_MAS_LARGOS,
      fotogramas: [0, 2, 7],
      prediccion: {
        pregunta: '¿Con cuál de los dos programas da menos saltos este pedido?',
        opciones: ['Con ese perfil', 'Sin perfil', 'Los mismos con los dos'],
        segun: 'las-dos-historias',
        correcta: ([con, sin]) => (saltos(sin) === saltos(con) ? 2 : saltos(con) < saltos(sin) ? 0 : 1),
        explicacion: ([con, sin]) =>
          `Con ese perfil da ${escritos(con)}, y sin ninguno, ${escritos(sin)}. Lo que allí no había pasado nunca está en otra zona, y con cada cosa hay que ir y volver.`,
      },
    },
    {
      id: 'pon-tu-el-perfil',
      titulo: 'Pon tú el perfil',
      invitacion:
        'Di cada cuánto pasa cada cosa y mira qué hizo GCC con ese perfil. Después prueba con un pedido que no se parezca a los del perfil.',
      configuracion: {
        perfil: { falta: 1, vale: 99, fuera: 0 },
        pedido: { falta: false, vale: true, fuera: false },
      },
      horizonte: LOS_MAS_LARGOS,
      fotogramas: [0, 1],
    },
  ],
};

export default registrar(mesaDeLaDisposicion);
