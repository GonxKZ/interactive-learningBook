/** Un puerto en el que unas piezas llevan a otras, y tres maneras de saber dónde está cada una. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './narracion.ts';
import { cuantos, productos } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';
import { DE_LA_GRUA, piezasDe } from './puerto.ts';
import type { Arbol } from './puerto.ts';
import { deVerdad, iniciar, reducir, siguiente } from './simulacion.ts';
import type { Accion, Configuracion, Estado, Orden, Suceso } from './simulacion.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-grafo-con-bandera-sucia',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'si una pieza tiene la bandera puesta, todas las que lleva la tienen',
      seCumple: ({ nodos }) => nodos.every(({ de, sucia }) => de === null || sucia || !nodos[de]?.sucia),
    },
    {
      nombre: 'lo guardado en una pieza sin bandera es dónde está de verdad',
      seCumple: ({ nodos }) => {
        const lugares = deVerdad(nodos);
        return nodos.every(({ sucia, guardado: { x, y, ancho } }, cual) => {
          const suyo = lugares[cual];
          return sucia || (suyo?.x === x && suyo.y === y && suyo.ancho === ancho);
        });
      },
    },
    {
      nombre: 'la bandera nunca hace más productos que cualquiera de las otras dos',
      seCumple: ({ total }) => total.conBandera <= Math.min(total.alPintar, total.alMover),
    },
  ],
};

const mover = (pieza: string): Orden => ({ tipo: 'mover', pieza });
const pedir = (pieza: string): Orden => ({ tipo: 'pedir', pieza });
const PINTAR: Orden = { tipo: 'pintar' };

const PUERTO: Arbol = { tipo: 'puerto' };
const DE_LA_1 = DE_LA_GRUA.map((clase) => `${clase}-1`);
/** Las que se mueven en la grúa 1, de arriba abajo, o los eslabones. */
const deLaPrimera = (arbol: Arbol): readonly string[] =>
  arbol.tipo === 'puerto'
    ? DE_LA_1
    : piezasDe(arbol)
        .slice(1)
        .map(({ id }) => id);

/** Lo que se puede poner a moverse antes de empezar. En la cadena, los eslabones hacen de grúa. */
export const GUIONES = {
  nada: () => [PINTAR],
  una: (arbol) => [mover(deLaPrimera(arbol).at(-1) ?? 'suelo'), PINTAR],
  cinco: (arbol) => [...deLaPrimera(arbol).slice(0, DE_LA_1.length).map(mover), PINTAR],
  suelo: () => [mover('suelo'), PINTAR],
  todas: (arbol) => [...piezasDe(arbol).map(({ id }) => mover(id)), PINTAR],
} as const satisfies Readonly<Record<string, (arbol: Arbol) => readonly Orden[]>>;
export type Guion = keyof typeof GUIONES;

export const mesaDelPuerto: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-grafo-con-bandera-sucia',
    titulo: '¿Hay que volver a calcular dónde está?',
    resumen:
      'Un puerto con dos grúas, en el que mover una pieza mueve a las que lleva. Se cuentan los productos de matrices de tres maneras de saber dónde está todo.',
    representa: [
      'Saber dónde está una pieza cuesta un producto, el de su matriz por la de la pieza que la lleva. El suelo no lo lleva nadie.',
      'Al poner la bandera se baja por las que lleva, y se para en las que ya la tienen.',
      'Cuando alguien pregunta se calcula lo que haga falta desde la más alta que tenga la bandera, y se le quita a cada una.',
      'Sin guardar nada también se puede dejar de calcular una rama en la que no se ve ninguna pieza.',
    ],
    omite: [
      'Lo que cuesta poner y mirar la bandera. Con todas las piezas moviéndose, eso hace que la versión sin bandera ejecute menos instrucciones.',
      'Las matrices de cuatro por cuatro. Aquí el sitio de una pieza son dos números y lo girada que está.',
      'La versión que no baja al mover, y al pintar va diciendo a cada pieza si alguna de las de arriba se movió.',
    ],
    fuentes: [
      { recurso: '15_lib_2014_nystrom_gpp_dirty_flag', lugar: '«Let’s get dirty» y «When to Use It»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-iman-pregunta',
      titulo: 'El imán pregunta después de cada movimiento',
      invitacion:
        'La grúa 1 mueve sus cinco piezas en un fotograma. El imán tiene que saber si hay hierro cerca, y cada vez pregunta dónde está el gancho.',
      configuracion: {
        arbol: PUERTO,
        ocultas: 'ninguna',
        guion: [...DE_LA_1.flatMap((pieza) => [mover(pieza), pedir('gancho-1')]), PINTAR],
      },
      horizonte: 11,
      fotogramas: [0, 1, 2, 11],
      prediccion: {
        pregunta: '¿Cuántos productos se ahorra la bandera, comparada con rehacer al mover?',
        opciones: ['14, como sin preguntar', 'Unos pocos', 'Ninguno'],
        segun: 'esta-historia',
        correcta: ([{ estado: final }]) => {
          const ahorra = final.total.alMover - final.total.conBandera;
          if (ahorra <= 0) return 2;
          return ahorra < 14 ? 1 : 0;
        },
        explicacion: ([{ estado: final }]) => {
          const { alPintar, alMover, conBandera } = final.total;
          return `Se ahorra ${alMover - conBandera}, porque hace ${conBandera} y la otra ${alMover}. Cada pregunta obliga a calcular la cadena hasta el gancho, y solo se libra el contenedor, que nadie mira hasta el final. Sin guardar nada han sido ${alPintar}, porque cada pregunta empieza desde el suelo.`;
        },
      },
    },
    {
      id: 'detras-de-un-edificio',
      titulo: 'Una grúa que no se ve',
      invitacion:
        'La grúa 2 está detrás de un edificio. Su torre avanza durante tres fotogramas y no hay que pintarla.',
      configuracion: {
        arbol: PUERTO,
        ocultas: 'grua-2',
        guion: [mover('torre-2'), PINTAR, mover('torre-2'), PINTAR, mover('torre-2'), PINTAR],
      },
      horizonte: 6,
      fotogramas: [0, 1, 2, 6],
      prediccion: {
        pregunta: '¿Cuántos productos hace la bandera en los tres fotogramas?',
        opciones: ['Ninguno', '6, los de la primera vez', '18, seis en cada uno'],
        segun: 'esta-historia',
        correcta: ([{ estado: final }]) => Math.max(0, [0, 6, 18].indexOf(final.total.conBandera)),
        explicacion: ([{ estado: final }]) => {
          const { alPintar, alMover, conBandera } = final.total;
          const sucias = final.nodos.filter(({ sucia }) => sucia).length;
          return `Hace ${conBandera === 0 ? 'cero' : productos(conBandera)}. ${cuantos(sucias, 'pieza se queda', 'piezas se quedan')} con la bandera puesta, y se calcularán una vez el día que salgan en la pantalla. Rehaciendo al mover son ${alMover}, y calculando todo lo que se ve, ${alPintar}.`;
        },
      },
    },
    {
      id: 'libre',
      titulo: 'Tu puerto',
      invitacion:
        'Toca una pieza y muévela, las veces que quieras y en el orden que quieras. Pinta cuando te parezca, y mira cuántos productos lleva cada una de las tres.',
      configuracion: { arbol: PUERTO, ocultas: 'ninguna', guion: GUIONES.cinco(PUERTO) },
      horizonte: 60,
      fotogramas: [0, 1, 6],
    },
  ],
};

export default registrar(mesaDelPuerto);
