/** Las escenas de la mesa `canal`, en el orden en que se descubren. */
import type { Escenario } from '../../nucleo/motor.ts';
import { contar } from '../comun/textos.ts';
import { CAUCE_CLASICO } from './tipos.ts';
import type { AccionDeCanal, CausaDeBurbuja, ConfiguracionDeCanal, EstadoDeCanal } from './tipos.ts';

export type EscenaDeCanal = Escenario<ConfiguracionDeCanal, EstadoDeCanal, AccionDeCanal>;

const lineas = (...instrucciones: readonly string[]): string => instrucciones.join('\n');
const ciclos = (cuantos: number): string => contar(cuantos, 'ciclo', 'ciclos');
const sePierden = (cuantos: number): string =>
  cuantos === 0 ? 'no se pierde ninguno' : `se ${cuantos === 1 ? 'pierde' : 'pierden'} ${String(cuantos)}`;
const perdidosPor = ({ cuentas }: EstadoDeCanal, causa: CausaDeBurbuja): number => cuentas.perdidos[causa];
const valorEn = ({ x }: EstadoDeCanal, numero: number): number => x[numero] ?? 0;

const T2 = 7;

const INDEPENDIENTES = lineas('li t0, 10', 'li t1, 20', 'li t2, 30', 'li t3, 40', 'li t4, 50');

export const cincoALaVez: EscenaDeCanal = {
  id: 'cinco-a-la-vez',
  titulo: 'Cinco instrucciones a la vez',
  invitacion:
    'Deja pasar los ciclos y sigue a la primera instrucción de etapa en etapa. Al lado, el mismo programa sin dejar que entre una instrucción hasta que sale la anterior.',
  configuracion: { ...CAUCE_CLASICO, programa: INDEPENDIENTES },
  comparar: {
    rotulos: ['Segmentado', 'De una en una'],
    configuracion: { ...CAUCE_CLASICO, programa: INDEPENDIENTES, segmentado: false },
  },
  prediccion: {
    pregunta:
      '¿En qué ciclo termina la quinta instrucción, si cada una está un ciclo en cada una de las cinco etapas?',
    opciones: ['En el 5', 'En el 9', 'En el 25'],
    segun: 'las-dos-historias',
    correcta: ([segmentado]) => [5, 9, 25].indexOf(segmentado.estado.ciclo),
    explicacion: ([{ estado: segmentado }, { estado: deUnaEnUna }]) =>
      `La primera tarda sus cinco ciclos enteros, y desde entonces sale una por ciclo: ${ciclos(segmentado.ciclo)} en total. De una en una son ${String(deUnaEnUna.ciclo)}. Quien contesta 5 cuenta lo que sale cuando el cauce está lleno y olvida que hay que llenarlo.`,
  },
  horizonte: 25,
  fotogramas: [1, 5, 9],
};

const CADENA = lineas('li t0, 7', 'li t1, 5', 'add t2, t0, t1', 'add t3, t2, t0', 'sub t4, t3, t1');

