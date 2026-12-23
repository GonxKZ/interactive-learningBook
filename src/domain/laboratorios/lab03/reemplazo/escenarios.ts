/**
 * Las escenas de la mesa de reemplazo de páginas: de la anomalía de Belady con FIFO a la
 * hiperpaginación, cuando varios procesos compiten por menos marcos de los que necesitan.
 *
 * Las frases de las explicaciones que nombran una página concreta se comprueban en
 * `escenarios.prueba.ts` contra lo que hace el motor.
 */
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { duracion } from '../comun/numeros.ts';
import type {
  AccionDeReemplazo,
  Atendida,
  ConfiguracionDeReemplazo,
  EstadoDeReemplazo,
  OpcionesDeReemplazo,
  Peticion,
} from './tipos.ts';
import { configurar } from './tipos.ts';

export type EscenarioDeReemplazo = Escenario<ConfiguracionDeReemplazo, EstadoDeReemplazo, AccionDeReemplazo>;

/** Las peticiones de un proceso, escritas como en los libros: «1,2w,3», con una «w» en las escrituras. */
const pedir = (texto: string): readonly Peticion[] =>
  texto.split(',').map((una) => ({ pagina: Number.parseInt(una, 10), escritura: una.endsWith('w') }));

const enteras = (cuantas: number): readonly AccionDeReemplazo[] =>
  Array.from({ length: cuantas }, () => ({ tipo: 'peticion-entera' }));

/** La opción que toca según cuál de las dos cantidades es mayor. */
function segunCual(primera: number, segunda: number, siLaPrimera: number, siLaSegunda: number): number {
  if (primera === segunda) return 2;
  return primera > segunda ? siLaPrimera : siLaSegunda;
}

const fallosEntre = ({ atendidas }: EstadoDeReemplazo, desde: number, hasta: number): number =>
  atendidas.slice(desde, hasta).filter(({ resultado }) => resultado === 'fallo').length;

const vecesQueSale = ({ atendidas }: EstadoDeReemplazo, pagina: number): number =>
  atendidas.filter(({ expulsada }) => expulsada?.pagina === pagina).length;

/** La primera página que tuvo que salir, o -1 si no salió ninguna. */
const primeraQueSale = ({ atendidas }: EstadoDeReemplazo): number =>
  atendidas.find(({ expulsada }: Atendida) => expulsada !== null)?.expulsada?.pagina ?? -1;

function veces(cuantas: number): string {
  if (cuantas === 0) return 'ninguna';
  return cuantas === 1 ? 'una vez' : `${numeroEscrito(cuantas)} veces`;
}

const DE_BELADY = {
  politica: 'fifo',
  peticiones: pedir('1,2,3,4,1,2,5,1,2,3,4,5'),
  detalle: 'peticiones',
} as const satisfies Partial<OpcionesDeReemplazo>;

const masSitioYPeor: EscenarioDeReemplazo = {
  id: 'mas-sitio-y-peor',
  titulo: 'Más sitio y más fallos',
  invitacion:
    'Las mismas doce peticiones pasan por una memoria de tres marcos y por otra de cuatro. Las dos echan siempre la página que entró antes. Cuenta los fallos de cada una.',
  configuracion: configurar({ ...DE_BELADY, marcos: 3 }),
  comparar: {
    rotulos: ['Tres marcos', 'Cuatro marcos'],
    configuracion: configurar({ ...DE_BELADY, marcos: 4 }),
  },
  horizonte: 12,
  fotogramas: [0, 6, 9, 12],
  prediccion: {
    pregunta: '¿Qué memoria tendrá más fallos de página?',
    opciones: ['La de tres', 'La de cuatro', 'Las dos fallan lo mismo'],
    segun: 'las-dos-historias',
    correcta: ([tres, cuatro]) => segunCual(tres.estado.cuentas.fallos, cuatro.estado.cuentas.fallos, 0, 1),
    explicacion: ([tres, cuatro]) =>
      `Con tres marcos hay ${numeroEscrito(tres.estado.cuentas.fallos)} fallos y con cuatro, ${numeroEscrito(cuatro.estado.cuentas.fallos)}. Con cuatro caben más páginas, pero FIFO solo mira quién entró antes: al llegar la 5 echa la 1, que se pide justo después, y a partir de ahí echa cada página un momento antes de que haga falta. Con LRU esto no puede pasar, porque lo que guarda con cuatro marcos incluye siempre lo que guardaría con tres.`,
  },
};

