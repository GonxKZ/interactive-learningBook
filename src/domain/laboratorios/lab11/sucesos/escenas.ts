/** Las escenas de la mesa. Todas tienen cien conexiones abiertas, y en todas hablan los mismos doce clientes. */
import type { Escenario, Final, Mesa } from '../../nucleo/motor.ts';
import { contar, enCifras, enTiempo } from './narrar.ts';
import { buferes, contestadas, olvidadas, sinRespuesta } from './piezas.ts';
import type {
  AccionDeSucesos,
  Conexion,
  ConfiguracionDeSucesos,
  EstadoDeSucesos,
  Peticion,
  SucesoDeSucesos,
} from './tipos.ts';

type Escena = Escenario<ConfiguracionDeSucesos, EstadoDeSucesos, AccionDeSucesos>;

/** Los que hablan, contando desde 1, en el orden en que lo hacen. Van de tres en tres, cada 100 µs. */
const LOS_QUE_HABLAN = [1, 14, 37, 52, 8, 93, 61, 25, 70, 46, 88, 19] as const;
const POR_TANDA = 3;
const ENTRE_TANDAS = 100;
const BYTES = 300;

/** Las doce peticiones. `cambios` dice qué tiene de especial alguna, según el puesto en que habla. */
const doce = (
  cambios: (puesto: number) => {
    readonly bytes?: number;
    readonly disco?: number;
    readonly calculo?: number;
  },
): readonly Peticion[] =>
  LOS_QUE_HABLAN.map((numero, puesto) => {
    const { bytes = BYTES, disco = 0, calculo = 0 } = cambios(puesto);
    const en = ENTRE_TANDAS * (1 + Math.floor(puesto / POR_TANDA));
    return { conexion: numero - 1, trozos: [{ en, bytes }], disco, calculo };
  });

const CIEN: ConfiguracionDeSucesos = {
  modo: 'reactor',
  conexiones: 100,
  hilos: 1,
  grupo: 0,
  nucleos: 4,
  aviso: 'nivel',
  apurar: false,
  avisosPorVez: 64,
  bufer: 512,
  peticiones: doce(() => ({})),
};

/** Una espera larga al lado de un cambio de hilo: cinco milisegundos. */
const LARGO = 5000;
const BYTES_DE_MAS = 900;

const DISCO_AL_PRINCIPIO = doce((puesto) => (puesto === 0 ? { disco: LARGO } : {}));
const CALCULO_AL_PRINCIPIO = doce((puesto) => (puesto === 0 ? { calculo: LARGO } : {}));
const UNO_LARGO_POR_TANDA = doce((puesto) => (puesto % POR_TANDA === 1 ? { bytes: BYTES_DE_MAS } : {}));

const loQueEspero = ({ completa, contestada }: Conexion): number =>
  completa === null || contestada === null ? 0 : contestada - completa;

/** Los que han tardado más de un milisegundo en tener respuesta, sin contar al que pidió algo largo. */
const esperanDeMas = ({ estado }: Final<EstadoDeSucesos>): number =>
  estado.conexiones.filter((una) => una.disco + una.calculo === 0 && loQueEspero(una) > 1000).length;

const elQueMasEspera = ({ estado }: Final<EstadoDeSucesos>): number =>
  Math.max(...estado.conexiones.filter((una) => una.disco + una.calculo === 0).map(loQueEspero));

const elegir = (...casos: readonly boolean[]): number => {
  const cual = casos.indexOf(true);
  return cual === -1 ? casos.length : cual;
};

const LIBRE: Escena = {
  id: 'libre',
  titulo: 'A tu aire',
  invitacion:
    'Haz hablar a la conexión que quieras. Prueba a dejar una petición a medias, o a pedir dos cosas que tarden a la vez, y mira a quién le toca esperar.',
  configuracion: { ...CIEN, grupo: 2, peticiones: doce((puesto) => (puesto === 4 ? { disco: LARGO } : {})) },
  horizonte: 80,
  fotogramas: [0, 12, 30],
};

export const ESCENAS: Mesa<
  ConfiguracionDeSucesos,
  EstadoDeSucesos,
  AccionDeSucesos,
  SucesoDeSucesos
