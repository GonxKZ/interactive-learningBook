/**
 * Escenas de la mesa `lab02/orden` para el volumen 1 (`orden-de-la-memoria`) y el volumen 6
 * (`modelos-de-memoria-reales`). Todas las preguntas con `segun: 'todas-las-historias'` se
 * contestan recorriendo el espacio completo de intercalados y vaciados del motor.
 */
import type { Escenario, Finales } from '#dominio/laboratorios/nucleo/motor.ts';
import { claveDeFinal } from './motor.ts';
import type { AccionDeOrden, ConfiguracionDeOrden, EstadoDeOrden, ProgramaDeHilo } from './motor.ts';

type EscenaOrden = Escenario<ConfiguracionDeOrden, EstadoDeOrden, AccionDeOrden>;

export function apareceFinal(finales: Finales<EstadoDeOrden>, objetivo: string): boolean {
  return finales.some(({ estado }) => claveDeFinal(estado) === objetivo);
}

export function contarFinalesDistintos(finales: Finales<EstadoDeOrden>): number {
  return new Set(finales.map(({ estado }) => claveDeFinal(estado))).size;
}

export function indiceSiAparece(aparece: boolean): 0 | 1 {
  return aparece ? 0 : 1;
}

const HILOS_SB: readonly ProgramaDeHilo[] = [
  {
    nombre: 'Hilo 0',
    instrucciones: [
      { tipo: 'escribir', variable: 'x', valor: 1 },
      { tipo: 'leer', registro: 'r1', variable: 'y' },
    ],
  },
  {
    nombre: 'Hilo 1',
    instrucciones: [
      { tipo: 'escribir', variable: 'y', valor: 1 },
      { tipo: 'leer', registro: 'r2', variable: 'x' },
    ],
  },
];

const HILOS_SB_MFENCE: readonly ProgramaDeHilo[] = [
  {
    nombre: 'Hilo 0',
    instrucciones: [
      { tipo: 'escribir', variable: 'x', valor: 1 },
      { tipo: 'mfence' },
      { tipo: 'leer', registro: 'r1', variable: 'y' },
    ],
  },
  {
    nombre: 'Hilo 1',
    instrucciones: [
      { tipo: 'escribir', variable: 'y', valor: 1 },
      { tipo: 'mfence' },
      { tipo: 'leer', registro: 'r2', variable: 'x' },
    ],
  },
];

const HILOS_SB_LOCK: readonly ProgramaDeHilo[] = [
  {
    nombre: 'Hilo 0',
    instrucciones: [
      { tipo: 'lock-xchg', registro: 't0', variable: 'x', valor: 1 },
      { tipo: 'leer', registro: 'r1', variable: 'y' },
    ],
  },
  {
    nombre: 'Hilo 1',
    instrucciones: [
      { tipo: 'lock-xchg', registro: 't1', variable: 'y', valor: 1 },
      { tipo: 'leer', registro: 'r2', variable: 'x' },
    ],
  },
];

const losDosVenCero: EscenaOrden = {
  id: 'los-dos-ven-cero',
  titulo: 'Los dos ven cero (Store Buffering)',
  invitacion:
    'Elige el orden en que corren los hilos y se vacían sus bandejas de salida para conseguir que ambos lean cero.',
  configuracion: {
    modelo: 'tso',
    variables: ['x', 'y'],
    hilos: HILOS_SB,
    mostrarCaches: false,
  },
  comparar: {
    rotulos: ['x86-TSO (con bandeja)', 'Consistencia secuencial'],
    configuracion: {
      modelo: 'sc',
      variables: ['x', 'y'],
      hilos: HILOS_SB,
      mostrarCaches: false,
    },
  },
  horizonte: 8,
  fotogramas: [0, 2, 4, 6],
  prediccion: {
    pregunta: '¿Pueden leer cero los dos hilos a la vez bajo x86-TSO?',
    opciones: ['Sí, si las dos escrituras esperan en sus bandejas', 'No, al menos uno verá un uno'],
    segun: 'todas-las-historias',
    correcta: (finales) => indiceSiAparece(apareceFinal(finales, 'r1=0,r2=0')),
    explicacion: (finales) =>
      `El modelo explora todas las historias y halla ${contarFinalesDistintos(finales)} resultados distintos, incluido \`r1=0,r2=0\`, que ocurre cuando cada hilo lee antes de vaciar la escritura del otro.`,
  },
};

