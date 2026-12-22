/** Las escenas de la mesa. Las respuestas y las cifras de las explicaciones salen de lo que hace el motor. */
import type { Escenario } from '../../nucleo/motor.ts';
import { escribirNumero } from '../comun/bytes.ts';
import { contar } from '../comun/frases.ts';
import type { EscalarDeRust, TipoDeValor } from '../comun/opcion.ts';
import type { Estado, Franja } from './estado.ts';
import { contarLineas } from './leer.ts';
import { bytesPedidos } from './memoria.ts';
import { tipoDeLista } from './nombres.ts';
import { compararCon } from './piezas.ts';
import type { Accion } from './sucesos.ts';
import type { Configuracion, Lista } from './tipos.ts';

export type EscenarioDeListas = Escenario<Configuracion, Estado, Accion>;

const DE_C: Lista = { lenguaje: 'c' };
const DE_CPP: Lista = { lenguaje: 'cpp' };
const DE_JAVA: Lista = { lenguaje: 'java', guarda: 'cajas' };
const DE_JAVA_SIN_CAJAS: Lista = { lenguaje: 'java', guarda: 'valores' };
const deRust = (tipo: TipoDeValor): Lista => ({ lenguaje: 'rust', tipo });
const opcion = (dentro: EscalarDeRust): Lista => deRust({ opcion: dentro });

const LAS_CUATRO: Configuracion['listas'] = [DE_C, DE_CPP, DE_JAVA, deRust('i32')];

/** Los números del uno al mil. */
const MIL: Configuracion = {
  listas: LAS_CUATRO,
  numeros: Array.from({ length: 1000 }, (_, puesto) => puesto + 1),
  porPaso: 250,
  creados: 'en-orden',
  parejas: [],
};

const pide = (franja: Franja | undefined): number =>
  franja === undefined ? 0 : bytesPedidos(franja.memoria);
const lineas = ({ configuracion }: Estado, franja: Franja | undefined) =>
  contarLineas(franja?.memoria ?? SIN_LISTA, franja === undefined ? 0 : configuracion.numeros.length);
const SIN_LISTA = {
  cabecera: null,
  arreglo: { direccion: 0, bytesPorElemento: 0, reservado: 0 },
  suelto: null,
  sitios: [],
  aparte: 0,
};

const milEnteros: EscenarioDeListas = {
  id: 'mil-enteros',
  titulo: 'Mil enteros',
  invitacion:
    'Los números del 1 al 1000 en cuatro listas. Mira cuánto sitio ocupa cada una y, mientras se suman, cuántas líneas de memoria hay que traer.',
  configuracion: MIL,
  horizonte: 4,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿Cuánta memoria pide la lista de Java, comparada con la de C++?',
    opciones: ['La misma', 'El doble', 'Más de cuatro veces la de C++', 'Diez veces la de C++'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [, cpp, java] = estado.franjas;
      const veces = pide(java) / pide(cpp);
      return veces < 1.5 ? 0 : veces < 3 ? 1 : veces < 6 ? 2 : 3;
    },
    explicacion: ([{ estado }]) => {
      const [c, cpp, java, rust] = estado.franjas;
      const nuevas = (java?.memoria.aparte ?? 0) / (java?.memoria.suelto?.bytes ?? 1);
      return `C++ pide ${escribirNumero(pide(cpp))} bytes y Rust, ${escribirNumero(pide(rust))}: cuatro por número y poco más. Java pide ${escribirNumero(pide(java))}. Su array mide lo mismo, pero guarda referencias, y cada número va en una caja de 16 bytes. Son ${escribirNumero(nuevas)} cajas y no mil, porque las de los números hasta el 127 ya estaban hechas. La de C, que guarda direcciones \`void *\` para servir con cualquier tipo, es la que más pide, ${escribirNumero(pide(c))} bytes: ocho por dirección y un trozo de 32 por número. Para sumarlos, C++ trae ${contar(lineas(estado, cpp).lineas, 'línea', 'líneas')}; Java, ${lineas(estado, java).lineas}, y C, ${lineas(estado, c).lineas}.`;
    },
  },
};

