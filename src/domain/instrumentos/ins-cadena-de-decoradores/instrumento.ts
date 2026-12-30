/** Una partida que se guarda a través de unas capas, cada una dentro de otra. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { iniciar, reducir, siguiente } from './cadena.ts';
import type { Accion, Configuracion, Estado, Suceso } from './cadena.ts';
import { deshacer } from './capas.ts';
import { describir, narrar } from './narracion.ts';
import { examinar, instruccionesPorByte, piezas } from './piezas.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cadena-de-decoradores',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'al acabar, quitando las capas al revés sale la partida',
      seCumple: (estado) =>
        siguiente(estado) !== null ||
        deshacer(
          estado.capas.map(({ clase }) => clase),
          estado.disco,
        ).join() === estado.datos.join(),
    },
    {
      nombre: 'cada llamada va a una capa o al disco',
      seCumple: ({ enCamino, capas }) => enCamino.every(({ a }) => a >= 0 && a <= capas.length),
    },
  ],
};

/** Una fila del mapa: 0 es hierba, 1 piedra y 2 agua. */
export const FILA: readonly number[] = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0,
];

const LAS_DE_C: Configuracion = { clases: ['clave', 'suma', 'cuenta'], datos: FILA.slice(5, 13), bloque: 1 };
const LAS_DE_PYTHON: Configuracion = { clases: ['comprime', 'cifra'], datos: FILA, bloque: 8 };

export const mesaDeLasCapas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cadena-de-decoradores',
    titulo: '¿Cuántas veces se llama para guardar un byte?',
    resumen:
      'Los bytes de una partida bajan por varias capas hasta el disco. Cada una guarda la siguiente, hace lo suyo y le pasa la llamada.',
    representa: [
      'Las capas de los dos ejemplos del capítulo, con el estado que guarda cada una entre una llamada y otra.',
      'De uno en uno se llama a cada objeto una vez por byte. Por bloques, una vez por bloque.',
      'Lo que hace una capa cambia lo que se encuentra la siguiente, y el orden importa.',
      'Las instrucciones por byte son las que se midieron en el capítulo, 13 sin capas y 6, 11 y 6 por cada una.',
    ],
    omite: [
      'El compresor es de juguete, y solo cuenta los que van iguales seguidos. Con lo cifrado ocupa el doble, cuando el de verdad se queda en lo que había.',
      'La clave tampoco es la del capítulo. Es una serie que parece al azar y que sale siempre igual.',
      'Las mismas capas hechas con plantillas, que no hacen ninguna llamada.',
    ],
    fuentes: [
      {
        recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
        lugar: '«Wrapper», p. 21',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'de-uno-en-uno',
      titulo: 'Ocho bytes y tres capas',
      invitacion:
        'Las dos historias guardan lo mismo a través de las mismas capas. En una se manda byte a byte, y en la otra los ocho juntos.',
      configuracion: LAS_DE_C,
      horizonte: 32,
      fotogramas: [0, 1, 4, 32],
      comparar: { rotulos: ['De uno en uno', 'Los ocho juntos'], configuracion: { ...LAS_DE_C, bloque: 8 } },
      prediccion: {
        pregunta: '¿Cuántas llamadas se hacen de uno en uno, contando las del disco?',
        opciones: [
          '8, una por byte',
          '24, una por byte y por capa',
          '32, una por byte y por capa, y las del disco',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado }]) => Math.max(0, [8, 24, 32].indexOf(estado.llamadas)),
        explicacion: ([{ estado: uno }, { estado: juntos }]) =>
          `Son ${uno.llamadas}, ocho por cada una de las tres capas y ocho más al disco. Con los ocho juntos son ${juntos.llamadas}. En el capítulo, de uno en uno y con estas capas, se midieron ${instruccionesPorByte(uno) ?? 0} instrucciones por byte.`,
      },
    },
    {
      id: 'el-orden-importa',
      titulo: 'Comprimir y cifrar, o al revés',
      invitacion:
        'Una fila del mapa, casi toda de hierba. Cada color es un valor. Mira qué le llega en cada historia a la capa que comprime, y qué suelta, que va de dos en dos, cuántos y cuál.',
      configuracion: LAS_DE_PYTHON,
      horizonte: 20,
      fotogramas: [0, 2, 5, 12],
      comparar: {
        rotulos: ['Comprime y cifra', 'Cifra y comprime'],
        configuracion: { ...LAS_DE_PYTHON, clases: ['cifra', 'comprime'] },
      },
      prediccion: {
        pregunta: '¿Cuánto ocupan en el disco las 24 casillas si primero se cifran y después se comprimen?',
        opciones: [
          'Lo mismo que al revés',
          'Algo más que al revés, y menos que sin comprimir',
          'Tanto como sin comprimir, o más',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado: bien }, { estado: mal }]) => {
          if (mal.disco.length === bien.disco.length) return 0;
          return mal.disco.length < mal.datos.length ? 1 : 2;
        },
        explicacion: ([{ estado: bien }, { estado: mal }]) =>
          `Ocupan ${mal.disco.length} bytes, y al revés ${bien.disco.length}. Cifrar hace que dos casillas iguales salgan distintas, y a la que comprime ya no le llega nada que se repita.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tu cadena',
      invitacion:
        'Elige las capas, los datos y cuántos bytes van en cada llamada. Prueba a comprimir algo que no se repite.',
      configuracion: { clases: ['comprime', 'cifra', 'cuenta'], datos: FILA, bloque: 4 },
      horizonte: 130,
      fotogramas: [0, 4, 9],
    },
  ],
};

export default registrar(mesaDeLasCapas);
