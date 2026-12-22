/** Las escenas de la mesa. Los números de las explicaciones salen siempre de los finales. */
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { mezclar } from '../comun/celdas.ts';
import { L1D_ZEN4 } from '../comun/geometria.ts';
import type { Cuentas } from '../comun/memoria.ts';
import { rango } from '../comun/numeros.ts';
import { cuantas, decimal } from '../comun/texto.ts';
import { DATO, vectorPorDentro } from './modelo.ts';
import type { Bloque, Operacion } from './modelo.ts';
import type { Configuracion, Escena, Estado } from './tipos.ts';

/** Números de una cifra, siempre los mismos. */
const numeros = (n: number): readonly number[] => rango(0, n).map((orden) => (mezclar(orden) % 9) + 1);

const VECTOR: Configuracion = {
  estrategia: 'vector',
  crecimiento: 'doble',
  reserva: 0,
  barajada: false,
  principio: 32,
  inicial: [],
  programa: [],
  geometria: L1D_ZEN4,
};
const LISTA: Configuracion = { ...VECTOR, estrategia: 'lista' };

const anadir = (valor: number, cuantos = 1): Operacion => ({ tipo: 'anadir', valor, cuantos });
const meter = (valor: number, posicion: number): Operacion => ({ tipo: 'meter', valor, posicion });
const meterAqui = (valor: number): Operacion => ({ tipo: 'meter-aqui', valor });
const apuntar = (posicion: number): Operacion => ({ tipo: 'apuntar', posicion });
const RECORRER: Operacion = { tipo: 'recorrer' };
const SEGUIR: Operacion = { tipo: 'seguir' };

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

const copiasDe = ({ estado }: Final<Estado>): number =>
  estado.terminadas.reduce(
    (suma, { resultado }) => suma + (resultado.tipo === 'anadido' ? resultado.copias : 0),
    0,
  );

const MIL_VEINTICUATRO = numeros(1024);

const vectorFrenteALista: Escena = {
  id: 'vector-frente-a-lista',
  titulo: 'Los mismos números, cuatro veces más memoria',
  invitacion:
    'Los mismos 1024 números, seguidos en un vector y repartidos en los nodos de una lista. Hay que sumarlos todos. Cada paso suma unos 64 en los dos: compara las líneas que enciende cada uno.',
  configuracion: { ...VECTOR, reserva: 1024, inicial: MIL_VEINTICUATRO, programa: [RECORRER] },
  comparar: {
    rotulos: ['Vector', 'Lista'],
    configuracion: { ...LISTA, inicial: MIL_VEINTICUATRO, programa: [RECORRER] },
  },
  horizonte: 200,
  fotogramas: [0, 1, 2, 16],
  prediccion: {
    pregunta: 'La lista tiene los nodos seguidos, recién creados. ¿Cuántas líneas de caché toca?',
    opciones: ['Las mismas que el vector', 'El doble', 'Unas cuatro veces más'],
    segun: 'las-dos-historias',
    correcta: ([vector, lista]) => enCual(coste(lista, 'lineas') / coste(vector, 'lineas'), 1.5, 3),
    explicacion: ([vector, lista]) =>
      `El vector toca ${numeroEscrito(coste(vector, 'lineas'))} líneas y la lista, ${numeroEscrito(coste(lista, 'lineas'))}. En una línea caben ocho números seguidos y solo dos nodos: cada uno lleva su número, dos punteros y lo que \`malloc\` necesita para llevar la cuenta. ` +
      `Además, la lista ha hecho ${numeroEscrito(coste(lista, 'saltos'))} saltos de puntero y el vector, ${cuantas(coste(vector, 'saltos'), 'solo', 'solos')}. En los libros los dos recorridos cuestan lo mismo: un paso por número.`,
  },
};

const DOS_MIL = numeros(2048);