const cajasONumeros: EscenarioDeListas = {
  id: 'cajas-o-numeros',
  titulo: 'Con cajas y sin ellas',
  invitacion:
    'Los mismos mil números en Java, primero en un `ArrayList<Integer>` y después en un `int[]`. Sigue las líneas que se traen en cada paso.',
  configuracion: { ...MIL, listas: [DE_JAVA] },
  comparar: {
    rotulos: ['`ArrayList<Integer>`', '`int[]`'],
    configuracion: { ...MIL, listas: [DE_JAVA_SIN_CAJAS] },
  },
  horizonte: 4,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿Qué se ahorra al cambiar el `ArrayList<Integer>` por un `int[]`?',
    opciones: [
      'Memoria, y también líneas que traer',
      'Solo memoria',
      'Solo líneas que traer',
      'Nada: el array mide lo mismo',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado: con }, { estado: sin }]) => {
      const menosMemoria = pide(sin.franjas[0]) < pide(con.franjas[0]);
      const menosLineas = lineas(sin, sin.franjas[0]).lineas < lineas(con, con.franjas[0]).lineas;
      return menosMemoria ? (menosLineas ? 0 : 1) : menosLineas ? 2 : 3;
    },
    explicacion: ([{ estado: con }, { estado: sin }]) =>
      `El array ocupa lo mismo en los dos casos, porque una referencia y un \`int\` miden cuatro bytes. Lo que desaparece son las cajas: de ${escribirNumero(pide(con.franjas[0]))} bytes se pasa a ${escribirNumero(pide(sin.franjas[0]))}, y de ${lineas(con, con.franjas[0]).lineas} líneas, a ${lineas(sin, sin.franjas[0]).lineas}. Con el \`ArrayList\`, además, cada número se comprueba al sacarlo: el código compilado mira en la caja si es un \`Integer\` antes de leerlo, porque en la lista solo consta que es un objeto.`,
  },
};

const cajasDesordenadas: EscenarioDeListas = {
  id: 'cajas-desordenadas',
  titulo: 'Las cajas, en otro orden',
  invitacion:
    'La misma lista con los mismos números. En la segunda historia, los números se crearon en otro orden y cada uno está lejos del siguiente. Mira cuántas veces hay que cambiar de línea.',
  configuracion: { ...MIL, listas: [DE_C, DE_JAVA] },
  comparar: {
    rotulos: ['Creados en orden', 'Creados en otro orden'],
    configuracion: { ...MIL, listas: [DE_C, DE_JAVA], creados: 'desordenados' },
  },
  horizonte: 4,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿Qué cambia cuando los números se crean en otro orden?',
    opciones: [
      'La memoria que pide la lista',
      'Las veces que hay que cambiar de línea',
      'Las dos cosas',
      'Nada: los números son los mismos',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado: seguidos }, { estado: revueltos }]) => {
      const [, java] = seguidos.franjas;
      const [, otra] = revueltos.franjas;
      const memoria = pide(java) !== pide(otra);
      const saltos = lineas(seguidos, java).saltos !== lineas(revueltos, otra).saltos;
      return memoria ? (saltos ? 2 : 0) : saltos ? 1 : 3;
    },
    explicacion: ([{ estado: seguidos }, { estado: revueltos }]) => {
      const de = (estado: Estado, cual: number) => lineas(estado, estado.franjas[cual]);
      return `Las dos listas piden la misma memoria y ocupan las mismas líneas. En orden, una línea sirve para varios números seguidos y Java cambia de línea ${escribirNumero(de(seguidos, 1).saltos)} veces; en desorden, ${escribirNumero(de(revueltos, 1).saltos)}. En C se pasa de ${escribirNumero(de(seguidos, 0).saltos)} a ${escribirNumero(de(revueltos, 0).saltos)}. Si la lista no cabe en la caché, cada cambio puede ser un viaje a la memoria. Con \`vector<int>\` esto no puede pasar: el orden de la lista es el de la memoria.`;
    },
  },
};