const LA_MAS_PEDIDA = {
  marcos: 3,
  peticiones: pedir('2,1,3,1,4,1,5,1,6,1,7,1'),
} as const satisfies Partial<OpcionesDeReemplazo>;

const elReloj: EscenarioDeReemplazo = {
  id: 'el-reloj',
  titulo: 'La segunda oportunidad',
  invitacion:
    'La memoria está llena y una de cada dos peticiones es para la página 1. Avanza paso a paso y fíjate en qué hace la manecilla con el bit de uso de cada marco.',
  configuracion: configurar({ ...LA_MAS_PEDIDA, politica: 'reloj' }),
  preparacion: enteras(4),
  comparar: {
    rotulos: ['Reloj', 'FIFO'],
    configuracion: configurar({ ...LA_MAS_PEDIDA, politica: 'fifo' }),
  },
  horizonte: 30,
  fotogramas: [0, 3, 6, 10],
  prediccion: {
    pregunta: '¿Quién echará de la memoria la página 1, la que más se pide?',
    opciones: [
      'El reloj la echa y FIFO no',
      'FIFO la echa y el reloj no',
      'Ninguna de las dos la echa',
      'Las dos la echan',
    ],
    segun: 'las-dos-historias',
    correcta: ([reloj, fifo]) => {
      const conReloj = vecesQueSale(reloj.estado, 1) > 0;
      const conFifo = vecesQueSale(fifo.estado, 1) > 0;
      if (conReloj && conFifo) return 3;
      if (conReloj) return 0;
      return conFifo ? 1 : 2;
    },
    explicacion: ([reloj, fifo]) =>
      `FIFO echa la página 1 ${veces(vecesQueSale(fifo.estado, 1))} y el reloj, ${veces(vecesQueSale(reloj.estado, 1))}. Los dos recorren los marcos en el mismo orden. El reloj, además, mira el bit de uso: si está encendido, lo apaga y pasa de largo, y a la página 1 siempre le da tiempo a que la vuelvan a pedir antes de que la manecilla regrese. FIFO no sabe que se usa tanto.`,
  },
};

const CON_UNA_SUCIA = {
  marcos: 3,
  peticiones: pedir('1w,2,3,4,1,2'),
} as const satisfies Partial<OpcionesDeReemplazo>;

const prefiereLasLimpias: EscenarioDeReemplazo = {
  id: 'prefiere-las-limpias',
  titulo: 'Echar una sucia cuesta el doble',
  invitacion:
    'Se ha escrito en la página 1 y las otras dos están como llegaron del disco. Al pedir la 4, una tiene que salir. Sigue a la manecilla y mira cuánto se espera al disco.',
  configuracion: configurar({ ...CON_UNA_SUCIA, politica: 'reloj-y-escritura' }),
  preparacion: enteras(3),
  comparar: {
    rotulos: ['Mira también el bit de modificada', 'Solo mira el bit de uso'],
    configuracion: configurar({ ...CON_UNA_SUCIA, politica: 'reloj' }),
  },
  horizonte: 20,
  fotogramas: [0, 4, 9],
  prediccion: {
    pregunta: '¿Qué página echará cada manecilla para hacer sitio a la 4?',
    opciones: [
      'Las dos echan la 1, que es la primera que miran',
      'La que mira el bit de modificada echa la 2; la otra, la 1',
      'Las dos echan la 2, porque está limpia',
      'Otra cosa',
    ],
    segun: 'las-dos-historias',
    correcta: ([conBit, simple]) => {
      const salen = [primeraQueSale(conBit.estado), primeraQueSale(simple.estado)].join(' y ');
      const opcion = ['1 y 1', '2 y 1', '2 y 2'].indexOf(salen);
      return opcion < 0 ? 3 : opcion;
    },
    explicacion: ([conBit, simple]) =>
      `La que mira el bit de modificada echa la ${primeraQueSale(conBit.estado)}, que sale sin escribir nada. La otra echa la ${primeraQueSale(simple.estado)} y tiene que guardarla antes en el disco. Al final una ha esperado ${duracion(conBit.estado.cuentas.ns)} y la otra, ${duracion(simple.estado.cuentas.ns)}. No es una ventaja segura: si después se pide la página limpia que salió, hay que volver a leerla, y esa lectura cuesta lo mismo que la escritura que se evitó.`,
  },
};