export const elDatoAunNoEsta: EscenaDeCanal = {
  id: 'el-dato-aun-no-esta',
  titulo: 'El dato aún no está',
  invitacion:
    'Cada suma usa el resultado de la anterior, y aquí nadie lo recibe hasta que está escrito en el banco de registros. Para en el ciclo 5 y pregunta a la burbuja que hay en EX a quién se espera.',
  configuracion: { ...CAUCE_CLASICO, programa: CADENA, adelantamiento: false },
  prediccion: {
    pregunta:
      '¿Cuántos ciclos se pierden en total, si tres instrucciones necesitan lo que calcula la de delante?',
    opciones: ['Ninguno, porque van en orden', '3, uno por cada una', '6, dos por cada una'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [0, 3, 6].indexOf(perdidosPor(estado, 'datos')),
    explicacion: ([{ estado }]) =>
      `Se pierden ${String(perdidosPor(estado, 'datos'))}, y el programa tarda ${ciclos(estado.ciclo)} en vez de 9. Que vayan en orden no basta: la segunda llega a ID cuando la primera está en EX, y el resultado no se escribe hasta WB, dos etapas después.`,
  },
  horizonte: 15,
  fotogramas: [5, 6, 15],
};

export const elAtajo: EscenaDeCanal = {
  id: 'el-atajo',
  titulo: 'Un atajo hasta la ALU',
  invitacion:
    'Las mismas sumas con los atajos conectados. Busca la que opera con un número distinto del que leyó en el banco y mira de qué registro del cauce le ha llegado.',
  configuracion: { ...CAUCE_CLASICO, programa: CADENA },
  comparar: {
    rotulos: ['Con atajos', 'Sin atajos'],
    configuracion: { ...CAUCE_CLASICO, programa: CADENA, adelantamiento: false },
  },
  prediccion: {
    pregunta: '¿Cuántos ciclos se pierden con los atajos, si sin ellos eran 6?',
    opciones: ['Ninguno', '3, porque la ALU también tarda un ciclo', 'Los mismos 6'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [0, 3, 6].indexOf(perdidosPor(estado, 'datos')),
    explicacion: ([{ estado: con }, { estado: sin }]) =>
      `Con ellos ${sePierden(perdidosPor(con, 'datos'))}: ${ciclos(con.ciclo)} en vez de ${String(sin.ciclo)}. El resultado existe desde que acaba EX, y ese es justo el momento en que la siguiente entra en EX. Lo que tardaba era el rodeo por el banco de registros. Han hecho falta ${String(con.cuentas.atajos)} atajos.`,
  },
  horizonte: 15,
  fotogramas: [4, 5, 9],
};

const CARGA_Y_USO = lineas('lw t0, 0(s0)', 'add t1, t0, t0', 'li t2, 9', 'li t3, 1');
const CARGA_Y_OTRA_COSA = lineas('lw t0, 0(s0)', 'li t2, 9', 'add t1, t0, t0', 'li t3, 1');
const DESDE_LOS_DATOS = [{ banco: 'x', numero: 8, valor: 0x2000 }] as const;

export const cargarYUsar: EscenaDeCanal = {
  id: 'cargar-y-usar',
  titulo: 'Cargar y usar enseguida',
  invitacion:
    'Los atajos están conectados y aun así aparece una burbuja. Mira en qué ciclo tiene `lw` su dato y en cuál lo necesita `add`. Al lado, las mismas instrucciones en otro orden.',
  configuracion: { ...CAUCE_CLASICO, programa: CARGA_Y_USO, datos: [21], registros: DESDE_LOS_DATOS },
  comparar: {
    rotulos: ['La suma, justo detrás', 'Con otra instrucción en medio'],
    configuracion: {
      ...CAUCE_CLASICO,
      programa: CARGA_Y_OTRA_COSA,
      datos: [21],
      registros: DESDE_LOS_DATOS,
    },
  },
  prediccion: {
    pregunta:
      '¿Cuántos ciclos espera una suma que usa el dato de la carga de delante, con todos los atajos puestos?',
    opciones: ['Ninguno', '1', '2'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [0, 1, 2].indexOf(perdidosPor(estado, 'carga-y-uso')),
    explicacion: ([{ estado: seguidas }, { estado: separadas }]) =>
      `Espera ${String(perdidosPor(seguidas, 'carga-y-uso'))}. La carga tiene su dato al acabar MEM, y la suma lo querría al empezar EX en ese mismo ciclo: ningún cable lleva un número hacia atrás en el tiempo. Con otra instrucción en medio ${sePierden(perdidosPor(separadas, 'carga-y-uso'))} y el resultado es el mismo. Ese cambio de orden lo hace el compilador.`,
  },
  horizonte: 9,
  fotogramas: [3, 4, 9],
};

const SALTO = lineas(
  'li t0, 4',
  'li t1, 4',
  'beq t0, t1, iguales',
  'li a0, 99',
  'li a1, 88',
  'iguales:',
  'li a2, 7',
);

export const elSaltoQueVaciaLaTuberia: EscenaDeCanal = {
  id: 'el-salto-que-vacia-la-tuberia',
  titulo: 'El salto que vacía el cauce',
  invitacion:
    '`beq` va a saltar, pero IF no lo sabe y sigue buscando las de detrás. Sigue a `li a0, 99` hasta que desaparece. Al lado, un cauce que compara antes, en ID.',
  configuracion: { ...CAUCE_CLASICO, programa: SALTO },
  comparar: {
    rotulos: ['Compara en EX', 'Compara en ID'],
    configuracion: { ...CAUCE_CLASICO, programa: SALTO, resolucionDeSalto: 'id' },
  },
  prediccion: {
    pregunta:
      '¿Cuántas instrucciones que no tocaban llegan a entrar en el cauce, si el salto se decide en EX?',
    opciones: ['Ninguna, porque IF espera', '1', '2'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [0, 1, 2].indexOf(estado.cuentas.anuladas),
    explicacion: ([{ estado: enEx }, { estado: enId }]) =>
      `Entran ${String(enEx.cuentas.anuladas)}, una por cada ciclo que tarda en saberse. IF no espera porque ni siquiera sabe que aquello es un salto hasta que llega a ID. Comparando en ID solo sobra ${String(enId.cuentas.anuladas)}, pero \`beq\` necesita \`t1\` antes y tiene que esperarlo ${ciclos(perdidosPor(enId, 'datos'))}: al final tardan ${String(enEx.ciclo)} y ${String(enId.ciclo)}.`,
  },
  horizonte: 12,
  fotogramas: [5, 6, 10],
};

const UNA_MEMORIA = lineas(
  'lw t0, 0(s0)',
  'lw t1, 4(s0)',
  'li t2, 1',
  'li t3, 2',
  'li t4, 3',
  'add a0, t0, t1',
);

export const unaMemoriaParaDos: EscenaDeCanal = {
  id: 'una-memoria-para-dos',
  titulo: 'Una memoria para dos etapas',
  invitacion:
    'Las instrucciones y los datos están en la misma memoria, que atiende una petición por ciclo. Mira qué hace IF cuando una carga llega a MEM.',
  configuracion: {
    ...CAUCE_CLASICO,
    programa: UNA_MEMORIA,
    datos: [12, 30],
    registros: DESDE_LOS_DATOS,
    puertoUnicoDeMemoria: true,
  },
  comparar: {
    rotulos: ['Una memoria', 'Dos memorias'],
    configuracion: { ...CAUCE_CLASICO, programa: UNA_MEMORIA, datos: [12, 30], registros: DESDE_LOS_DATOS },
  },
  prediccion: {
    pregunta: '¿Cuántos ciclos se pierden por compartir la memoria, si hay dos cargas seguidas?',
    opciones: ['Ninguno, porque IF y MEM trabajan en instrucciones distintas', '1', '2'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [0, 1, 2].indexOf(perdidosPor(estado, 'estructural')),
    explicacion: ([{ estado: una }, { estado: dos }]) =>
      `Se pierden ${String(perdidosPor(una, 'estructural'))}, uno por cada carga: ${ciclos(una.ciclo)} en vez de ${String(dos.ciclo)}. Las instrucciones son distintas, pero la memoria es la misma. Por eso los núcleos tienen una caché para el código y otra para los datos.`,
  },
  horizonte: 12,
  fotogramas: [4, 5, 12],
};

const PAREJA = lineas('li t0, 7', 'add t1, t0, t0', 'li t2, 1', 'li t3, 2', 'li t4, 3');

export const dosBurbujasOTres: EscenaDeCanal = {
  id: 'dos-burbujas-o-tres',
  titulo: 'Unos libros dibujan dos huecos y otros tres',
  invitacion:
    'El mismo programa sin atajos en dos cauces casi iguales. En uno, lo que WB escribe se puede leer en ese mismo ciclo. En el otro hay que esperar al siguiente. Mira en qué ciclo lee `add` el registro `t0`.',
  configuracion: { ...CAUCE_CLASICO, programa: PAREJA, adelantamiento: false },
  comparar: {
    rotulos: ['Se lee lo recién escrito', 'Se lee un ciclo después'],
    configuracion: {
      ...CAUCE_CLASICO,
      programa: PAREJA,
      adelantamiento: false,
      bancoEnDosMitades: false,
    },
  },
  horizonte: 12,
  fotogramas: [5, 6, 11],
};

const SIN_NOPS = lineas('li t0, 7', 'li t1, 5', 'add t2, t0, t1');
const CON_NOPS = lineas('li t0, 7', 'li t1, 5', 'nop', 'nop', 'add t2, t0, t1');

export const nadieVigila: EscenaDeCanal = {
  id: 'nadie-vigila',
  titulo: 'Un cauce en el que nadie vigila',
  invitacion:
    'Aquí ID no comprueba si los registros están pendientes. Suma 7 y 5 y mira qué acaba en `t2`. Al lado, el mismo cauce con dos `nop` puestos a mano.',
  configuracion: { ...CAUCE_CLASICO, programa: SIN_NOPS, adelantamiento: false, detectaRiesgos: false },
  comparar: {
    rotulos: ['Tal cual', 'Con dos `nop` en medio'],
    configuracion: { ...CAUCE_CLASICO, programa: CON_NOPS, adelantamiento: false, detectaRiesgos: false },
  },
  prediccion: {
    pregunta: '¿Qué queda en `t2` si nadie detiene a la suma de 7 y 5?',
    opciones: ['12', '7, porque solo `t1` llega tarde', '0'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [12, 7, 0].indexOf(valorEn(estado, T2)),
    explicacion: ([{ estado: talCual }, { estado: conNops }]) =>
      `Queda ${String(valorEn(talCual, T2))}. Cuando la suma lee el banco, ni 7 ni 5 se han escrito, y no salta ningún error: el número está mal y nadie avisa. Con los dos \`nop\` queda ${String(valorEn(conNops, T2))}. Si el procesador no vigila, tiene que hacerlo quien escribe el programa.`,
  },
  horizonte: 9,
  fotogramas: [4, 7],
};

const SUMAR_CUATRO = lineas(
  'li s0, 0x2000',
  'li t0, 4',
  'li a0, 0',
  'bucle:',
  'lw t1, 0(s0)',
  'add a0, a0, t1',
  'addi s0, s0, 4',
  'addi t0, t0, -1',
  'bnez t0, bucle',
  'sw a0, 0(s0)',
);

export const libre: EscenaDeCanal = {
  id: 'libre',
  titulo: 'Tu programa',
  invitacion:
    'Este bucle suma cuatro números de la memoria. Cambia una instrucción, conecta o corta los atajos, mueve de etapa la comparación y mira en las cuentas adónde va cada ciclo.',
  configuracion: { ...CAUCE_CLASICO, programa: SUMAR_CUATRO, datos: [3, 5, 8, 13, 0] },
  horizonte: 60,
  fotogramas: [5, 7, 11, 38],
};

export const escenas = [
  cincoALaVez,
  elDatoAunNoEsta,
  elAtajo,
  cargarYUsar,
  nadieVigila,
  dosBurbujasOTres,
  unaMemoriaParaDos,
  elSaltoQueVaciaLaTuberia,
  libre,
] as const;
