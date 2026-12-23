/** Las escenas de la mesa. Los números de las explicaciones salen siempre de los finales. */
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { mezclar } from '../comun/celdas.ts';
import { L1D_ZEN4 } from '../comun/geometria.ts';
import type { Cuentas } from '../comun/memoria.ts';
import { rango } from '../comun/numeros.ts';
import { cuantas, enumerar } from '../comun/texto.ts';
import { estructura } from './estructura.ts';
import { casillasDe, contenido, elementosDe, notaDe } from './modelo.ts';
import type { EstadoDeIntervalos, Operacion } from './modelo.ts';
import { enBinario } from './relato.ts';
import type { Configuracion, Escena, Estado } from './tipos.ts';

/** Números de una cifra, siempre los mismos. */
const numeros = (n: number): readonly number[] => rango(0, n).map((orden) => (mezclar(orden) % 9) + 1);

const FENWICK: Configuracion = {
  estrategia: 'fenwick',
  inicial: numeros(16),
  programa: [],
  geometria: L1D_ZEN4,
};
const ARRAY: Configuracion = { ...FENWICK, estrategia: 'array' };
const PREFIJOS: Configuracion = { ...FENWICK, estrategia: 'prefijos' };
const SEGMENTOS: Configuracion = { ...FENWICK, estrategia: 'segmentos' };
const NOTAS: Configuracion = { ...FENWICK, estrategia: 'notas' };

const preguntar = (desde: number, hasta = desde): Operacion => ({
  tipo: 'preguntar',
  desde,
  hasta,
  cuanto: 0,
});
const anadir = (cuanto: number, desde: number, hasta = desde): Operacion => ({
  tipo: 'anadir',
  desde,
  hasta,
  cuanto,
});

/** Lo que han costado las operaciones terminadas, o solo la que ocupa el puesto `cual`. */
function coste({ estado }: Final<Estado>, cuenta: keyof Cuentas, cual?: number): number {
  const { terminadas } = estado;
  const estas = cual === undefined ? terminadas : terminadas.slice(cual, cual + 1);
  return estas.reduce((suma, { cuentas }) => suma + cuentas[cuenta], 0);
}

/** Cuál de tres intervalos contiene un número: por debajo de `primero`, entre los dos o por encima. */
const enCual = (numero: number, primero: number, segundo: number): number =>
  numero < primero ? 0 : numero < segundo ? 1 : 2;
const compara = (una: number, otra: number): number => (una < otra ? 0 : una > otra ? 1 : 2);

/** Las casillas cuya suma no es la que tenían al empezar. */
function cambiadas({ estado }: Final<Estado>, configuracion: Configuracion): readonly number[] {
  const antes = estructura.montar(configuracion).datos;
  return rango(0, casillasDe(antes.forma)).filter(
    (casilla) => contenido(antes, casilla) !== contenido(estado.datos, casilla),
  );
}

const conNotaPendiente = (datos: EstadoDeIntervalos): readonly number[] =>
  rango(1, elementosDe(datos.forma)).filter((casilla) => notaDe(datos, casilla) !== 0);

const SESENTA_Y_CUATRO = numeros(64);

const losDosExtremos: Escena = {
  id: 'los-dos-extremos',
  titulo: 'Sumar cada vez o tenerlo sumado',
  invitacion:
    'Los mismos 64 números, sueltos en un array y ya sumados en una tabla. Primero se pregunta lo que suman los elementos del 3 al 60, y luego se cambia el elemento 3.',
  configuracion: {
    ...ARRAY,
    inicial: SESENTA_Y_CUATRO,
    programa: [preguntar(3, 60), anadir(5, 3)],
  },
  comparar: {
    rotulos: ['Array', 'Tabla de sumas'],
    configuracion: {
      ...PREFIJOS,
      inicial: SESENTA_Y_CUATRO,
      programa: [preguntar(3, 60), anadir(5, 3)],
    },
  },
  horizonte: 12,
  fotogramas: [0, 2, 9],
  prediccion: {
    pregunta: '¿Cuántas casillas tiene que cambiar la tabla de sumas si cambia el elemento 3?',
    opciones: ['Una, la suya', 'Unas pocas', 'Casi todas'],
    segun: 'las-dos-historias',
    correcta: ([, tabla]) => enCual(coste(tabla, 'escrituras', 1), 2, 32),
    explicacion: ([array, tabla]) =>
      `Cambia ${numeroEscrito(coste(tabla, 'escrituras', 1))} de sus ${numeroEscrito(casillasDe(tabla.estado.datos.forma))} casillas, porque el elemento 3 cuenta en la suya y en todas las que van detrás. ` +
      `A cambio, la pregunta le ha costado ${coste(tabla, 'lecturas', 0)} lecturas y al array, ${coste(array, 'lecturas', 0)}. ` +
      'Cada uno hace barata una de las dos cosas a costa de la otra. Los árboles de las demás escenas buscan un término medio.',
  },
};

