/** Las situaciones preparadas de la mesa del fotograma. */
import type { Escenario, Final } from '../../nucleo/motor.ts';
import { cifra, contar, enumerar } from '../comun/texto.ts';
import type { Plan } from './compilar.ts';
import { planDe } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import type { IdPase, IdRecurso } from './grafo.ts';
import { enMiB, enMs, NOMBRE_DE_PASE, recursos } from './palabras.ts';
import { finDe } from './tarjeta.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;
type Fin = Final<Estado>;

const COMUN: Configuracion = {
  efectos: ['sombras', 'oclusion', 'particulas', 'brillos'],
  reparto: 'grandes-primero',
  antesDe: [],
  sinBarreras: [],
  historiaOlvidada: false,
  desde: 'ejecutar',
  fotogramas: 1,
};

/** El mismo fotograma, con el suavizado que mezcla cada imagen con la anterior. */
const ENTERO: Configuracion = { ...COMUN, efectos: [...COMUN.efectos, 'suavizado'] };

const plan = ({ estado }: Fin): Plan => planDe(estado);
const nombres = (cuales: readonly IdPase[]): string =>
  enumerar(cuales.map((uno) => `«${NOMBRE_DE_PASE[uno]}»`));

/** El último pase que usa un recurso. */
function ultimoUso({ pases }: Plan, recurso: IdRecurso): IdPase | undefined {
  return pases.findLast(({ lee, escribe }) => lee.includes(recurso) || escribe.includes(recurso))?.id;
}

const DE_LA_PROFUNDIDAD = ['geometria', 'iluminar', 'particulas', 'presentar'] as const;

const queNecesita: Escena = {
  id: 'que-necesita-cada-pase',
  titulo: 'Cada pase dice qué necesita',
  invitacion:
    'Antes de dibujar nada, cada pase dice qué lee y qué escribe. Mira cómo se van uniendo, y cuánto tiene que durar cada cosa.',
  configuracion: { ...COMUN, desde: 'declarar' },
  horizonte: 30,
  fotogramas: [0, 4, 10, 12, 22],
  prediccion: {
    pregunta: '¿Cuál es el último pase que necesita la profundidad?',
    opciones: [
      '«Geometría», que la usa para no pintar lo que queda detrás',
      '«Iluminación», que junta todo lo apuntado',
      '«Partículas», ya con la escena iluminada',
      '«Enseñar la imagen»',
    ],
    segun: 'esta-historia',
    correcta: ([fin]) => {
      const ultimo = ultimoUso(plan(fin), 'profundidad');
      return Math.max(
        0,
        DE_LA_PROFUNDIDAD.findIndex((uno) => uno === ultimo),
      );
    },
    explicacion: ([fin]) => {
      const { pases, estancias } = plan(fin);
      const suya = estancias.find(({ recurso }) => recurso === 'profundidad');
      const usan = pases.filter(({ lee }) => lee.includes('profundidad')).map(({ id }) => id);
      return (
        `La leen ${nombres(usan)}. Las partículas se dibujan al final, encima de la luz, y necesitan saber si hay una pared delante. ` +
        `Así que la profundidad ocupa su sitio durante ${cifra((suya?.hasta ?? 0) - (suya?.desde ?? 0) + 1)} de los ${cifra(pases.length)} pases. Quien escribe las partículas no tiene que avisar a nadie: basta con que su pase diga que la lee.`
      );
    },
  },
};

const dosEnElMismoSitio: Escena = {
  id: 'dos-en-el-mismo-sitio',
  titulo: 'Dos recursos en el mismo sitio',
  invitacion:
    'Los diez recursos de este fotograma suman 87,5 MiB, y no todos hacen falta a la vez. En la segunda historia, los recursos que no coinciden comparten la memoria. Mira quién hereda el sitio de quién.',
  configuracion: { ...ENTERO, reparto: 'sin-compartir' },
  comparar: { rotulos: ['Cada uno la suya', 'Compartida'], configuracion: ENTERO },
  horizonte: 20,
  fotogramas: [0, 3, 6, 10],
  prediccion: {
    pregunta: '¿Cuánta memoria hace falta si comparten sitio los recursos que no coinciden?',
    opciones: ['Unos 80 MiB', 'Unos 65 MiB', 'Unos 40 MiB'],
    segun: 'las-dos-historias',
    correcta: ([, compartida]) => {
      const mib = plan(compartida).pico / 16;
      if (mib > 72) return 0;
      return mib > 52 ? 1 : 2;
    },
    explicacion: ([, compartida]) => {
      const { pico, minimo, sueltas, pases, estancias } = plan(compartida);
      const peor = pases.findIndex(
        (_, turno) =>
          estancias
            .filter(({ desde, hasta }) => desde <= turno && turno <= hasta)
            .reduce((suma, { paginas }) => suma + paginas, 0) === minimo,
      );
      return (
        `${enMiB(pico)}, en vez de ${enMiB(sueltas)}. Quien manda es «${NOMBRE_DE_PASE[pases[peor]?.id ?? 'iluminar']}», el pase que más cosas necesita a la vez: ${enMiB(minimo)}. ` +
        `${pico === minimo ? 'El reparto llega justo a esa cifra, y por debajo no se puede.' : 'El reparto se queda cerca y no llega, porque quedan huecos en los que no cabe nadie.'} ` +
        'Compartir tiene un precio: quien hereda un sitio tiene que esperar a que el anterior acabe del todo.'
      );
    },
  },
};