/** La 2 no se vuelve a pedir: es la única que se puede echar sin tener que traerla otra vez. */
const UNA_NO_VUELVE = {
  marcos: 3,
  peticiones: pedir('1,2,3,1,4,1,3,5,3,4'),
  detalle: 'peticiones',
} as const satisfies Partial<OpcionesDeReemplazo>;

const contraElQueSabeElFuturo: EscenarioDeReemplazo = {
  id: 'contra-el-que-sabe-el-futuro',
  titulo: 'Contra quien conoce el futuro',
  invitacion:
    'La lista de peticiones está entera a la vista, así que puedes decidir como lo haría alguien que conoce el futuro. Piensa qué página echarías al llegar la 4 y luego mira qué hacen la óptima y FIFO.',
  configuracion: configurar({ ...UNA_NO_VUELVE, politica: 'optima' }),
  preparacion: enteras(4),
  comparar: {
    rotulos: ['La óptima', 'FIFO'],
    configuracion: configurar({ ...UNA_NO_VUELVE, politica: 'fifo' }),
  },
  horizonte: 6,
  fotogramas: [0, 1, 6],
  prediccion: {
    pregunta: '¿Qué página conviene echar cuando llega la 4?',
    opciones: ['La 1', 'La 2', 'La 3'],
    segun: 'las-dos-historias',
    correcta: ([optima]) => primeraQueSale(optima.estado) - 1,
    explicacion: ([optima, fifo]) =>
      `La ${primeraQueSale(optima.estado)}, porque nadie la vuelve a pedir. FIFO echa la ${primeraQueSale(fifo.estado)} por llevar más tiempo dentro, y es justo la siguiente que se pide. Al terminar, la óptima ha tenido ${numeroEscrito(optima.estado.cuentas.fallos)} fallos y FIFO, ${numeroEscrito(fifo.estado.cuentas.fallos)}. Ningún sistema real conoce el futuro: la óptima sirve para saber cuánto se podría mejorar como mucho.`,
  },
};

const UNA_ESCRITURA = {
  politica: 'fifo',
  marcos: 2,
  peticiones: pedir('1w,2,3,1'),
} as const satisfies Partial<OpcionesDeReemplazo>;

const olvidarLasSucias: EscenarioDeReemplazo = {
  id: 'olvidar-las-sucias',
  titulo: 'Echar una página sucia sin guardarla',
  invitacion:
    'Este sistema se salta la escritura en el disco para ir más deprisa. Sigue a la página 1, en la que se acaba de escribir, hasta que se vuelve a pedir.',
  configuracion: configurar({ ...UNA_ESCRITURA, escribirSucias: false }),
  preparacion: enteras(2),
  comparar: {
    rotulos: ['Sin guardar las sucias', 'Guardándolas'],
    configuracion: configurar(UNA_ESCRITURA),
  },
  horizonte: 6,
  fotogramas: [0, 2, 6],
  prediccion: {
    pregunta: '¿Qué contendrá la página 1 cuando vuelva a la memoria?',
    opciones: ['Lo que se escribió en ella', 'Lo que tenía antes de la escritura'],
    segun: 'las-dos-historias',
    correcta: ([olvidando]) => (olvidando.estado.cuentas.escriturasPerdidas > 0 ? 1 : 0),
    explicacion: ([olvidando, guardando]) =>
      `Se lee la copia del disco, que nadie había puesto al día, y lo escrito se ha perdido. El programa no recibe ningún error: sigue con un dato viejo sin saberlo. A cambio ha terminado en ${duracion(olvidando.estado.cuentas.ns)} y no en ${duracion(guardando.estado.cuentas.ns)}. Para eso está el bit de modificada: dice qué páginas hay que guardar y cuáles pueden salir sin escribir nada.`,
  },
};