const elUltimoUno: Escena = {
  id: 'el-ultimo-uno',
  titulo: 'Quitar el último uno',
  invitacion:
    'Un árbol de Fenwick con dieciséis números. Pide lo que suman los 13 primeros, luego los 15 y luego los 16, y mira por qué casillas pasa.',
  configuracion: { ...FENWICK, programa: [preguntar(1, 13), preguntar(1, 15), preguntar(1, 16)] },
  horizonte: 12,
  fotogramas: [0, 1, 3, 8],
  prediccion: {
    pregunta: '¿Cuál de las tres sumas lee menos casillas?',
    opciones: ['La de los 13 primeros', 'La de los 15 primeros', 'La de los 16'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const lecturas = [0, 1, 2].map((cual) => coste(final, 'lecturas', cual));
      return lecturas.indexOf(Math.min(...lecturas));
    },
    explicacion: ([final]) => {
      const cuenta = final.estado.terminadas.map(
        ({ operacion: { hasta }, cuentas }) =>
          `${hasta} es ${enBinario(hasta)} y lee ${cuantas(cuentas.lecturas, 'casilla', 'casillas')}`,
      );
      return (
        `La cuenta está en el número escrito en binario: ${enumerar(cuenta)}. ` +
        'Se lee una casilla por cada 1 que haya. Sumar más elementos puede costar menos.'
      );
    },
  },
};

const cambiarUno: Escena = {
  id: 'cambiar-uno',
  titulo: 'A quién le toca cambiar',
  invitacion:
    'En el mismo árbol de Fenwick, añade 4 al elemento 3. Cuenta en su casilla y en alguna más: antes de seguir, busca cuáles.',
  configuracion: { ...FENWICK, programa: [anadir(4, 3), preguntar(1, 6)] },
  horizonte: 10,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿En qué casillas hay que añadir el 4?',
    opciones: ['Solo en la 3', 'En la 3, la 4, la 8 y la 16', 'En la 3 y todas las de detrás'],
    segun: 'esta-historia',
    correcta: ([final]) => enCual(cambiadas(final, cambiarUno.configuracion).length, 2, 12),
    explicacion: ([final]) =>
      `En ${cuantas(coste(final, 'escrituras', 0), 'casilla', 'casillas')}: ${enumerar(cambiadas(final, cambiarUno.configuracion).map((casilla) => `la ${casilla}`))}. ` +
      'Para sumar se quita el uno más bajo del número, y para cambiar se le suma: 3 y 1 son 4, 4 y 4 son 8, 8 y 8 son 16. ' +
      'Así se pasa por las casillas que cuentan al elemento 3 y por ninguna más.',
  },
};

const cubrirUnTramo: Escena = {
  id: 'cubrir-un-tramo',
  titulo: 'Catorce de dieciséis',
  invitacion:
    'Un árbol de segmentos con dieciséis números. Pide lo que suman todos menos el primero y el último, que es donde más trabajo da.',
  configuracion: { ...SEGMENTOS, programa: [preguntar(2, 15)] },
  horizonte: 6,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Cuántas casillas hay que leer para sumar los catorce elementos?',
    opciones: ['Dos', 'Seis', 'Catorce'],
    segun: 'esta-historia',
    correcta: ([final]) => enCual(coste(final, 'lecturas'), 3, 10),
    explicacion: ([final]) =>
      `Se leen ${coste(final, 'lecturas')}, dos en cada uno de los tres pisos de abajo. Se sube desde los dos lados a la vez, y una casilla solo se lee si la de encima se saldría de lo que se pide. ` +
      'Como en cada piso se leen dos como mucho, con 1024 elementos no pasarían de 18.',
  },
};