const conUnaBarrera: EscenaOrden = {
  id: 'con-una-barrera',
  titulo: 'Con una barrera MFENCE',
  invitacion:
    'Cada hilo inserta `MFENCE` entre su escritura y su lectura. Intenta obtener `r1=0,r2=0`: verás que la barrera bloquea la lectura hasta vaciar la bandeja.',
  configuracion: {
    modelo: 'tso',
    variables: ['x', 'y'],
    hilos: HILOS_SB_MFENCE,
    mostrarCaches: false,
  },
  comparar: {
    rotulos: ['Con MFENCE', 'Sin barrera'],
    configuracion: {
      modelo: 'tso',
      variables: ['x', 'y'],
      hilos: HILOS_SB,
      mostrarCaches: false,
    },
  },
  horizonte: 10,
  fotogramas: [0, 2, 5, 8],
  prediccion: {
    pregunta: '¿Sigue siendo posible que ambos hilos lean cero cuando los dos ejecutan MFENCE?',
    opciones: [
      'Sí, porque las bandejas siguen existiendo',
      'No, MFENCE obliga a vaciar la bandeja antes de leer',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => indiceSiAparece(apareceFinal(finales, 'r1=0,r2=0')),
    explicacion: (finales) =>
      `Recorriendo todas las historias solo aparecen ${contarFinalesDistintos(finales)} resultados posibles y ninguno es \`r1=0,r2=0\`, porque el primer hilo que cruza \`MFENCE\` ya ha publicado su escritura en memoria.`,
  },
};

const sbConValla: EscenaOrden = {
  id: 'sb-con-valla',
  titulo: 'Store Buffering con prefijo LOCK',
  invitacion:
    'Sustituye los almacenamientos normales por `LOCK XCHG`: la instrucción atómica vacía la bandeja y ordena la escritura con la lectura siguiente.',
  configuracion: {
    modelo: 'tso',
    variables: ['x', 'y'],
    hilos: HILOS_SB_LOCK,
    mostrarCaches: false,
  },
  comparar: {
    rotulos: ['Con LOCK XCHG', 'Con MOV sin barrera'],
    configuracion: {
      modelo: 'tso',
      variables: ['x', 'y'],
      hilos: HILOS_SB,
      mostrarCaches: false,
    },
  },
  horizonte: 8,
  fotogramas: [0, 2, 4],
  prediccion: {
    pregunta: '¿Puede ocurrir r1 = 0 y r2 = 0 cuando ambas escrituras usan LOCK XCHG?',
    opciones: ['Sí', 'No, LOCK ordena la escritura en memoria antes de la lectura'],
    segun: 'todas-las-historias',
    correcta: (finales) =>
      indiceSiAparece(
        finales.some(({ estado }) => {
          const r1 = estado.hilos[0]?.registros.find((r) => r.nombre === 'r1')?.valor;
          const r2 = estado.hilos[1]?.registros.find((r) => r.nombre === 'r2')?.valor;
          return r1 === 0 && r2 === 0;
        }),
      ),
    explicacion: (finales) =>
      `Todas las ejecuciones producen ${contarFinalesDistintos(finales)} finales y en ninguno coinciden \`r1=0\` y \`r2=0\`, porque \`LOCK XCHG\` compromete el valor directamente en la memoria compartida.`,
  },
};

const avisarConUnaBandera: EscenaOrden = {
  id: 'avisar-con-una-bandera',
  titulo: 'Avisar con una bandera (Message Passing)',
  invitacion:
    'El hilo 0 escribe el dato `x = 1` y luego la bandera `y = 1`; el hilo 1 lee primero la bandera y después el dato. Comprueba si la cola FIFO impide ver la bandera nueva con el dato viejo.',
  configuracion: {
    modelo: 'tso',
    variables: ['x', 'y'],
    hilos: [
      {
        nombre: 'Hilo 0',
        instrucciones: [
          { tipo: 'escribir', variable: 'x', valor: 1 },
          { tipo: 'escribir', variable: 'y', valor: 1 },
        ],
      },
      {
        nombre: 'Hilo 1',
        instrucciones: [
          { tipo: 'leer', registro: 'r1', variable: 'y' },
          { tipo: 'leer', registro: 'r2', variable: 'x' },
        ],
      },
    ],
    mostrarCaches: false,
  },
  horizonte: 8,
  fotogramas: [0, 2, 4, 6],
  prediccion: {
    pregunta: '¿Puede el hilo 1 ver la bandera y = 1 y después leer el dato viejo x = 0 en x86-TSO?',
    opciones: ['Sí, las escrituras pueden llegar desordenadas', 'No, la bandeja FIFO entrega x antes que y'],
    segun: 'todas-las-historias',
    correcta: (finales) => indiceSiAparece(apareceFinal(finales, 'r1=1,r2=0')),
    explicacion: (finales) =>
      `Entre los ${contarFinalesDistintos(finales)} resultados posibles no aparece \`r1=1,r2=0\`: como la bandeja de salida es FIFO, cuando \`y=1\` llega a la memoria, \`x=1\` ya ha salido antes.`,
  },
};

const cuatroQueNoSePonenDeAcuerdo: EscenaOrden = {
  id: 'cuatro-que-no-se-ponen-de-acuerdo',
  titulo: 'Cuatro que no se ponen de acuerdo (IRIW)',
  invitacion:
    'Dos escritores publican `x = 1` e `y = 1` por separado y dos lectores los observan en orden opuesto. Busca si en x86-TSO pueden discrepar sobre qué escritura ocurrió primero.',
  configuracion: {
    modelo: 'tso',
    variables: ['x', 'y'],
    hilos: [
      { nombre: 'Hilo 0', instrucciones: [{ tipo: 'escribir', variable: 'x', valor: 1 }] },
      { nombre: 'Hilo 1', instrucciones: [{ tipo: 'escribir', variable: 'y', valor: 1 }] },
      {
        nombre: 'Hilo 2',
        instrucciones: [
          { tipo: 'leer', registro: 'r1', variable: 'x' },
          { tipo: 'leer', registro: 'r2', variable: 'y' },
        ],
      },
      {
        nombre: 'Hilo 3',
        instrucciones: [
          { tipo: 'leer', registro: 'r3', variable: 'y' },
          { tipo: 'leer', registro: 'r4', variable: 'x' },
        ],
      },
    ],
    mostrarCaches: false,
  },
  horizonte: 10,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿Pueden ver el hilo 2 y el hilo 3 las escrituras de x e y en órdenes contrarios en x86-TSO?',
    opciones: [
      'Sí, cada uno lee desde su caché',
      'No, la memoria compartida impone un orden único de escrituras visibles',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => indiceSiAparece(apareceFinal(finales, 'r1=1,r2=0,r3=1,r4=0')),
    explicacion: (finales) =>
      `De los ${contarFinalesDistintos(finales)} finales alcanzables ninguno es \`r1=1,r2=0,r3=1,r4=0\`, porque en x86-TSO toda escritura ajena se hace visible a todos los demás hilos en el mismo instante al salir de su bandeja.`,
  },
};

const coherenteYAunAsi: EscenaOrden = {
  id: 'coherente-y-aun-asi',
  titulo: 'Cachés coherentes, y aun así sale cero',
  invitacion:
    'Vigila el estado MESI de las cachés mientras ejecutas Store Buffering: la coherencia SWMR nunca se rompe y sin embargo ambos hilos pueden leer cero.',
  configuracion: {
    modelo: 'tso',
    variables: ['x', 'y'],
    hilos: HILOS_SB,
    mostrarCaches: true,
  },
  horizonte: 8,
  fotogramas: [0, 2, 4, 6],
  prediccion: {
    pregunta: '¿Impide la coherencia MESI de las cachés que los dos hilos lean cero en esta escena?',
    opciones: [
      'No, el resultado r1 = 0 y r2 = 0 sigue ocurriendo con cachés coherentes',
      'Sí, la coherencia obliga a ver consistencia secuencial',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => indiceSiAparece(apareceFinal(finales, 'r1=0,r2=0')),
    explicacion: (finales) =>
      `Las cachés cumplen el invariante SWMR en todos los pasos y aun así aparecen los ${contarFinalesDistintos(finales)} resultados, incluido \`r1=0,r2=0\`: la coherencia gobierna cada dirección por separado, pero las bandejas retienen las escrituras antes de llegar a la caché.`,
  },
};

const libre: EscenaOrden = {
  id: 'libre',
  titulo: 'Libre (reenvío en n6)',
  invitacion:
    'La prueba n6 de Loewenstein y Sewell: el hilo 0 escribe `x = 1`, lee su propio `x` por reenvío y luego lee `y`; el hilo 1 escribe `y = 2` y `x = 2`. Explora el intercalado y el vaciado de las bandejas.',
  configuracion: {
    modelo: 'tso',
    variables: ['x', 'y'],
    hilos: [
      {
        nombre: 'Hilo 0',
        instrucciones: [
          { tipo: 'escribir', variable: 'x', valor: 1 },
          { tipo: 'leer', registro: 'r1', variable: 'x' },
          { tipo: 'leer', registro: 'r2', variable: 'y' },
        ],
      },
      {
        nombre: 'Hilo 1',
        instrucciones: [
          { tipo: 'escribir', variable: 'y', valor: 2 },
          { tipo: 'escribir', variable: 'x', valor: 2 },
        ],
      },
    ],
    mostrarCaches: false,
  },
  horizonte: 10,
  fotogramas: [0, 3, 6, 8],
};

export const escenariosDeOrden: readonly [EscenaOrden, ...EscenaOrden[]] = [
  losDosVenCero,
  conUnaBarrera,
  sbConValla,
  avisarConUnaBandera,
  cuatroQueNoSePonenDeAcuerdo,
  coherenteYAunAsi,
  libre,
];