const VUELTAS_A_CINCO = {
  politica: 'lru',
  peticiones: pedir('1w,2w,3w,4w,5w,1w,2w,3w,4w,5w,1w,2w,3w,4w,5w'),
  primeraVez: 'ceros',
  detalle: 'peticiones',
} as const satisfies Partial<OpcionesDeReemplazo>;

const faltaUnSoloMarco: EscenarioDeReemplazo = {
  id: 'falta-un-solo-marco',
  titulo: 'Falta un solo marco',
  invitacion:
    'Un programa escribe en cinco páginas, una detrás de otra, y vuelve a empezar. A una memoria le falta un marco para que quepan todas y a la otra no le falta ninguno.',
  configuracion: configurar({ ...VUELTAS_A_CINCO, marcos: 4 }),
  comparar: {
    rotulos: ['Cuatro marcos', 'Cinco marcos'],
    configuracion: configurar({ ...VUELTAS_A_CINCO, marcos: 5 }),
  },
  horizonte: 15,
  fotogramas: [0, 5, 10, 15],
  prediccion: {
    pregunta: '¿Cuántos fallos habrá en la segunda vuelta con cuatro marcos?',
    opciones: [
      'Uno: el de la página que no cabe',
      'Dos: la que no cabe y la que sale para hacerle sitio',
      'Cinco: fallan todas las peticiones',
      'Ninguno',
    ],
    segun: 'las-dos-historias',
    correcta: ([cuatro]) => {
      const fallos = fallosEntre(cuatro.estado, 5, 10);
      if (fallos === 0) return 3;
      return fallos > 2 ? 2 : fallos - 1;
    },
    explicacion: ([cuatro, cinco]) =>
      `Fallan ${numeroEscrito(fallosEntre(cuatro.estado, 5, 10))} de 5. LRU echa la página que lleva más tiempo sin usarse, y en un bucle esa es siempre la próxima que se va a pedir. Con cuatro marcos el programa espera ${duracion(cuatro.estado.cuentas.ns)}; con cinco no toca el disco y termina en ${duracion(cinco.estado.cuentas.ns)}. Por eso un programa que iba bien se vuelve lentísimo de golpe, y no poco a poco, al crecer un poco sus datos.`,
  },
};

const DOS_FASES = {
  politica: 'conjunto-de-trabajo',
  marcos: 4,
  peticiones: pedir('1,2,3,1,2,3,1,2,3,4,5,4,5,4,5'),
  detalle: 'peticiones',
} as const satisfies Partial<OpcionesDeReemplazo>;

const conjuntoDeTrabajo: EscenarioDeReemplazo = {
  id: 'conjunto-de-trabajo',
  titulo: 'Guardar solo lo que se está usando',
  invitacion:
    'Cada memoria guarda las páginas de las últimas peticiones y suelta las demás. El programa da vueltas a las páginas 1, 2 y 3 y luego cambia a la 4 y la 5. Mira cuándo queda libre cada marco.',
  configuracion: configurar({ ...DOS_FASES, ventana: 3 }),
  comparar: {
    rotulos: ['Las 3 últimas peticiones', 'Las 2 últimas peticiones'],
    configuracion: configurar({ ...DOS_FASES, ventana: 2 }),
  },
  horizonte: 15,
  fotogramas: [0, 3, 9, 12, 15],
  prediccion: {
    pregunta: '¿Cuántas de las nueve primeras peticiones fallarán con cada ventana, si nunca faltan marcos?',
    opciones: [
      'La de 2 falla tres veces y la de 3, las nueve',
      'La de 3 falla tres veces y la de 2, las nueve',
      'Tres veces cada una: solo falla la primera vez que se pide cada página',
    ],
    segun: 'las-dos-historias',
    correcta: ([tres, dos]) => segunCual(fallosEntre(tres.estado, 0, 9), fallosEntre(dos.estado, 0, 9), 0, 1),
    explicacion: ([tres, dos]) =>
      `Con la ventana de 3 hay ${numeroEscrito(fallosEntre(tres.estado, 0, 9))} fallos y con la de 2, ${numeroEscrito(fallosEntre(dos.estado, 0, 9))}. El programa usa tres páginas a la vez, y una ventana de 2 suelta cada una justo antes de que se vuelva a pedir, aunque haya marcos vacíos. Denning llama a esas páginas el conjunto de trabajo. Cuando el programa pasa a la 4 y la 5, las viejas salen solas y sus marcos quedan libres para otros procesos.`,
  },
};