const laMismaCaja: EscenarioDeListas = {
  id: 'la-misma-caja',
  titulo: 'Iguales, pero no la misma',
  invitacion:
    'La lista tiene dos veces el 127 y dos veces el 128. Al acabar la suma se compara cada pareja con `==`. Fíjate en a dónde llevan las referencias de Java.',
  configuracion: {
    listas: LAS_CUATRO,
    numeros: [127, 127, 128, 128],
    porPaso: 1,
    creados: 'en-orden',
    parejas: [
      [0, 1],
      [2, 3],
    ],
  },
  horizonte: 6,
  fotogramas: [0, 4, 6],
  prediccion: {
    pregunta: '¿Qué contesta `==` en Java al comparar los dos 127 y los dos 128?',
    opciones: [
      'Que son iguales las dos parejas',
      'Que solo son iguales los 127',
      'Que solo son iguales los 128',
      'Que ninguna es igual',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const java = estado.franjas[2];
      const [primera = false, segunda = false] = estado.configuracion.parejas.map(
        (pareja) => java !== undefined && compararCon(estado, java, pareja).iguales,
      );
      return primera ? (segunda ? 0 : 1) : segunda ? 2 : 3;
    },
    explicacion: ([{ estado }]) => {
      const java = estado.franjas[2];
      const [, , deUno, deOtro] = java?.memoria.sitios ?? [];
      const distancia = Math.abs((deOtro ?? 0) - (deUno ?? 0));
      return `Con dos \`Integer\`, \`==\` pregunta si son el mismo objeto. Las cajas de −128 a 127 están hechas de antemano y los dos 127 reciben la misma. Para cada 128 se crea una nueva, y las dos quedan a ${distancia} bytes una de otra. El lenguaje solo promete que compartan caja las constantes de −128 a 127, y de los demás números no promete nada. Un programa que compare así funciona en las pruebas, que suelen usar números pequeños, y falla con los de verdad. Hay que escribir \`equals\`. En C pasa algo parecido, y ni siquiera se libran los 127: \`==\` compara dos direcciones, y cada número tiene la suya.`;
    },
  },
};

const rustOptionNicho: EscenarioDeListas = {
  id: 'rust-option-nicho',
  titulo: 'Un `Option` que no ocupa nada',
  invitacion:
    'Dos listas de Rust, una de referencias y otra de `u64`. En la segunda historia, cada elemento va dentro de un `Option`. Mira cuánto crece cada una y dónde se apunta que hay algo.',
  configuracion: {
    listas: [deRust('&u8'), deRust('u64')],
    numeros: [3, 14, 15, 92],
    porPaso: 1,
    creados: 'en-orden',
    parejas: [],
  },
  comparar: {
    rotulos: ['Sin `Option`', 'Con `Option`'],
    configuracion: {
      listas: [opcion('&u8'), opcion('u64')],
      numeros: [3, null, 15, 92],
      porPaso: 1,
      creados: 'en-orden',
      parejas: [],
    },
  },
  horizonte: 4,
  fotogramas: [0, 2, 4],
  prediccion: {
    pregunta: '¿Qué lista crece al meter sus elementos en un `Option`?',
    opciones: ['La de referencias', 'La de `u64`', 'Las dos', 'Ninguna'],
    segun: 'las-dos-historias',
    correcta: ([{ estado: sin }, { estado: con }]) => {
      const crece = sin.franjas.map(
        ({ memoria }, cual) =>
          (con.franjas[cual]?.memoria.arreglo.bytesPorElemento ?? 0) > memoria.arreglo.bytesPorElemento,
      );
      return crece[0] === true ? (crece[1] === true ? 2 : 0) : crece[1] === true ? 1 : 3;
    },
    explicacion: ([{ estado: sin }, { estado: con }]) => {
      const [referencias = 0, enteros = 0] = con.franjas.map(
        ({ memoria }) => memoria.arreglo.bytesPorElemento,
      );
      const [antes = 0] = sin.franjas.map(({ memoria }) => memoria.arreglo.bytesPorElemento);
      return `Una referencia no puede valer cero, y Rust aprovecha ese valor para escribir \`None\`: \`Option<&u8>\` ocupa ${referencias} bytes, los mismos ${antes} que \`&u8\`. Un \`u64\` puede valer cualquier cosa. Para él hace falta una marca, y como el número tiene que empezar en un múltiplo de ocho, la marca ocupa otros ocho: ${enteros} bytes en total. Lo primero está prometido por el lenguaje, así que un \`Option<&T>\` puede hacer de puntero que quizá sea nulo cuando se habla con C.`;
    },
  },
};

