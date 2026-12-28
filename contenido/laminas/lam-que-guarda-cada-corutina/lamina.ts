import type { Lamina } from '#dominio/anatomia/lamina.ts';

const N4134 = { recurso: '09-2014-wg21-n4134-nishanov-resumable-functions-v2', lugar: 'p. 3' };
const P1364 = {
  recurso: '09-2018-wg21-p1364r0-nishanov-fibers-under-magnifying-glass',
  lugar: 'pp. 1 y 3',
};
const CPYTHON = { recurso: '09-2026-cpython-generators', lugar: '«Generators»' };
const JEP = {
  recurso: '09-2023-jep-444-virtual-threads',
  lugar: '«Memory use and interaction with garbage collection»',
};

const lamina: Lamina = {
  id: 'lam-que-guarda-cada-corutina',
  titulo: 'Lo que queda en la memoria cuando una corutina se para',
  pregunta: '¿Qué hace falta para poder seguir, y dónde lo pone cada lenguaje?',
  omite: [
    'Las corutinas de C++20 tienen su propia lámina, con la promesa y los dos punteros del marco.',
    'Los tamaños salen de los programas del capítulo, y cada uno hace una cosa distinta. El de Java es el de diez llamadas a medias, ya compiladas.',
    'En los marcos de C no se separan unas llamadas de otras. Al optimizar, GCC mete varias en el mismo.',
  ],
  fuentes: [N4134, P1364, CPYTHON, JEP],
  piezas: [
    {
      id: 'pila-propia',
      padre: null,
      nombre: 'Una pila entera',
      ingles: 'stackful',
      categoria: 'ilustracion',
      queEs: 'La memoria que una corutina de Lua, o la nuestra de C, usa en lugar de la pila del hilo.',
      porQue: 'Al pararse no hay que mover nada. Se deja donde está y se cambia de pila.',
      termino: 'corutina-con-pila',
      cita: N4134,
    },
    {
      id: 'marcos',
      padre: 'pila-propia',
      nombre: 'Los marcos de todas las llamadas',
      categoria: 'ilustracion',
      queEs: 'Uno por cada función que estaba a medias cuando alguna de ellas decidió parar.',
      porQue: 'Por eso puede parar la de más adentro sin avisar a las demás.',
      sinElla: 'Solo podría parar la primera función.',
    },
    {
      id: 'registros',
      padre: 'pila-propia',
      nombre: 'Seis registros y una dirección',
      categoria: 'ilustracion',
      queEs: 'Lo último que se ha metido en la pila antes de irse.',
      porQue: 'Son los que una función tiene que conservar, y la dirección por la que seguir.',
    },
    {
      id: 'sin-usar',
      padre: 'pila-propia',
      nombre: 'Lo que sobra',
      categoria: 'ilustracion',
      queEs:
        'El resto de la pila reservada. Los quince pisos vacíos son páginas que nadie ha tocado, y todavía no tienen memoria.',
      porQue: 'Nadie sabe de antemano cuánto van a llamar las funciones de dentro.',
    },
    {
      id: 'trozo',
      padre: null,
      nombre: 'Un trozo de pila en el montón de Java',
      ingles: 'stack chunk',
      categoria: 'implementacion',
      queEs: 'Un objeto con los marcos que había en la pila al parar.',
      porQue: 'Crece y mengua según hace falta, así que no hay que reservar de más.',
      cita: JEP,
    },
    {
      id: 'generador',
      padre: null,
      nombre: 'Un generador de Python',
      categoria: 'implementacion',
      queEs: 'Un objeto que lleva dentro el marco de una sola función.',
      porQue: 'Ese marco nunca estuvo en la pila de C, así que pararse es dejar de ejecutarlo.',
      termino: 'generador',
      cita: CPYTHON,
    },
    {
      id: 'maquina',
      padre: null,
      nombre: 'Una máquina de estados',
      ingles: 'state machine',
      categoria: 'ilustracion',
      queEs: 'Lo que escriben los compiladores de C++ y de Rust a partir de una función que se para.',
      porQue: 'El compilador sabe en qué sitios se puede parar y qué variables hacen falta en cada uno.',
      termino: 'corutina-sin-pila',
      cita: P1364,
    },
    {
      id: 'numero',
      padre: 'maquina',
      nombre: 'Un número',
      categoria: 'ilustracion',
      queEs: 'Dice en cuál de los sitios se paró.',
      porQue:
        'Le basta con un byte o dos, aunque a mano se hayan gastado cuatro. En la pila haría falta una dirección, que son ocho.',
    },
    {
      id: 'vivas',
      padre: 'maquina',
      nombre: 'Las variables vivas',
      categoria: 'ilustracion',
      queEs: 'Las que se van a usar después de la parada.',
      porQue: 'Las demás se pueden perder.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'registros',
      hacia: 'marcos',
      explicacion: 'Con ellos sigue la función de más adentro.',
    },
    { tipo: 'compite', desde: 'sin-usar', hacia: 'marcos', explicacion: 'Se reservó para que cupieran más.' },
    { tipo: 'copia', desde: 'trozo', hacia: 'marcos', explicacion: 'Guarda lo mismo, sin lo que sobra.' },
    {
      tipo: 'equivale',
      desde: 'generador',
      hacia: 'maquina',
      explicacion: 'Una sola función parada en los dos.',
    },
    { tipo: 'describe', desde: 'numero', hacia: 'vivas', explicacion: 'Según el sitio, valen unas u otras.' },
    {
      tipo: 'equivale',
      desde: 'pila-propia',
      hacia: 'trozo',
      explicacion: 'Las dos dejan parar desde dentro de otra función.',
    },
  ],
  recorridos: [
    {
      id: 'de-mas-a-menos',
      titulo: 'De la que más guarda a la que menos',
      pasos: [
        { pieza: 'pila-propia', texto: 'Una pila completa, aunque esté casi vacía.' },
        { pieza: 'trozo', texto: 'Solo los marcos que había, copiados.' },
        { pieza: 'generador', texto: 'El marco de una función, con todas sus variables.' },
        { pieza: 'maquina', texto: 'De esa función, las variables que harán falta.' },
        { pieza: 'numero', texto: 'Y un número para saber por dónde seguir.' },
      ],
    },
  ],
};

export default lamina;