const elPaseQueNadieMira: Escena = {
  id: 'el-pase-que-nadie-mira',
  titulo: 'El pase que nadie mira',
  invitacion:
    'En la segunda historia, quien programa enciende la vista de las normales, que pinta encima de la imagen. Nadie ha tocado el resto del fotograma. Mira qué queda de él.',
  configuracion: { ...COMUN, desde: 'declarar' },
  comparar: {
    rotulos: ['El fotograma de siempre', 'Viendo las normales'],
    configuracion: { ...COMUN, desde: 'declarar', efectos: [...COMUN.efectos, 'revision'] },
  },
  horizonte: 30,
  fotogramas: [0, 11, 14, 19],
  prediccion: {
    pregunta: '¿Cuántos pases se ejecutan en el segundo fotograma, que declara uno más?',
    opciones: ['Uno más que en el primero', 'Los mismos', 'Menos de la mitad'],
    segun: 'las-dos-historias',
    correcta: ([siempre, viendo]) => {
      const [antes, ahora] = [plan(siempre).pases.length, plan(viendo).pases.length];
      if (ahora > antes) return 0;
      return ahora * 2 < antes ? 2 : 1;
    },
    explicacion: ([siempre, viendo]) => {
      const { pases, descartes } = plan(viendo);
      return (
        `Se ejecutan ${cifra(pases.length)}: ${nombres(pases.map(({ id }) => id))}. En el primero eran ${cifra(plan(siempre).pases.length)}. ` +
        `La vista tapa la imagen que hacía el ajuste de tono, y entonces a ese pase no lo mira nadie. Al quitarlo, los brillos se quedan sin lector, después la luz, y así caen ${contar(descartes.length, 'pase', 'pases')}. ` +
        'La iluminación no sabe que existe esa vista. En Frostbite lo contaban como una de las ventajas: las partes del programa no tienen que preguntarse si las demás están encendidas.'
      );
    },
  },
};

const FALTA = 'geometria/oclusion/normales';

const unaBarreraDeMenos: Escena = {
  id: 'una-barrera-de-menos',
  titulo: 'Una barrera de menos',
  invitacion:
    'En la segunda historia falta una sola barrera, la que hace que la oclusión espere a que estén escritas las normales. Compara cuándo empieza y qué se encuentra.',
  configuracion: COMUN,
  comparar: {
    rotulos: ['Con todas', 'Sin una'],
    configuracion: { ...COMUN, sinBarreras: [FALTA] },
  },
  horizonte: 20,
  fotogramas: [0, 3, 4, 10],
  prediccion: {
    pregunta: '¿Qué cambia al faltar la barrera, si la tarjeta recibe los pases en el mismo orden?',
    opciones: [
      'Nada: el orden es el mismo',
      'El fotograma acaba antes, y con una parte mal',
      'La tarjeta avisa del error y para',
    ],
    segun: 'las-dos-historias',
    correcta: ([, sin]) => (sin.estado.averias.length > 0 ? 1 : 0),
    explicacion: ([con, sin]) => {
      const [averia] = sin.estado.averias;
      const escrito = averia?.tipo === 'a-medias' ? Math.floor(averia.escrito * 100) : 0;
      return (
        `Acaba en ${enMs(finDe(sin.estado))} en vez de en ${enMs(finDe(con.estado))}. La oclusión empieza cuando solo está escrito el ${cifra(escrito)} % de las normales, y en el resto encuentra lo que hubiera antes en esa memoria. ` +
        'Mandar los pases en orden solo dice en qué orden empiezan. Y la tarjeta no da ningún error: el fotograma sale, con las sombras de los rincones mal puestas, y en otra puede salir bien. Vulkan tiene un comprobador que lo encuentra, y hay que encenderlo. ' +
        'Por eso conviene que las barreras las ponga el grafo, que sabe quién lee qué.'
      );
    },
  },
};