const comoSeEscribeNone: EscenarioDeListas = {
  id: 'como-se-escribe-none',
  titulo: 'Con qué bytes se escribe `None`',
  invitacion:
    'Cuatro listas de `Option` con un hueco en el mismo sitio. Busca el elemento vacío de cada una y mira sus bytes. Los puntos son bytes que no significan nada: puede haber cualquier cosa.',
  configuracion: {
    listas: [opcion('bool'), opcion('char'), opcion('u32'), deRust({ opcion: { opcion: 'bool' } })],
    numeros: [1, null, 1, 0],
    porPaso: 1,
    creados: 'en-orden',
    parejas: [[1, 3]],
  },
  horizonte: 5,
  fotogramas: [0, 2, 4],
  prediccion: {
    pregunta: '¿Cuáles de estos `Option` ocupan más que el tipo que llevan dentro?',
    opciones: ['Solo el de `u32`', 'El de `u32` y el de `char`', 'Todos menos el de `bool`', 'Los cuatro'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const crecen = estado.franjas.map(({ memoria }, cual) => {
        const suelto = [1, 4, 4, 1][cual] ?? 0;
        return memoria.arreglo.bytesPorElemento > suelto;
      });
      const cuantos = crecen.filter(Boolean).length;
      return cuantos === 1 ? 0 : cuantos === 2 ? 1 : cuantos === 3 ? 2 : 3;
    },
    explicacion: ([{ estado }]) => {
      const medidas = estado.franjas.map(
        ({ lista, memoria }) =>
          `\`${tipoDeLista(lista).slice(4, -1)}\`, ${contar(memoria.arreglo.bytesPorElemento, 'byte', 'bytes')}`,
      );
      return `Lo que mide cada uno: ${medidas.join('; ')}. Un \`bool\` solo usa dos de los 256 valores de su byte y a un \`char\` le sobran casi todos los suyos, así que \`None\` es uno de los que no usan. Incluso un \`Option\` dentro de otro encuentra sitio en el mismo byte. A un \`u32\` no le sobra ninguno y necesita su marca. Qué valor exacto se elige lo decide \`rustc\` y puede cambiar de una versión a otra: no lo mires desde \`unsafe\`.`;
    },
  },
};

const libre: EscenarioDeListas = {
  id: 'libre',
  titulo: 'Mesa libre',
  invitacion:
    'Cambia los números, elige qué guarda cada lista y compara los dos puestos que quieras con `==`. Prueba a pasar un número de 127 a 128.',
  configuracion: {
    listas: LAS_CUATRO,
    numeros: [7, 127, 128, -128, -129, 7, 1000, 128],
    porPaso: 1,
    creados: 'en-orden',
    parejas: [],
  },
  horizonte: 12,
  fotogramas: [0, 4, 8],
};

export const escenarios: readonly [EscenarioDeListas, ...EscenarioDeListas[]] = [
  milEnteros,
  cajasONumeros,
  cajasDesordenadas,
  laMismaCaja,
  rustOptionNicho,
  comoSeEscribeNone,
  libre,
];