const DE_1024 = [preguntar(212, 916), preguntar(237, 311)];

const fenwickFrenteASegmentos: Escena = {
  id: 'fenwick-frente-a-segmentos',
  titulo: 'Leer menos o tocar menos líneas',
  invitacion:
    'Las mismas dos preguntas sobre 1024 números. El árbol de Fenwick suma desde el principio y resta lo que sobra; el de segmentos cubre justo lo que se pide.',
  configuracion: { ...FENWICK, inicial: numeros(1024), programa: DE_1024 },
  comparar: {
    rotulos: ['Fenwick', 'Segmentos'],
    configuracion: { ...SEGMENTOS, inicial: numeros(1024), programa: DE_1024 },
  },
  horizonte: 30,
  fotogramas: [0, 5, 12, 20],
  prediccion: {
    pregunta: '¿Cuál de los dos lee menos casillas?',
    opciones: ['El de Fenwick', 'El de segmentos', 'Los dos leen las mismas'],
    segun: 'las-dos-historias',
    correcta: ([fenwick, segmentos]) => compara(coste(fenwick, 'lecturas'), coste(segmentos, 'lecturas')),
    explicacion: ([fenwick, segmentos]) =>
      `El de segmentos lee ${coste(segmentos, 'lecturas')} y el de Fenwick, ${coste(fenwick, 'lecturas')}, porque suma elementos que luego tiene que restar. ` +
      `Pero el de segmentos necesita el doble de casillas y están más repartidas: toca ${coste(segmentos, 'lineas')} líneas y el de Fenwick, ${coste(fenwick, 'lineas')}. Así sale de media; con un tramo suelto puede ocurrir lo contrario. ` +
      'El de segmentos tiene además otra ventaja: vale para el máximo de un tramo, y un máximo no se puede restar.',
  },
};

const A_PARTES_IGUALES = [preguntar(13, 29), anadir(2, 53), preguntar(11, 37), anadir(2, 37)];

const cuandoBastaElArray: Escena = {
  id: 'cuando-basta-el-array',
  titulo: 'Con 64 números',
  invitacion:
    'Dos preguntas y dos cambios sobre 64 números, en un array sin nada más y en un árbol de Fenwick. Fíjate en las lecturas y también en las líneas.',
  configuracion: { ...ARRAY, inicial: SESENTA_Y_CUATRO, programa: A_PARTES_IGUALES },
  comparar: {
    rotulos: ['Array', 'Fenwick'],
    configuracion: { ...FENWICK, inicial: SESENTA_Y_CUATRO, programa: A_PARTES_IGUALES },
  },
  horizonte: 30,
  fotogramas: [0, 3, 6, 9],
  prediccion: {
    pregunta: '¿Cuál toca menos líneas de caché, sumando las cuatro operaciones?',
    opciones: ['El array', 'El de Fenwick', 'Las mismas los dos'],
    segun: 'las-dos-historias',
    correcta: ([array, fenwick]) => compara(coste(array, 'lineas'), coste(fenwick, 'lineas')),
    explicacion: ([array, fenwick]) =>
      `El array lee ${coste(array, 'lecturas')} casillas y el de Fenwick, ${coste(fenwick, 'lecturas')}. Pero las del array están seguidas, ocho en cada línea: toca ${coste(array, 'lineas')} líneas y el de Fenwick, ${coste(fenwick, 'lineas')}. ` +
      'La lista entera ocupa ocho líneas y cambiar un número toca una. Si solo se preguntara ganaría el de Fenwick, y con mil números, también: un tramo largo pisa decenas de líneas.',
  },
};

