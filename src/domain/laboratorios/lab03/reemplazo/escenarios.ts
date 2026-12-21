/**
 * Las escenas de la mesa de reemplazo de páginas: de la anomalía de Belady con FIFO a la
 * hiperpaginación cuando varios procesos compiten por menos marcos de los que necesitan.
 */
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { conComa, conPuntos, duracion } from '../comun/numeros.ts';
import type { AccionDeReemplazo, ConfiguracionDeReemplazo, EstadoDeReemplazo, Peticion } from './tipos.ts';
import { configurar } from './tipos.ts';

export type EscenarioDeReemplazo = Escenario<ConfiguracionDeReemplazo, EstadoDeReemplazo, AccionDeReemplazo>;

const peticiones = (paginas: readonly number[]): readonly Peticion[] => paginas.map((pagina) => ({ pagina }));

const BELADY = peticiones([1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]);
const OSTEP = peticiones([0, 1, 2, 0, 1, 3, 0, 3, 1, 2, 1]);

const masSitioYPeor: EscenarioDeReemplazo = {
  id: 'mas-sitio-y-peor',
  titulo: 'Más sitio y más fallos',
  invitacion:
    'Recorre la misma lista de doce peticiones con FIFO en tres marcos y en cuatro, y compara cuántos fallos cuenta cada memoria.',
  configuracion: configurar({
    politica: 'fifo',
    marcos: 4,
    peticiones: BELADY,
    detalle: 'peticiones',
  }),
  comparar: {
    rotulos: ['Cuatro marcos', 'Tres marcos'],
    configuracion: configurar({
      politica: 'fifo',
      marcos: 3,
      peticiones: BELADY,
      detalle: 'peticiones',
    }),
  },
  horizonte: 12,
  fotogramas: [0, 6, 12],
  prediccion: {
    pregunta: '¿Qué memoria tiene más fallos de página con FIFO en esta secuencia?',
    opciones: ['La de tres marcos', 'La de cuatro marcos', 'Las dos tienen los mismos fallos'],
    segun: 'las-dos-historias',
    correcta: ([cuatro, tres]) => {
      const f4 = cuatro.estado.cuentas.fallos;
      const f3 = tres.estado.cuentas.fallos;
      if (f3 > f4) return 0;
      return f4 > f3 ? 1 : 2;
    },
    explicacion: ([cuatro, tres]) =>
      `Con cuatro marcos FIFO falla ${conPuntos(cuatro.estado.cuentas.fallos)} veces y con tres, ${conPuntos(tres.estado.cuentas.fallos)}. La intuición supone que añadir RAM nunca empeora, pero FIFO no cumple la propiedad de pila: al guardar una página más en el paso 4, luego echa la página 1 justo antes de volver a usarla.`,
  },
};

const trazaReloj: readonly Peticion[] = [
  { pagina: 1, escritura: true },
  { pagina: 2 },
  { pagina: 3, escritura: true },
  { pagina: 4 },
  { pagina: 2 },
  { pagina: 5 },
];

const elReloj: EscenarioDeReemplazo = {
  id: 'el-reloj',
  titulo: 'La manecilla y las páginas sucias',
  invitacion:
    'Sigue la manecilla paso a paso cuando la memoria se llena de páginas limpias y sucias, y mira cuántas veces tiene que escribir en el disco.',
  configuracion: configurar({
    politica: 'reloj-y-escritura',
    marcos: 3,
    peticiones: trazaReloj,
    detalle: 'pasos',
  }),
  comparar: {
    rotulos: ['Reloj con bit de modificada', 'Reloj simple'],
    configuracion: configurar({
      politica: 'reloj',
      marcos: 3,
      peticiones: trazaReloj,
      detalle: 'pasos',
    }),
  },
  horizonte: 32,
  fotogramas: [0, 8, 16],
  prediccion: {
    pregunta: '¿Qué versión del reloj escribe menos páginas en el disco al terminar la secuencia?',
    opciones: [
      'El reloj con bit de modificada',
      'El reloj simple',
      'Las dos escriben el mismo número de páginas',
    ],
    segun: 'las-dos-historias',
    correcta: ([conBit, simple]) => {
      const e1 = conBit.estado.cuentas.escriturasEnDisco;
      const e2 = simple.estado.cuentas.escriturasEnDisco;
      if (e1 < e2) return 0;
      return e2 < e1 ? 1 : 2;
    },
    explicacion: ([conBit, simple]) =>
      `El reloj con bit de modificada escribe ${conPuntos(conBit.estado.cuentas.escriturasEnDisco)} páginas en el disco (${duracion(conBit.estado.cuentas.ns)}) frente a ${conPuntos(simple.estado.cuentas.escriturasEnDisco)} del reloj simple (${duracion(simple.estado.cuentas.ns)}). Mirar solo el bit de uso echa la primera página sin uso aunque esté sucia; preferir una limpia evita esperar al disco.`,
  },
};

