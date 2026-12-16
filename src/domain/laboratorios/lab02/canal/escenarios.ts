/**
 * Escenas de la mesa `canal`: de cinco instrucciones sin riesgos a los riesgos de datos,
 * carga-uso, control y estructurales, y una escena `libre` que también usa `leer-ensamblador`.
 */
import type { Escenario } from '../../nucleo/motor.ts';
import type { AccionDeCanal, ConfiguracionDeCanal, EstadoDeCanal } from './tipos.ts';

export type EscenarioDeCanal = Escenario<ConfiguracionDeCanal, EstadoDeCanal, AccionDeCanal>;

const PROGRAMA_INDEPENDIENTE = [
  'addi t0, zero, 10',
  'addi t1, zero, 20',
  'addi t2, zero, 30',
  'addi t3, zero, 40',
  'addi t4, zero, 50',
].join('\n');

const PROGRAMA_CADENA_RAW = [
  'addi t0, zero, 7',
  'addi t1, zero, 5',
  'add t2, t0, t1',
  'add t3, t2, t0',
  'sub t4, t3, t1',
].join('\n');

const PROGRAMA_CARGA_USO = ['li s0, 0x2000', 'lw t0, 0(s0)', 'add t1, t0, t0', 'addi t2, zero, 9'].join('\n');

const PROGRAMA_CARGA_REORDENADA = [
  'li s0, 0x2000',
  'lw t0, 0(s0)',
  'addi t2, zero, 9',
  'add t1, t0, t0',
].join('\n');

const PROGRAMA_SALTO = [
  'addi t0, zero, 4',
  'addi t1, zero, 4',
  'beq t0, t1, salto',
  'addi a0, zero, 99',
  'addi a1, zero, 88',
  'salto:',
  'addi a2, zero, 7',
].join('\n');

const PROGRAMA_PUERTO_UNICO = [
  'li s0, 0x2000',
  'lw t0, 0(s0)',
  'lw t1, 4(s0)',
  'addi t2, zero, 1',
  'addi t3, zero, 2',
  'add a0, t0, t1',
].join('\n');

const PROGRAMA_LIBRE = [
  'li s0, 0x2000',
  'addi t0, zero, 4',
  'addi a0, zero, 0',
  'bucle:',
  'lw t1, 0(s0)',
  'add a0, a0, t1',
  'addi s0, s0, 4',
  'addi t0, t0, -1',
  'bnez t0, bucle',
  'sw a0, 0(s0)',
].join('\n');

export const cincoALaVez: EscenarioDeCanal = {
  id: 'cinco-a-la-vez',
  titulo: 'Cinco instrucciones a la vez',
  invitacion:
    'Avanza ciclo a ciclo y compara la segmentación del cauce con ejecutar una instrucción entera antes de empezar la siguiente.',
  configuracion: {
    programa: PROGRAMA_INDEPENDIENTE,
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  },
  comparar: {
    rotulos: ['Cauce de cinco etapas', 'Sin segmentar'],
    configuracion: {
      programa: PROGRAMA_INDEPENDIENTE,
      segmentado: false,
      adelantamiento: false,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    },
  },
  horizonte: 30,
  fotogramas: [0, 5, 9],
  prediccion: {
    pregunta: '¿Qué consigue el cauce de cinco etapas con estas cinco instrucciones independientes?',
    opciones: [
      'Acelera cada instrucción: pasan de tardar cinco ciclos a tardar uno',
      'Cada instrucción sigue tardando cinco ciclos, pero las cinco terminan juntas en menos de la mitad',
      'Las cinco terminan en cinco ciclos justos',
    ],
    segun: 'las-dos-historias',
    correcta: ([conCauce, sinSegmentar]) => {
      if (conCauce.estado.ciclo === conCauce.estado.contadores.retiradas) return 2;
      if (conCauce.estado.ciclo * 2 < sinSegmentar.estado.ciclo) return 1;
      return 0;
    },
    explicacion: ([conCauce, sinSegmentar]) =>
      `Sin segmentar las cinco instrucciones tardan ${String(sinSegmentar.estado.ciclo)} ciclos y con cauce, ${String(conCauce.estado.ciclo)}. La primera sigue tardando cinco ciclos enteros, porque el cauce no acorta la latencia individual sino el tiempo entre una retirada y la siguiente.`,
  },
};

