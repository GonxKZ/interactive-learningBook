import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const DPV = 'dpv-2006-ch06';
const TABLA: Cita = { recurso: DPV, lugar: '§6.3, pp. 7-8' };
const DAG: Cita = { recurso: DPV, lugar: '«The underlying dag» y figura 6.5, p. 9' };

const piezas: readonly Pieza[] = [
  {
    id: 'tabla',
    padre: null,
    nombre: 'La tabla',
    categoria: 'ilustracion',
    queEs:
      'Una casilla por cada pareja de principios, uno de «maceta» y otro de «carpeta». Son 7 filas por 8 columnas.',
    porQue: 'Para saber la distancia entre las dos palabras enteras bastan esas 56 respuestas.',
    cita: TABLA,
  },
  {
    id: 'tabla/salida',
    padre: 'tabla',
    nombre: 'La salida',
    categoria: 'ilustracion',
    queEs: 'Ninguna letra de una palabra y ninguna de la otra. La distancia es 0.',
    porQue: 'Es la única casilla que no necesita a nadie.',
    sinElla: 'No habría por dónde empezar a rellenar.',
    cita: TABLA,
  },
  {
    id: 'tabla/arriba',
    padre: 'tabla',
    nombre: 'La fila de arriba',
    categoria: 'ilustracion',
    queEs:
      'De no tener nada a tener las primeras letras de «carpeta». Hay que ponerlas todas, y van de 1 a 7.',
    porQue: 'A cada una solo se llega desde la de su izquierda.',
    cita: TABLA,
  },
  {
    id: 'tabla/izquierda',
    padre: 'tabla',
    nombre: 'La columna de la izquierda',
    categoria: 'ilustracion',
    queEs: 'De las primeras letras de «maceta» a no tener nada. Hay que quitarlas todas, y van de 1 a 6.',
    porQue: 'A cada una solo se llega desde la de encima.',
    cita: TABLA,
  },
  {
    id: 'tabla/casilla',
    padre: 'tabla',
    nombre: 'Una casilla cualquiera',
    categoria: 'ilustracion',
    queEs: 'La de «mac» y «carp». Vale 3.',
    porQue: 'Es la más corta de las tres maneras de llegar. En esta empatan dos.',
    termino: 'distancia-de-edicion',
    cita: DAG,
  },
  {
    id: 'flechas',
    padre: null,
    nombre: 'Las flechas',
    categoria: 'ilustracion',
    queEs: 'Cada una va de una casilla que hay que saber antes a la que la necesita.',
    porQue:
      'Con ellas la tabla es un mapa de calles de un solo sentido, y la distancia es el camino más corto de una esquina a la otra.',
    cita: DAG,
  },
  {
    id: 'flechas/abajo',
    padre: 'flechas',
    nombre: 'Hacia abajo',
    ingles: 'deletion',
    categoria: 'ilustracion',
    queEs: 'Quitar una letra de «maceta». Cuesta 1.',
    porQue: 'Se avanza en la primera palabra y no en la segunda.',
    cita: DAG,
  },
  {
    id: 'flechas/derecha',
    padre: 'flechas',
    nombre: 'Hacia la derecha',
    ingles: 'insertion',
    categoria: 'ilustracion',
    queEs: 'Poner una letra de «carpeta». Cuesta 1.',
    porQue: 'Se avanza en la segunda palabra y no en la primera.',
    cita: DAG,
  },
  {
    id: 'flechas/diagonal',
    padre: 'flechas',
    nombre: 'En diagonal, cambiando',
    ingles: 'substitution',
    categoria: 'ilustracion',
    queEs: 'Cambiar una letra por otra. Cuesta 1.',
    porQue: 'Se avanza en las dos a la vez.',
    cita: DAG,
  },
  {
    id: 'flechas/gratis',
    padre: 'flechas',
    nombre: 'En diagonal, sin tocar nada',
    ingles: 'match',
    categoria: 'ilustracion',
    queEs: 'Las dos letras son la misma. Cuesta 0.',
    porQue: 'Son los atajos del mapa, y el camino bueno pasa por todos los que puede.',
    sinElla: 'La distancia entre dos palabras iguales no sería 0.',
    cita: DAG,
  },
  {
    id: 'camino',
    padre: null,
    nombre: 'El camino',
    categoria: 'ilustracion',
    queEs:
      'Las casillas por las que se pasa cambiando la eme por una ce, poniendo una erre y cambiando la ce por una pe.',
    porQue: 'La tabla da el número, y el camino dice qué hay que hacer.',
    cita: DAG,
  },
  {
    id: 'camino/llegada',
    padre: 'camino',
    nombre: 'La llegada',
    categoria: 'ilustracion',
    queEs: 'La casilla de las dos palabras enteras. Vale 3.',
    porQue: 'Es la pregunta del principio, y la última que se contesta.',
    cita: TABLA,
  },
];