const contraElQueSabeElFuturo: EscenarioDeReemplazo = {
  id: 'contra-el-que-sabe-el-futuro',
  titulo: 'Contra el que conoce el futuro',
  invitacion:
    'Compara la política óptima de Belady con FIFO en la secuencia de OSTEP y fíjate en qué página echa cada una cuando llega la 3.',
  configuracion: configurar({
    politica: 'optima',
    marcos: 3,
    peticiones: OSTEP,
    detalle: 'peticiones',
  }),
  comparar: {
    rotulos: ['Política óptima', 'FIFO'],
    configuracion: configurar({
      politica: 'fifo',
      marcos: 3,
      peticiones: OSTEP,
      detalle: 'peticiones',
    }),
  },
  horizonte: 12,
  fotogramas: [0, 6, 11],
  prediccion: {
    pregunta: '¿Cuántos fallos menos consigue la política óptima que FIFO en esta secuencia?',
    opciones: ['Ninguno, empatan', 'Dos fallos menos', 'Cuatro fallos menos'],
    segun: 'las-dos-historias',
    correcta: ([optima, fifo]) => {
      const diferencia = fifo.estado.cuentas.fallos - optima.estado.cuentas.fallos;
      if (diferencia === 0) return 0;
      return diferencia === 2 ? 1 : 2;
    },
    explicacion: ([optima, fifo]) =>
      `La política óptima termina con ${conPuntos(optima.estado.cuentas.fallos)} fallos y FIFO con ${conPuntos(fifo.estado.cuentas.fallos)}, una diferencia de ${conPuntos(fifo.estado.cuentas.fallos - optima.estado.cuentas.fallos)}. Al llegar la página 3, FIFO echa la 0 solo por haber entrado antes, aunque se pide enseguida; la óptima echa la 2, que es la que más tarda en volver.`,
  },
};

const trazaSucias: readonly Peticion[] = [
  { pagina: 1, escritura: true },
  { pagina: 2 },
  { pagina: 3 },
  { pagina: 1 },
];

const olvidarLasSucias: EscenarioDeReemplazo = {
  id: 'olvidar-las-sucias',
  titulo: 'Echar una página sucia sin guardarla',
  invitacion:
    'Observa qué ocurre cuando el sistema expulsa la página 1 después de escribir en ella sin volcarla antes al disco.',
  configuracion: configurar({
    politica: 'fifo',
    marcos: 2,
    peticiones: trazaSucias,
    escribirSucias: false,
    detalle: 'pasos',
  }),
  comparar: {
    rotulos: ['Sin escribir sucias', 'Escribiendo sucias'],
    configuracion: configurar({
      politica: 'fifo',
      marcos: 2,
      peticiones: trazaSucias,
      escribirSucias: true,
      detalle: 'pasos',
    }),
  },
  horizonte: 12,
  fotogramas: [0, 6, 10],
  prediccion: {
    pregunta: '¿Conserva la página 1 lo que se escribió en ella cuando vuelve a memoria sin escribir sucias?',
    opciones: [
      'Sí, el disco siempre guarda lo último escrito',
      'No, vuelve con la copia vieja del disco y se rompe el invariante',
    ],
    segun: 'las-dos-historias',
    correcta: ([sinGuardar]) => (sinGuardar.estado.cuentas.escriturasPerdidas > 0 ? 1 : 0),
    explicacion: ([sinGuardar, guardando]) =>
      `Sin volcar páginas sucias se pierden ${conPuntos(sinGuardar.estado.cuentas.escriturasPerdidas)} escrituras y el tiempo baja a ${duracion(sinGuardar.estado.cuentas.ns)}, frente a ${duracion(guardando.estado.cuentas.ns)} cuando se escribe en el disco. Ese ahorro es falso porque la página vuelve con datos viejos.`,
  },
};

const trazaConjunto = peticiones([1, 2, 1, 2, 3, 4, 3, 4, 3, 4]);