>['escenarios'] = [
  {
    id: 'uno-detras-de-otro',
    titulo: 'Uno detrás de otro',
    invitacion:
      'Hay cien clientes conectados y un solo hilo, que atiende las conexiones en orden y no suelta una hasta contestarla. Sigue al hilo cuando acabe con la primera.',
    configuracion: { ...CIEN, modo: 'hilo-por-cliente', hilos: 1 },
    horizonte: 40,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿A cuántos de los doce clientes que van a preguntar algo contestará este servidor?',
      opciones: ['A los doce, uno detrás de otro', 'Solo al primero', 'A ninguno'],
      correcta: ([{ estado }]) => {
        const cuantos = contestadas(estado);
        return elegir(cuantos === LOS_QUE_HABLAN.length, cuantos === 1);
      },
      explicacion: ([{ estado }]) =>
        `Contesta a ${contar(contestadas(estado), 'cliente', 'clientes')}. Después pasa a la conexión 2, que está abierta y callada, y el hilo se duerme esperando a que ese cliente diga algo. Los otros ${enCifras(sinRespuesta(estado))} ya han preguntado y sus bytes están en el sistema, pero no hay nadie que los mire. No falta procesador: está sin hacer nada.`,
    },
    fotogramas: [0, 4, 15],
  },
  {
    id: 'un-hilo-por-cliente',
    titulo: 'Un hilo para cada uno',
    invitacion:
      'La salida más directa: cien clientes, cien hilos. Cada uno duerme hasta que habla el suyo, y así nadie espera por culpa de otro. Fíjate en cuántos están despiertos.',
    configuracion: { ...CIEN, modo: 'hilo-por-cliente', hilos: 100 },
    horizonte: 80,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuántos de los cien hilos llegarán a estar despiertos a la vez?',
      opciones: ['Los cien', 'Doce, uno por cada cliente que pregunta', 'Tres'],
      correcta: ([{ estado }]) =>
        elegir(
          estado.despiertosALaVez === estado.hilos.length,
          estado.despiertosALaVez === LOS_QUE_HABLAN.length,
        ),
      explicacion: ([{ estado }]) =>
        `Como mucho, ${enCifras(estado.despiertosALaVez)}: los que hablan en el mismo momento. Los demás hilos existen solo para esperar. Dormidos no gastan procesador, pero cada uno tiene 8 MiB de direcciones reservados para su pila, 800 en total, y cada vez que uno despierta hay que cambiar de hilo. En esta mesa eso cuesta 5 µs, y leer el mensaje, 2.`,
    },
    fotogramas: [0, 3, 12, 48],
  },
  {
    id: 'avisame-cuando-haya',
    titulo: 'Avísame cuando haya algo',
    invitacion:
      'Ahora un solo hilo pregunta por las cien conexiones a la vez, y el sistema le contesta con la lista de las que tienen algo que leer. A este reparto se le llama reactor. Compáralo con el de los cien hilos.',
    configuracion: CIEN,
    comparar: {
      rotulos: ['Un hilo y una lista de avisos', 'Cien hilos'],
      configuracion: { ...CIEN, modo: 'hilo-por-cliente', hilos: 100 },
    },
    horizonte: 80,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿En cuál de los dos servidores se despierta más veces un hilo para contestar a los doce?',
      opciones: [
        'En el de un solo hilo, que tiene que hacerlo todo',
        'En el de los cien hilos',
        'En los dos las mismas: una por cliente',
      ],
      correcta: ([uno, cien]) =>
        elegir(
          uno.estado.despertares > cien.estado.despertares,
          uno.estado.despertares < cien.estado.despertares,
        ),
      explicacion: ([uno, cien]) =>
        `Con cien hilos, ${enCifras(cien.estado.despertares)} veces: una por cliente. Con uno, ${enCifras(uno.estado.despertares)}: una por tanda, porque al despertar recoge juntos todos los avisos que haya. Lo que se paga es la cola. El último de cada tanda espera ${enTiempo(elQueMasEspera(uno))}, y con un hilo para él solo serían ${enTiempo(elQueMasEspera(cien))}.`,
    },
    fotogramas: [0, 4, 11, 44],
  },
  {
    id: 'avisa-una-sola-vez',
    titulo: 'El aviso que no se repite',
    invitacion:
      'Cuatro clientes mandan 900 bytes, y el programa lee 512 cada vez. En un servidor el sistema repite el aviso mientras quede algo sin leer. En el otro avisa solo cuando llega algo nuevo.',
    configuracion: { ...CIEN, aviso: 'flanco', peticiones: UNO_LARGO_POR_TANDA },
    comparar: {
      rotulos: ['Avisa una vez por llegada', 'Avisa mientras quede algo'],
      configuracion: { ...CIEN, peticiones: UNO_LARGO_POR_TANDA },
    },
    horizonte: 80,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta:
        '¿Qué les pasa a los cuatro clientes que han mandado 900 bytes cuando el sistema avisa una sola vez?',
      opciones: [
        'Reciben la respuesta un poco más tarde que los demás',
        'Se quedan esperando para siempre',
        'Pierden los bytes que no cabían',
      ],
      correcta: ([una]) =>
        elegir(sinRespuesta(una.estado) === 0, olvidadas(una.estado).length === sinRespuesta(una.estado)),
      explicacion: ([una, otra]) =>
        `Los ${enCifras(olvidadas(una.estado).length)} se quedan sin respuesta. El hilo leyó 512 bytes, vio que faltaban y se fue a dormir hasta el siguiente aviso. Los otros 388 ya habían llegado, así que no habrá otro aviso: el servidor espera al cliente y el cliente espera al servidor. Con el aviso repetido contesta a los ${enCifras(contestadas(otra.estado))}. Quien elige el aviso único tiene que leer hasta que no quede nada.`,
    },
    fotogramas: [0, 6, 40],
  },
  {
    id: 'avisame-cuando-este',
    titulo: 'Avísame cuando esté hecho',
    invitacion:
      'El programa deja pedidas de antemano las cien lecturas, cada una con su búfer. El sistema copia lo que llega y avisa cuando ya está dentro. A este reparto se le llama proactor. Mira los dos servidores a la vez, con las mismas llegadas.',
    configuracion: { ...CIEN, modo: 'proactor' },
    comparar: { rotulos: ['Avísame cuando esté', 'Avísame cuando haya'], configuracion: CIEN },
    horizonte: 80,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántas veces llama al sistema el que deja pedidas las lecturas, comparado con el otro?',
      opciones: [
        'Las mismas, porque tiene que leer y contestar lo mismo',
        'Más, porque primero pide y luego recoge',
        'Menos de la mitad',
      ],
      correcta: ([este, haya]) =>
        elegir(
          este.estado.llamadas === haya.estado.llamadas,
          este.estado.llamadas > haya.estado.llamadas,
          este.estado.llamadas * 2 < haya.estado.llamadas,
        ),
      explicacion: ([este, haya]) =>
        `${enCifras(este.estado.llamadas)} llamadas frente a ${enCifras(haya.estado.llamadas)}. En cada una entrega juntas todas las respuestas y recoge juntas todas las lecturas. También se paga algo: el que pide por adelantado tiene un búfer ocupado por cada cliente conectado, y al acabar siguen apartados ${enCifras(buferes(este.estado))} para gente que no ha dicho nada. El otro aparta uno cuando el cliente ya ha hablado.`,
    },
    fotogramas: [0, 4, 8, 24],
  },
  {
    id: 'el-que-lo-atasca-todo',
    titulo: 'El que lo atasca todo',
    invitacion:
      'El primer cliente pide algo que está en el disco, y el disco tarda 5 ms. Los otros once quieren cosas que se contestan en el acto. No pierdas de vista al hilo.',
    configuracion: { ...CIEN, peticiones: DISCO_AL_PRINCIPIO },
    comparar: {
      rotulos: ['Avísame cuando haya', 'Avísame cuando esté'],
      configuracion: { ...CIEN, modo: 'proactor', peticiones: DISCO_AL_PRINCIPIO },
    },
    horizonte: 80,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿A cuántos de los otros once hace esperar, en el reactor, el que ha pedido algo del disco?',
      opciones: [
        'A ninguno: el hilo sigue recogiendo avisos mientras tanto',
        'A los dos que hablaron a la vez que él',
        'A los once',
      ],
      correcta: ([haya]) => {
        const cuantos = esperanDeMas(haya);
        return elegir(cuantos === 0, cuantos === 2);
      },
      explicacion: ([haya, este]) =>
        `A ${enCifras(esperanDeMas(haya))}, y el que más espera tarda ${enTiempo(elQueMasEspera(haya))}. A un archivo del disco no se le puede poner un aviso, como a una conexión, así que el hilo se duerme en el disco y con él se duerme el servidor entero. Quien pide las cosas por adelantado también puede pedir esa lectura y seguir: allí el que más espera tarda ${enTiempo(elQueMasEspera(este))}.`,
    },
    fotogramas: [0, 6, 15, 41],
  },
  {
    id: 'que-lo-haga-otro',
    titulo: 'Que lo haga otro',
    invitacion:
      'Esta vez lo que tarda 5 ms es un cálculo. En un servidor el hilo está solo. En el otro tiene dos trabajadores a los que pasarles lo que tarda.',
    configuracion: { ...CIEN, modo: 'proactor', peticiones: CALCULO_AL_PRINCIPIO },
    comparar: {
      rotulos: ['Un hilo solo', 'Con dos trabajadores'],
      configuracion: { ...CIEN, modo: 'proactor', grupo: 2, peticiones: CALCULO_AL_PRINCIPIO },
    },
    horizonte: 80,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Hace esperar a los demás un cálculo de 5 ms cuando el hilo está solo?',
      opciones: ['No, igual que con el disco', 'Sí, a los once'],
      correcta: ([solo]) => elegir(esperanDeMas(solo) === 0),
      explicacion: ([solo, conGrupo]) =>
        `Sí: esperan ${enCifras(esperanDeMas(solo))}, y el que más, ${enTiempo(elQueMasEspera(solo))}. El disco trabaja solo y avisa al acabar, pero un cálculo necesita un hilo que lo haga, y aquí no hay otro. Con dos trabajadores, el que más espera de los once tarda ${enTiempo(elQueMasEspera(conGrupo))}. El hilo de los avisos tiene que hacer solo cosas cortas.`,
    },
    fotogramas: [0, 4, 9, 17],
  },
  LIBRE,
];