const laMismaListaBarajada: Escena = {
  id: 'la-misma-lista-barajada',
  titulo: 'La misma lista después de ordenarla',
  invitacion:
    'Dos listas de 2048 números que ocupan los mismos nodos. En una se recorren en el orden en que se crearon. La otra se ha ordenado: `sort` cambia los punteros y no mueve ningún nodo.',
  configuracion: { ...LISTA, inicial: DOS_MIL, programa: [RECORRER] },
  comparar: {
    rotulos: ['Recién creada', 'Ordenada después'],
    configuracion: { ...LISTA, barajada: true, inicial: DOS_MIL, programa: [RECORRER] },
  },
  horizonte: 300,
  fotogramas: [0, 1, 2, 32],
  prediccion: {
    pregunta: 'Las dos tocan las mismas líneas. ¿Cuántos fallos de caché tiene la que se ha ordenado?',
    opciones: ['Los mismos', 'Bastantes más, sin llegar al doble', 'Diez veces más'],
    segun: 'las-dos-historias',
    correcta: ([seguida, barajada]) => enCual(coste(barajada, 'fallos') / coste(seguida, 'fallos'), 1.1, 2),
    explicacion: ([seguida, barajada]) =>
      `La primera falla ${numeroEscrito(coste(seguida, 'fallos'))} veces, una por línea: cuando llega un nodo, viene con él el siguiente. En la ordenada el compañero de línea no hace falta hasta mucho después, y la lista no cabe entera en la caché. Muchas líneas se van antes de aprovecharlas y hay que traerlas otra vez: ${numeroEscrito(coste(barajada, 'fallos'))} fallos. ` +
      'Y los fallos se quedan cortos: el procesador se adelanta a pedir las líneas que van seguidas, y con un orden al azar no puede.',
  },
};

const OCHO = [5, 1, 9, 6, 3, 8, 2, 7];
const GUARDAR_Y_ANADIR = [apuntar(2), anadir(4), SEGUIR];

const quienGuardoUnPuntero: Escena = {
  id: 'quien-guardo-un-puntero',
  titulo: 'Quien se guardó un puntero',
  invitacion:
    'El programa se guarda la dirección del 9 y luego añade un número al final. El vector tiene ocho casillas y las ocho están ocupadas.',
  configuracion: { ...VECTOR, reserva: 8, inicial: OCHO, programa: GUARDAR_Y_ANADIR },
  comparar: {
    rotulos: ['Vector', 'Lista'],
    configuracion: { ...LISTA, inicial: OCHO, programa: GUARDAR_Y_ANADIR },
  },
  horizonte: 12,
  fotogramas: [0, 1, 3, 6],
  prediccion: {
    pregunta: 'Después de añadir el número, ¿en cuál se puede usar todavía la dirección guardada?',
    opciones: ['En los dos', 'Solo en la lista', 'En ninguno'],
    segun: 'las-dos-historias',
    correcta: ([vector, lista]) => {
      const valen = [vector, lista].filter(({ estado }) => estado.datos.cabecera.puntero?.suerte === 'vale');
      return 2 - valen.length;
    },
    explicacion: ([vector]) =>
      `En el vector no cabía uno más. Ha pedido un bloque de ${numeroEscrito(vectorPorDentro(vector.estado.datos).capacidad)} casillas, ha copiado los ocho números y ha devuelto el viejo, que es donde señalaba la dirección guardada. ` +
      'En el programa no cambia nada a la vista: el puntero es el mismo número que antes. En la lista los nodos no se mueven mientras no se quiten, y el 9 sigue donde estaba.',
  },
};

const elPunteroCorrido: Escena = {
  id: 'el-puntero-corrido',
  titulo: 'La dirección es buena y el número es otro',
  invitacion:
    'Ahora sobran casillas, así que el vector no se muda. El programa se guarda la dirección del 6, mete un 4 al principio y lee lo que hay en la dirección.',
  configuracion: {
    ...VECTOR,
    reserva: 16,
    inicial: OCHO,
    programa: [apuntar(3), meter(4, 0), SEGUIR],
  },
  horizonte: 10,
  fotogramas: [0, 1, 3, 4],
  prediccion: {
    pregunta: '¿Qué lee?',
    opciones: ['El 6', 'El 9, que iba delante', 'El 3, que iba detrás'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const leido = estado.terminadas.at(-1)?.resultado;
      return leido?.tipo === 'leido' ? [6, 9, 3].indexOf(leido.valor) : -1;
    },
    explicacion: ([final]) =>
      `Para dejar sitio al principio, los ocho se han corrido una casilla y el que iba delante ha caído en la dirección guardada. Es memoria del vector y la lectura sale bien: el programa sigue adelante con un número que no es el suyo. ` +
      `Pasa con cualquiera que esté en la posición donde se mete o detrás. Los de delante no se mueven, si el vector no se muda. Meter uno ha costado ${cuantas(coste(final, 'lineas', 1), 'línea', 'líneas')}.`,
  },
};

const MIL_DE_UNO_EN_UNO = [anadir(1, 1000)];