const otroOrden: Escena = {
  id: 'el-mismo-trabajo-en-otro-orden',
  titulo: 'El mismo trabajo en otro orden',
  invitacion:
    'El mapa de sombras se puede dibujar al principio o justo antes de iluminar. La imagen es la misma. Mira cuánto dura su franja en cada caso.',
  configuracion: COMUN,
  comparar: {
    rotulos: ['Sombras al principio', 'Sombras antes de iluminar'],
    configuracion: { ...COMUN, antesDe: [['mapa-de-sombras', 'iluminar']] },
  },
  horizonte: 20,
  fotogramas: [0, 5, 10],
  prediccion: {
    pregunta: '¿Baja la memoria que hace falta cuando la franja de las sombras dura menos?',
    opciones: ['Sí, los 16 MiB del mapa', 'Sí, unos pocos', 'No baja nada'],
    segun: 'las-dos-historias',
    correcta: ([antes, tarde]) => {
      const baja = (plan(antes).pico - plan(tarde).pico) / 16;
      if (baja >= 15) return 0;
      return baja > 0 ? 1 : 2;
    },
    explicacion: ([antes, tarde]) =>
      `Hacen falta ${enMiB(plan(antes).pico)} en un caso y ${enMiB(plan(tarde).pico)} en el otro. Lo que cuenta es el peor momento, y es la iluminación: ahí el mapa de sombras hace falta en los dos órdenes. ` +
      `Acortar una vida solo ahorra memoria si la quita del peor momento. Lo que sí cambia es el tiempo: ${enMs(finDe(antes.estado))} y ${enMs(finDe(tarde.estado))}.`,
  },
};

const CON_HISTORIA: Configuracion = {
  ...COMUN,
  efectos: ['sombras', 'oclusion', 'suavizado', 'brillos'],
  fotogramas: 2,
};

const loQueSobrevive: Escena = {
  id: 'lo-que-sobrevive',
  titulo: 'Lo que tiene que durar hasta mañana',
  invitacion:
    'El suavizado mezcla la luz con la del fotograma anterior. En la segunda historia nadie ha dicho que esa copia tenga que sobrevivir. Mira qué encuentra el segundo fotograma.',
  configuracion: CON_HISTORIA,
  comparar: {
    rotulos: ['La historia, aparte', 'La historia, como los demás'],
    configuracion: { ...CON_HISTORIA, historiaOlvidada: true },
  },
  horizonte: 30,
  fotogramas: [0, 8, 11, 22],
  prediccion: {
    pregunta: '¿Qué pasa si la historia comparte memoria como cualquier otro recurso?',
    opciones: [
      'Se ahorra memoria y no pasa nada',
      'Se ahorra memoria, y el suavizado mezcla la luz con restos de otra cosa',
      'No se ahorra memoria',
    ],
    segun: 'las-dos-historias',
    correcta: ([bien, mal]) => {
      const total = (fin: Fin): number => plan(fin).pico + plan(fin).aparte;
      if (total(mal) >= total(bien)) return 2;
      return mal.estado.averias.length > 0 ? 1 : 0;
    },
    explicacion: ([bien, mal]) => {
      const averia = mal.estado.averias.findLast(({ tipo }) => tipo === 'pisado');
      const total = (fin: Fin): number => plan(fin).pico + plan(fin).aparte;
      const que =
        averia?.tipo === 'pisado'
          ? `en ${enMiB(averia.paginas)} de su sitio ya se habían escrito ${recursos(averia.encima)}`
          : 'todo sigue en su sitio';
      return (
        `Baja de ${enMiB(total(bien))} a ${enMiB(total(mal))}, y al ir a leerla, ${que}. ` +
        'El grafo ve un recurso que se lee en un pase y se escribe en el siguiente, y lo coloca donde le viene bien. No puede adivinar que lo que se escribe hoy se lee mañana: hay que decírselo.'
      );
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Tu fotograma',
  invitacion:
    'Pon y quita efectos, cambia los pases de sitio y retira barreras. Busca una barrera que se pueda quitar sin que se estropee nada, y piensa por qué hacía falta.',
  configuracion: { ...ENTERO, reparto: 'segun-llegan' },
  horizonte: 40,
  fotogramas: [0, 11],
};

export const escenas: readonly [Escena, ...Escena[]] = [
  queNecesita,
  dosEnElMismoSitio,
  elPaseQueNadieMira,
  unaBarreraDeMenos,
  otroOrden,
  loQueSobrevive,
  libre,
];