const conjuntoDeTrabajo: EscenarioDeReemplazo = {
  id: 'conjunto-de-trabajo',
  titulo: 'La ventana del conjunto de trabajo',
  invitacion:
    'El programa cambia de fase: primero usa las páginas 1 y 2 y luego pasa a 3 y 4. Mira cuándo se liberan los marcos viejos según el tamaño de la ventana.',
  configuracion: configurar({
    politica: 'conjunto-de-trabajo',
    marcos: 4,
    peticiones: trazaConjunto,
    ventana: 3,
    primeraVez: 'ceros',
    detalle: 'peticiones',
  }),
  comparar: {
    rotulos: ['Ventana de 3', 'Ventana de 6'],
    configuracion: configurar({
      politica: 'conjunto-de-trabajo',
      marcos: 4,
      peticiones: trazaConjunto,
      ventana: 6,
      primeraVez: 'ceros',
      detalle: 'peticiones',
    }),
  },
  horizonte: 12,
  fotogramas: [0, 5, 10],
  prediccion: {
    pregunta: '¿Con qué ventana quedan menos marcos ocupados de media al terminar las diez peticiones?',
    opciones: ['Con ventana de 3', 'Con ventana de 6', 'Ocupan lo mismo'],
    segun: 'las-dos-historias',
    correcta: ([corta, larga]) => {
      const m1 = corta.estado.cuentas.ocupacion;
      const m2 = larga.estado.cuentas.ocupacion;
      if (m1 < m2) return 0;
      return m2 < m1 ? 1 : 2;
    },
    explicacion: ([corta, larga]) => {
      const n1 = Math.max(1, corta.estado.atendidas.length);
      const n2 = Math.max(1, larga.estado.atendidas.length);
      return `Con ventana de 3 la ocupación media es de ${conComa(corta.estado.cuentas.ocupacion / n1, 1)} marcos, frente a ${conComa(larga.estado.cuentas.ocupacion / n2, 1)} con ventana de 6. Una ventana más corta suelta antes las páginas de la fase anterior, aunque si se acorta demasiado echa páginas que el proceso aún necesita.`;
    },
  },
};

const bucleDeCuatro = peticiones([1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4]);
const cuatroProcesos = ['A', 'B', 'C', 'D'].map((proceso) => ({ proceso, peticiones: bucleDeCuatro }));

const todoElDiaMoviendoPaginas: EscenarioDeReemplazo = {
  id: 'todo-el-dia-moviendo-paginas',
  titulo: 'Todo el día moviendo páginas',
  invitacion:
    'Cuatro procesos necesitan cuatro páginas cada uno, pero la memoria solo tiene doce marcos. Compara dejar correr a los cuatro a la vez con admitir solo tres.',
  configuracion: configurar({
    politica: 'lru',
    marcos: 12,
    programas: cuatroProcesos,
    turno: 4,
    admitidos: 4,
    detalle: 'peticiones',
  }),
  comparar: {
    rotulos: ['Cuatro procesos a la vez', 'Tres admitidos (control de admisión)'],
    configuracion: configurar({
      politica: 'lru',
      marcos: 12,
      programas: cuatroProcesos,
      turno: 4,
      admitidos: 3,
      detalle: 'peticiones',
    }),
  },
  horizonte: 50,
  fotogramas: [0, 16, 48],
  prediccion: {
    pregunta:
      '¿Qué pasa si los cuatro procesos piden a la vez en doce marcos frente a dejar pasar solo tres y esperar al cuarto?',
    opciones: [
      'Con cuatro a la vez acaban antes porque avanzan todos',
      'Con cuatro a la vez fallan casi todas las peticiones y tardan varias veces más',
      'Hacen los mismos fallos porque son las mismas peticiones',
    ],
    segun: 'las-dos-historias',
    correcta: ([todos, tres]) => {
      if (todos.estado.cuentas.fallos === tres.estado.cuentas.fallos) return 2;
      return todos.estado.cuentas.fallos > tres.estado.cuentas.fallos ? 1 : 0;
    },
    explicacion: ([todos, tres]) =>
      `Con los cuatro a la vez hay ${conPuntos(todos.estado.cuentas.fallos)} fallos en ${conPuntos(todos.estado.atendidas.length)} peticiones (${duracion(todos.estado.cuentas.ns)}), porque cada proceso expulsa las páginas del siguiente antes de que vuelva su turno. Al admitir solo tres a la vez los fallos caen a ${conPuntos(tres.estado.cuentas.fallos)} (${duracion(tres.estado.cuentas.ns)}): es la hiperpaginación que describió Denning.`,
  },
};

const libre: EscenarioDeReemplazo = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Cambia la política, el número de marcos o la ventana, suspende procesos y pide páginas a mano para comprobar qué decide cada política.',
  configuracion: configurar({
    politica: 'azar',
    marcos: 4,
    programas: [
      {
        proceso: 'A',
        peticiones: [{ pagina: 1, escritura: true }, { pagina: 2 }, { pagina: 3 }, { pagina: 1 }],
      },
      {
        proceso: 'B',
        peticiones: [{ pagina: 1 }, { pagina: 4, escritura: true }, { pagina: 2 }, { pagina: 1 }],
      },
    ],
    turno: 2,
    detalle: 'pasos',
    semilla: 7,
  }),
  horizonte: 24,
  fotogramas: [0, 8],
};

export const escenariosDeReemplazo = [
  masSitioYPeor,
  elReloj,
  contraElQueSabeElFuturo,
  olvidarLasSucias,
  conjuntoDeTrabajo,
  todoElDiaMoviendoPaginas,
  libre,
] as const satisfies readonly [EscenarioDeReemplazo, ...EscenarioDeReemplazo[]];