const crecimientoDelVector: Escena = {
  id: 'crecimiento-del-vector',
  titulo: 'Doblar o sumar',
  invitacion:
    'Mil números añadidos de uno en uno a un vector vacío. Uno dobla su bloque cada vez que se llena. El otro pide siempre dieciséis casillas más.',
  configuracion: { ...VECTOR, programa: MIL_DE_UNO_EN_UNO },
  comparar: {
    rotulos: ['El doble', 'Dieciséis más'],
    configuracion: { ...VECTOR, crecimiento: 'sumando', programa: MIL_DE_UNO_EN_UNO },
  },
  horizonte: 140,
  fotogramas: [0, 5, 12, 19],
  prediccion: {
    pregunta: 'Cada mudanza copia todo lo que hay. ¿Cuántos números copia en total el que dobla?',
    opciones: ['Unos mil', 'Unos diez mil', 'Unos treinta mil'],
    segun: 'las-dos-historias',
    correcta: ([doble]) => enCual(copiasDe(doble), 5000, 20_000),
    explicacion: ([doble, sumando]) =>
      `Copia ${numeroEscrito(copiasDe(doble))}, más o menos uno por cada número añadido. Se muda ${numeroEscrito(mudanzasDe(doble))} veces y cada mudanza copia el doble que la anterior, así que todas las anteriores juntas no llegan a lo que copia la última. ` +
      `El que suma dieciséis se muda ${numeroEscrito(mudanzasDe(sumando))} veces y copia ${numeroEscrito(copiasDe(sumando))}. Con el doble de números, el primero copiaría el doble y el segundo, unas cuatro veces más. Una inserción suelta puede salir cara; repartido entre todas, cada una paga una copia.`,
  },
};

const mudanzasDe = ({ estado }: Final<Estado>): number =>
  estado.terminadas.reduce(
    (suma, { resultado }) => suma + (resultado.tipo === 'anadido' ? resultado.mudanzas : 0),
    0,
  );

const bytesDe = (bloques: readonly Bloque[]): number =>
  bloques.reduce((suma, { capacidad }) => suma + capacidad * DATO, 0);

/** Si el bloque que usa ahora empieza antes de donde llegó alguno de los anteriores. */
function haVueltoAtras({ estado }: Final<Estado>): boolean {
  const { bloques, techo } = estado.datos.cabecera;
  const suyo = bloques.find(({ suerte }) => suerte === 'en-uso');
  return suyo !== undefined && suyo.direccion + suyo.capacidad * DATO < techo;
}

const devueltosDe = ({ estado }: Final<Estado>): readonly Bloque[] =>
  estado.datos.cabecera.bloques.filter(({ suerte }) => suerte === 'devuelto');

const elHuecoQueDeja: Escena = {
  id: 'el-hueco-que-deja',
  titulo: 'Volver a la casa vieja',
  invitacion:
    'Los mismos mil números. Un vector crece el doble y el otro, la mitad más. Los bloques devueltos se quedan a la vista: fíjate en dónde cae cada uno nuevo.',
  configuracion: { ...VECTOR, programa: MIL_DE_UNO_EN_UNO },
  comparar: {
    rotulos: ['El doble', 'La mitad más'],
    configuracion: { ...VECTOR, crecimiento: 'medio', programa: MIL_DE_UNO_EN_UNO },
  },
  horizonte: 60,
  fotogramas: [0, 8, 19, 34],
  prediccion: {
    pregunta: '¿Cuál acaba con un bloque puesto encima de los que ya había devuelto?',
    opciones: ['El que crece el doble', 'El que crece la mitad más', 'Los dos'],
    segun: 'las-dos-historias',
    correcta: ([doble, medio]) => {
      const [uno, otro] = [haVueltoAtras(doble), haVueltoAtras(medio)];
      return uno && otro ? 2 : uno ? 0 : otro ? 1 : -1;
    },
    explicacion: ([doble, medio]) =>
      `Al doblar, el bloque nuevo es siempre mayor que todos los anteriores juntos: no cabe en lo que han dejado y se va detrás. Al final quedan delante ${numeroEscrito(bytesDe(devueltosDe(doble)))} bytes devueltos que el vector no ha podido aprovechar. ` +
      `Creciendo la mitad, los huecos juntos acaban siendo mayores que lo que hace falta, y el bloque de ${numeroEscrito(vectorPorDentro(medio.estado.datos).capacidad)} casillas ha caído encima de ellos. A cambio se ha mudado más veces y ha copiado ${numeroEscrito(copiasDe(medio))} números, y el otro, ${numeroEscrito(copiasDe(doble))}.`,
  },
};

const MIL = numeros(1000);