export const elDatoAunNoEsta: EscenarioDeCanal = {
  id: 'el-dato-aun-no-esta',
  titulo: 'El dato aún no está',
  invitacion:
    'Cada suma usa el resultado de la anterior y no hay adelantamiento. Toca las burbujas que aparecen en EX para ver qué registro faltaba.',
  configuracion: {
    programa: PROGRAMA_CADENA_RAW,
    segmentado: true,
    adelantamiento: false,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  },
  horizonte: 25,
  fotogramas: [0, 5, 9, 15],
  prediccion: {
    pregunta: '¿Cuántas burbujas de datos detienen esta cadena de cinco instrucciones sin adelantamiento?',
    opciones: [
      'Ninguna, porque se ejecutan en orden',
      'Tres, una por cada dependencia',
      'Seis, dos por cada suma que espera al banco de registros',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const burbujas = final.estado.contadores.burbujasDatos;
      if (burbujas === 0) return 0;
      if (burbujas <= 3) return 1;
      return 2;
    },
    explicacion: ([final]) =>
      `El cauce abre ${String(final.estado.contadores.burbujasDatos)} burbujas de datos y tarda ${String(final.estado.ciclo)} ciclos en total. Sin adelantamiento, cada instrucción que lee el destino de la anterior espera dos ciclos en ID hasta que la productora escribe en WB.`,
  },
};

export const elAtajo: EscenarioDeCanal = {
  id: 'el-atajo',
  titulo: 'El atajo de adelantamiento',
  invitacion:
    'Ejecuta la misma cadena de sumas con el adelantamiento encendido y apagado, y mira de qué etapa sale cada valor adelantado.',
  configuracion: {
    programa: PROGRAMA_CADENA_RAW,
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  },
  comparar: {
    rotulos: ['Con adelantamiento', 'Sin adelantamiento'],
    configuracion: {
      programa: PROGRAMA_CADENA_RAW,
      segmentado: true,
      adelantamiento: false,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    },
  },
  horizonte: 25,
  fotogramas: [0, 4, 9],
  prediccion: {
    pregunta: '¿Cuántas burbujas quedan en esta cadena de sumas al activar el adelantamiento?',
    opciones: [
      'Ninguna: la salida de EX llega a tiempo para la instrucción siguiente',
      'Queda una burbuja por cada suma dependiente',
      'Quedan las mismas burbujas que sin adelantamiento',
    ],
    segun: 'las-dos-historias',
    correcta: ([conAtajo, sinAtajo]) => {
      if (conAtajo.estado.contadores.burbujasDatos === 0) return 0;
      if (conAtajo.estado.contadores.burbujasDatos < sinAtajo.estado.contadores.burbujasDatos) return 1;
      return 2;
    },
    explicacion: ([conAtajo, sinAtajo]) =>
      `Con adelantamiento el programa pasa de ${String(sinAtajo.estado.ciclo)} a ${String(conAtajo.estado.ciclo)} ciclos y de ${String(sinAtajo.estado.contadores.burbujasDatos)} a ${String(conAtajo.estado.contadores.burbujasDatos)} burbujas, gracias a ${String(conAtajo.estado.contadores.adelantamientos)} atajos directos hacia EX.`,
  },
};

export const cargarYUsar: EscenarioDeCanal = {
  id: 'cargar-y-usar',
  titulo: 'Cargar y usar enseguida',
  invitacion:
    'Una carga lee de memoria y la instrucción siguiente suma ese registro. Compara usar el dato al instante con colocar una instrucción independiente en medio.',
  configuracion: {
    programa: PROGRAMA_CARGA_USO,
    datos: [21],
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  },
  comparar: {
    rotulos: ['Uso inmediato', 'Con una instrucción en medio'],
    configuracion: {
      programa: PROGRAMA_CARGA_REORDENADA,
      datos: [21],
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    },
  },
  horizonte: 15,
  fotogramas: [0, 5, 9],
  prediccion: {
    pregunta: '¿Puede evitarse la burbuja tras una carga cuando el adelantamiento está activado?',
    opciones: [
      'Sí: el adelantamiento quita la burbuja aunque el uso vaya justo detrás',
      'Solo si se intercala una instrucción independiente entre la carga y su uso',
      'No: una carga siempre detiene el cauce incluso si se reordena',
    ],
    segun: 'las-dos-historias',
    correcta: ([inmediato, reordenado]) => {
      if (inmediato.estado.contadores.burbujasCargaUso === 0) return 0;
      if (reordenado.estado.contadores.burbujasCargaUso === 0) return 1;
      return 2;
    },
    explicacion: ([inmediato, reordenado]) =>
      `El dato de \`lw\` solo existe al terminar MEM, demasiado tarde para la EX del ciclo siguiente: el uso inmediato sufre ${String(inmediato.estado.contadores.burbujasCargaUso)} burbuja (${String(inmediato.estado.ciclo)} ciclos), mientras que intercalar \`addi\` la elimina por completo (${String(reordenado.estado.ciclo)} ciclos y ${String(reordenado.estado.contadores.burbujasCargaUso)} burbujas).`,
  },
};