const CUATRO_PROCESOS = {
  politica: 'lru',
  marcos: 12,
  programas: ['A', 'B', 'C', 'D'].map((proceso) => ({
    proceso,
    peticiones: pedir('1,2,3,4,1,2,3,4,1,2,3,4'),
  })),
  turno: 4,
  detalle: 'peticiones',
} as const satisfies OpcionesDeReemplazo;

const todoElDiaMoviendoPaginas: EscenarioDeReemplazo = {
  id: 'todo-el-dia-moviendo-paginas',
  titulo: 'Todo el día moviendo páginas',
  invitacion:
    'Cuatro procesos dan vueltas a cuatro páginas cada uno, y la memoria tiene doce marcos. Déjalos correr un rato. Después suspende uno y mira qué les pasa a los otros tres.',
  configuracion: configurar({ ...CUATRO_PROCESOS, admitidos: 4 }),
  comparar: {
    rotulos: ['Los cuatro a la vez', 'Tres a la vez'],
    configuracion: configurar({ ...CUATRO_PROCESOS, admitidos: 3 }),
  },
  horizonte: 48,
  fotogramas: [0, 16, 32, 48],
  prediccion: {
    pregunta: '¿Cómo terminarán antes los cuatro procesos?',
    opciones: [
      'Los cuatro a la vez, porque todos avanzan',
      'Tres a la vez, y el cuarto espera',
      'Tardan lo mismo: las peticiones son las mismas',
    ],
    segun: 'las-dos-historias',
    correcta: ([cuatro, tres]) => segunCual(cuatro.estado.cuentas.ns, tres.estado.cuentas.ns, 1, 0),
    explicacion: ([cuatro, tres]) =>
      `Los cuatro a la vez necesitan ${duracion(cuatro.estado.cuentas.ns)} y fallan en ${numeroEscrito(cuatro.estado.cuentas.fallos)} de ${numeroEscrito(cuatro.estado.atendidas.length)} peticiones. Haciendo esperar al cuarto bastan ${duracion(tres.estado.cuentas.ns)}, con ${numeroEscrito(tres.estado.cuentas.fallos)} fallos. Entre todos usan dieciséis páginas y solo hay doce marcos: cuando a un proceso le vuelve a tocar, los demás ya le han echado las suyas. A esto se le llama hiperpaginación, y se arregla con menos procesos a la vez o con más memoria.`,
  },
};

const libre: EscenarioDeReemplazo = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Escribe tus propias peticiones, cambia la política y los marcos, suspende procesos o pide tú una página. Prueba a encontrar otra lista en la que FIFO empeore al darle un marco más.',
  configuracion: configurar({
    politica: 'azar',
    marcos: 4,
    programas: [
      { proceso: 'A', peticiones: pedir('1w,2,3,1') },
      { proceso: 'B', peticiones: pedir('1,4w,2,1') },
    ],
    turno: 2,
    semilla: 7,
    sePide: true,
  }),
  horizonte: 24,
  fotogramas: [0, 8],
};

export const escenariosDeReemplazo = [
  masSitioYPeor,
  elReloj,
  prefiereLasLimpias,
  contraElQueSabeElFuturo,
  olvidarLasSucias,
  faltaUnSoloMarco,
  conjuntoDeTrabajo,
  todoElDiaMoviendoPaginas,
  libre,
] as const satisfies readonly [EscenarioDeReemplazo, ...EscenarioDeReemplazo[]];