const insertarEnMedio: Escena = {
  id: 'insertar-en-medio',
  titulo: 'Meter uno en medio',
  invitacion:
    'Mil números y uno más, que tiene que quedar en la posición 500. El vector ha de correr a los quinientos de detrás. La lista solo cambia cuatro punteros, cuando llegue.',
  configuracion: { ...VECTOR, reserva: 1024, inicial: MIL, programa: [meter(0, 500)] },
  comparar: {
    rotulos: ['Vector', 'Lista'],
    configuracion: { ...LISTA, inicial: MIL, programa: [meter(0, 500)] },
  },
  horizonte: 80,
  fotogramas: [0, 1, 20, 63],
  prediccion: {
    pregunta: '¿Cuál de los dos toca menos líneas de caché?',
    opciones: ['El vector', 'La lista', 'Más o menos las mismas'],
    segun: 'las-dos-historias',
    correcta: ([vector, lista]) => {
      const [una, otra] = [coste(vector, 'lineas'), coste(lista, 'lineas')];
      return Math.abs(una - otra) < 0.2 * Math.max(una, otra) ? 2 : compara(una, otra);
    },
    explicacion: ([vector, lista]) =>
      `El vector toca ${numeroEscrito(coste(vector, 'lineas'))} y la lista, ${numeroEscrito(coste(lista, 'lineas'))}. Enganchar el nodo es lo barato. Para llegar a la posición 500 ha habido que leer un puntero en cada uno de los nodos de delante, y ${numeroEscrito(coste(lista, 'saltos'))} saltos no se pueden adelantar: cada dirección está en el nodo anterior. ` +
      'La lista gana si se mete cerca del principio, porque llega enseguida y el vector tiene que correrlos casi todos.',
  },
};

const CON_EL_SITIO = [apuntar(500), meterAqui(0), meterAqui(0), meterAqui(0)];

const conElSitioEnLaMano: Escena = {
  id: 'con-el-sitio-en-la-mano',
  titulo: 'Sin tener que buscar el sitio',
  invitacion:
    'El programa se guarda dónde está el número de la posición 500 y mete tres seguidos delante de él. Llegar cuesta una vez. Mira lo que cuesta cada uno de los tres.',
  configuracion: { ...VECTOR, reserva: 1024, inicial: MIL, programa: CON_EL_SITIO },
  comparar: {
    rotulos: ['Vector', 'Lista'],
    configuracion: { ...LISTA, inicial: MIL, programa: CON_EL_SITIO },
  },
  horizonte: 220,
  fotogramas: [0, 1, 63, 66],
  prediccion: {
    pregunta: '¿Cuántas líneas toca la lista cada vez que mete uno?',
    opciones: ['Cinco como mucho', 'Unas sesenta, como el vector', 'Más de doscientas'],
    segun: 'las-dos-historias',
    correcta: ([, lista]) =>
      enCual(Math.max(...[1, 2, 3].map((cual) => coste(lista, 'lineas', cual))), 6, 200),
    explicacion: ([vector, lista]) =>
      `La lista toca ${decimal(mediaDe(lista))} de media y el vector, ${decimal(mediaDe(vector))}: uno cambia cuatro punteros y una cuenta, y el otro vuelve a correr a los quinientos. ` +
      `Para llegar hasta ahí la lista ha pagado antes ${numeroEscrito(coste(lista, 'lineas', 0))} líneas, y el vector, ${numeroEscrito(coste(vector, 'lineas', 0))}. Una lista compensa cuando el programa ya sabe en qué nodo está y no tiene que buscarlo.`,
  },
};

/** Líneas de media en las tres veces que se mete un número. */
const mediaDe = (final: Final<Estado>): number =>
  [1, 2, 3].reduce((suma, cual) => suma + coste(final, 'lineas', cual), 0) / 3;

const libre: Escena = {
  id: 'libre',
  titulo: 'Añade, mete, quita y recorre',
  invitacion:
    'Pide las operaciones que quieras. Prueba a guardar una dirección y a mover los números, y repite lo mismo con la otra estructura.',
  configuracion: {
    ...VECTOR,
    inicial: OCHO.slice(0, 5),
    programa: [apuntar(1), meter(4, 3), { tipo: 'quitar', posicion: 0 }, anadir(10, 4), RECORRER],
  },
  horizonte: 40,
  fotogramas: [0, 3],
};

export const escenarios: readonly [Escena, ...Escena[]] = [
  vectorFrenteALista,
  laMismaListaBarajada,
  quienGuardoUnPuntero,
  elPunteroCorrido,
  crecimientoDelVector,
  elHuecoQueDeja,
  insertarEnMedio,
  conElSitioEnLaMano,
  libre,
];