const sumarATodos: Escena = {
  id: 'sumar-a-todos',
  titulo: 'Cinco más para todos',
  invitacion:
    'Hay que añadir 5 a cada uno de los dieciséis elementos. Un árbol de segmentos lo hace elemento por elemento; el otro puede dejar notas.',
  configuracion: { ...SEGMENTOS, programa: [anadir(5, 1, 16)] },
  comparar: {
    rotulos: ['Sin notas', 'Con notas'],
    configuracion: { ...NOTAS, programa: [anadir(5, 1, 16)] },
  },
  horizonte: 18,
  fotogramas: [0, 1, 8, 16],
  prediccion: {
    pregunta: '¿Cuántos números escribe el que puede dejar notas?',
    opciones: ['Dos', 'Dieciséis', 'Más de treinta'],
    segun: 'las-dos-historias',
    correcta: ([, conNotas]) => enCual(coste(conNotas, 'escrituras'), 16, 31),
    explicacion: ([sinNotas, conNotas]) =>
      `Escribe ${numeroEscrito(coste(conNotas, 'escrituras'))}, y el otro, ${coste(sinNotas, 'escrituras')}. La casilla de arriba cubre los dieciséis: le suma dieciséis veces 5, que es lo que ha crecido el total, y apunta que a cada uno de los de abajo le faltan 5. ` +
      'Las casillas de abajo guardan números viejos, y no pasa nada mientras nadie los mire sin leer antes la nota.',
  },
};

const LO_QUE_BAJA: readonly Operacion[] = [anadir(5, 1, 16), preguntar(6)];

const laNotaPendiente: Escena = {
  id: 'la-nota-pendiente',
  titulo: 'La nota baja por donde pasan',
  invitacion:
    'Se añade 5 a los dieciséis con una sola nota, y después se lee el elemento 6. Sigue la nota mientras se baja a buscarlo.',
  configuracion: { ...NOTAS, programa: LO_QUE_BAJA },
  horizonte: 8,
  fotogramas: [0, 1, 3, 5],
  prediccion: {
    pregunta: '¿Cuántos de los dieciséis tienen ya el 5 sumado en su casilla cuando se ha leído el 6?',
    opciones: ['Dos', 'Ocho', 'Los dieciséis'],
    segun: 'esta-historia',
    correcta: ([final]) => enCual(alDia(final), 5, 12),
    explicacion: ([final]) =>
      `Lo tienen ${numeroEscrito(alDia(final))}: el 6 y su vecino. En cada piso la nota pasa a las dos casillas de debajo, y la que no está en el camino se la queda: hay notas esperando en ${enumerar(conNotaPendiente(final.estado.datos).map((casilla) => `la ${casilla}`))}. ` +
      `Leer un solo elemento ha obligado a escribir ${coste(final, 'escrituras', 1)} números. Es parte de lo que se dejó sin hacer al principio, y si nadie vuelve a pasar por los demás, el resto no se hará nunca.`,
  },
};

/** Los elementos cuya casilla ha cambiado desde el principio. */
const alDia = (final: Final<Estado>): number =>
  cambiadas(final, laNotaPendiente.configuracion).filter(
    (casilla) => casilla >= elementosDe(final.estado.datos.forma),
  ).length;

const libre: Escena = {
  id: 'libre',
  titulo: 'Pregunta y cambia',
  invitacion:
    'Pide lo que suma un tramo, cambia un elemento o cambia muchos a la vez, y prueba lo mismo guardado de otra manera.',
  configuracion: {
    ...FENWICK,
    inicial: numeros(32),
    programa: [preguntar(5, 22), anadir(7, 9), preguntar(5, 22), anadir(-3, 1, 8), preguntar(1, 32)],
  },
  horizonte: 40,
  fotogramas: [0, 4],
};

export const escenarios: readonly [Escena, ...Escena[]] = [
  losDosExtremos,
  elUltimoUno,
  cambiarUno,
  cubrirUnTramo,
  fenwickFrenteASegmentos,
  cuandoBastaElArray,
  sumarATodos,
  laNotaPendiente,
  libre,
];
