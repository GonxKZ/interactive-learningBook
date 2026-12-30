/** Lo que se cuenta de cada imagen de la película: la de cada parada, las dos del camino hasta la primera y la última. */
interface Fotograma {
  /** Lo que hay en ella, para quien no la ve. */
  readonly seVe: string;
  /** En qué hay que fijarse. */
  readonly pie: string;
}

export const FOTOGRAMAS: Readonly<Record<string, Fotograma>> = {
  tecla: {
    seVe: 'Un teclado delante de un ordenador. La tecla Intro está hundida y con luz, y por el cable que va del teclado al ordenador corre un destello.',
    pie: 'La tecla Intro, recién pulsada.',
  },
  procesador: {
    seVe: 'La placa del ordenador, con el procesador en medio. Por la derecha le llega la luz de la tecla, y por detrás salen de él muchas pistas hacia el módulo de memoria.',
    pie: 'El aviso de la tecla entra por la derecha. Las pistas de detrás, muchas y muy juntas, van a la memoria.',
  },
  chips: {
    seVe: 'El módulo de memoria, de pie en su ranura. A cada uno de sus ocho chips le llega la luz por un manojo de pistas.',
    pie: 'La misma orden llega a los ocho a la vez. La H está en el quinto.',
  },
  banco: {
    seVe: 'La superficie de un banco, una cuadrícula con los colores del nácar. Una línea encendida la cruza de lado a lado.',
    pie: 'Uno de los ocho bancos del chip, visto desde arriba. La línea encendida es la fila que se ha pedido.',
  },
  vasos: {
    seVe: 'Cientos de vasos altos y finos, puestos en filas. A los de delante se les ve el interior: unos están llenos de luz y otros, vacíos. Ocho seguidos llevan al pie su cifra: 0 1 0 0 1 0 0 0.',
    pie: 'Los de la H llevan su cifra al pie. De los ocho hay dos llenos.',
  },
  cristal: {
    seVe: 'Los átomos del silicio, en filas que se repiten, y encima el óxido, liso. Entre los de arriba pasan electrones.',
    pie: 'El óxido es la capa lisa de arriba. Los electrones pasan justo debajo, entre los átomos del silicio.',
  },
  repuesta: {
    seVe: 'Los mismos vasos. Los que estaban llenos lo están casi del todo otra vez, y en el fondo de los demás queda un poco de luz.',
    pie: 'Los mismos vasos, 13,75 nanosegundos después de abrir la fila. Van por el 90 %.',
  },
  vuelta: {
    seVe: 'El módulo, con algo escrito en cada chip: 01, 00, 02 y 00 en los cuatro primeros, y las letras de «Hola» en los otros.',
    pie: 'El primero de los ocho viajes. Cada chip pone un byte, y el quinto pone la H.',
  },
  sala: {
    seVe: 'Una sala con armarios de servidores al fondo y una mesa con el ordenador, una taza y un cuaderno. En la pantalla pone «Hola, mundo».',
    pie: 'La película acaba donde empezó, con once letras más en la pantalla.',
  },
};

/** Las seis paradas: su imagen, el título de su apartado en `/descenso/`, el ancla que le sale de él y la pregunta que contesta. */
export const ETAPAS: readonly Readonly<Record<'id' | 'titulo' | 'ancla' | 'pregunta', string>>[] = [
  {
    id: 'chips',
    titulo: 'Una orden para ocho chips',
    ancla: 'una-orden-para-ocho-chips',
    pregunta: '¿Por qué hacen falta ocho chips para leer una letra?',
  },
  {
    id: 'banco',
    titulo: 'Una fila entera para leer un byte',
    ancla: 'una-fila-entera-para-leer-un-byte',
    pregunta: '¿Por qué hay que mover 65\u202f536 bits para leer ocho?',
  },
  {
    id: 'vasos',
    titulo: 'La letra H son ocho vasos',
    ancla: 'la-letra-h-son-ocho-vasos',
    pregunta: '¿Cuánto dura una H si nadie la mira?',
  },
  {
    id: 'cristal',
    titulo: 'El paso bajo la puerta',
    ancla: 'el-paso-bajo-la-puerta',
    pregunta: '¿Cómo se abre un grifo en el que no se mueve nada?',
  },
  {
    id: 'repuesta',
    titulo: 'Leer es volver a escribir',
    ancla: 'leer-es-volver-a-escribir',
    pregunta: 'Leer la letra la ha estropeado. ¿Quién la recompone?',
  },
  {
    id: 'vuelta',
    titulo: 'La línea vuelve en ocho viajes',
    ancla: 'la-línea-vuelve-en-ocho-viajes',
    pregunta: '¿Por qué llegan 64 bytes si solo hacía falta uno?',
  },
];