const lamina: Lamina = {
  id: 'lam-dag-de-subproblemas',
  titulo: 'La distancia entre dos palabras, dibujada como un mapa',
  pregunta: '¿Por qué calcular una distancia de edición es buscar el camino más corto?',
  piezas,
  relaciones: [
    {
      tipo: 'precede',
      desde: 'tabla/salida',
      hacia: 'tabla/arriba',
      explicacion: 'Desde aquí se va poniendo una letra detrás de otra.',
    },
    {
      tipo: 'precede',
      desde: 'tabla/salida',
      hacia: 'tabla/izquierda',
      explicacion: 'O quitándolas.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas/abajo',
      hacia: 'tabla/casilla',
      explicacion: 'Desde «ma» y «carp», que vale 3, quitando la ce. Serían 4.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas/derecha',
      hacia: 'tabla/casilla',
      explicacion: 'Desde «mac» y «car», que vale 2, poniendo una pe. Son 3.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas/diagonal',
      hacia: 'tabla/casilla',
      explicacion: 'Desde «ma» y «car», que vale 2, cambiando la ce por una pe. También son 3.',
    },
    {
      tipo: 'alimenta',
      desde: 'flechas/gratis',
      hacia: 'camino',
      explicacion: 'Las cuatro letras que coinciden, la primera «a» y «eta», no suman nada.',
    },
    {
      tipo: 'precede',
      desde: 'tabla/casilla',
      hacia: 'camino/llegada',
      explicacion: 'Las tres letras que faltan son iguales en las dos palabras, y se llega sin pagar más.',
    },
  ],
  recorridos: [
    {
      id: 'el-mas-corto',
      titulo: 'De «maceta» a «carpeta»',
      pasos: [
        { pieza: 'tabla/salida', texto: 'No hay nada escrito, y no se ha pagado nada.' },
        { pieza: 'flechas/diagonal', texto: 'La eme pasa a ser una ce. Va 1.' },
        { pieza: 'flechas/gratis', texto: 'La a es la misma. Sigue en 1.' },
        { pieza: 'flechas/derecha', texto: 'Se pone una erre. Van 2.' },
        { pieza: 'tabla/casilla', texto: 'La ce pasa a ser una pe. Van 3.' },
        { pieza: 'camino/llegada', texto: 'Por las tres diagonales gratis de «eta», y en total son 3.' },
      ],
    },
    {
      id: 'por-filas',
      titulo: 'Rellenar la tabla por filas',
      pasos: [
        { pieza: 'tabla/arriba', texto: 'La primera fila se escribe sin mirar nada.' },
        { pieza: 'tabla/izquierda', texto: 'El principio de cada fila, tampoco.' },
        {
          pieza: 'tabla/casilla',
          texto: 'Las demás, de izquierda a derecha. Cuando le toca a una, sus tres vecinas ya están.',
        },
        { pieza: 'camino/llegada', texto: 'La última es la respuesta.' },
      ],
    },
  ],
  omite: [
    'Los otros caminos igual de cortos. Hay más de una manera de hacer tres cambios, y se dibuja la que da el programa.',
    'Que solo hacen falta dos filas a la vez. Aquí está la tabla entera, que es lo que se necesita para volver por el camino.',
  ],
  fuentes: [TABLA, DAG],
};

export default lamina;