export const elSaltoQueVaciaLaTuberia: EscenarioDeCanal = {
  id: 'el-salto-que-vacia-la-tuberia',
  titulo: 'El salto que vacía el cauce',
  invitacion:
    'La bifurcación `beq` se cumple y salta sobre dos instrucciones. Compara cuántas instrucciones ya habían entrado según si el salto se resuelve en EX o en ID.',
  configuracion: {
    programa: PROGRAMA_SALTO,
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  },
  comparar: {
    rotulos: ['Salto resuelto en EX', 'Salto resuelto en ID'],
    configuracion: {
      programa: PROGRAMA_SALTO,
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'id',
      puertoUnicoDeMemoria: false,
    },
  },
  horizonte: 20,
  fotogramas: [0, 5, 10],
  prediccion: {
    pregunta: '¿Cuántas instrucciones buscadas por error hay que anular cuando el salto se toma?',
    opciones: [
      'Ninguna: el cauce detiene IF hasta conocer el salto',
      'Dos si se resuelve en EX y una si se resuelve en ID',
      'Las mismas en los dos casos, porque el programa no cambia',
    ],
    segun: 'las-dos-historias',
    correcta: ([enEx, enId]) => {
      if (enEx.estado.contadores.instruccionesAnuladas === 0) return 0;
      if (
        enEx.estado.contadores.instruccionesAnuladas === 2 &&
        enId.estado.contadores.instruccionesAnuladas === 1
      ) {
        return 1;
      }
      return 2;
    },
    explicacion: ([enEx, enId]) =>
      `Al seguir buscando en \`pc + 4\` antes de resolver el salto, en EX se anulan ${String(enEx.estado.contadores.instruccionesAnuladas)} instrucciones (${String(enEx.estado.ciclo)} ciclos) y en ID solo ${String(enId.estado.contadores.instruccionesAnuladas)} (${String(enId.estado.ciclo)} ciclos). Ninguna de las anuladas llega a escribir en registros ni en memoria.`,
  },
};

export const puertoUnico: EscenarioDeCanal = {
  id: 'puerto-unico',
  titulo: 'Dos etapas pidiendo la misma memoria',
  invitacion:
    'Cuando las instrucciones y los datos comparten un solo puerto de memoria, cada carga en MEM obliga a detener IF. Compáralo con dos puertos separados.',
  configuracion: {
    programa: PROGRAMA_PUERTO_UNICO,
    datos: [12, 30],
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: true,
  },
  comparar: {
    rotulos: ['Un puerto compartido', 'Memorias separadas'],
    configuracion: {
      programa: PROGRAMA_PUERTO_UNICO,
      datos: [12, 30],
      segmentado: true,
      adelantamiento: true,
      resolucionDeSalto: 'ex',
      puertoUnicoDeMemoria: false,
    },
  },
  horizonte: 20,
  fotogramas: [0, 5, 11],
  prediccion: {
    pregunta: '¿Qué ocurre en este programa con dos cargas cuando la memoria tiene un solo puerto?',
    opciones: [
      'Las cargas fallan porque IF ya está usando la memoria',
      'MEM tiene prioridad sobre IF y aparecen dos burbujas estructurales',
      'No ocurre nada porque las cargas usan la ALU',
    ],
    segun: 'las-dos-historias',
    correcta: ([uno, dos]) => {
      if (uno.estado.parada?.causa !== 'fin') return 0;
      if (
        uno.estado.contadores.burbujasEstructurales === 2 &&
        dos.estado.contadores.burbujasEstructurales === 0
      ) {
        return 1;
      }
      return 2;
    },
    explicacion: ([uno, dos]) =>
      `Con un puerto único se abren ${String(uno.estado.contadores.burbujasEstructurales)} burbujas estructurales y el programa acaba en ${String(uno.estado.ciclo)} ciclos, frente a ${String(dos.estado.contadores.burbujasEstructurales)} burbujas y ${String(dos.estado.ciclo)} ciclos con memorias separadas de instrucciones y datos.`,
  },
};

export const libre: EscenarioDeCanal = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Modifica el programa RISC-V, activa o apaga el adelantamiento, cambia la etapa del salto o quita la segmentación para observar registros y memoria paso a paso.',
  configuracion: {
    programa: PROGRAMA_LIBRE,
    datos: [3, 5, 8, 13, 0],
    segmentado: true,
    adelantamiento: true,
    resolucionDeSalto: 'ex',
    puertoUnicoDeMemoria: false,
  },
  horizonte: 60,
  fotogramas: [0, 10, 30],
};

export const escenariosDeCanal = [
  cincoALaVez,
  elDatoAunNoEsta,
  elAtajo,
  cargarYUsar,
  elSaltoQueVaciaLaTuberia,
  puertoUnico,
  libre,
] as const;
