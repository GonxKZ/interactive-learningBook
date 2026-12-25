import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPYTHON = { recurso: '09-2026-cpython-objects-object', lugar: 'líneas 2652 a 2658' };

const lamina: Lamina = {
  id: 'lam-hamt',
  titulo: 'Buscar una palabra en un árbol de treinta y dos ramas',
  pregunta: '¿Cómo se sabe por qué rama hay que bajar sin comparar claves?',
  omite: [
    'Dos claves distintas pueden tener el mismo hash de 32 bits. CPython tiene una tercera clase de nodo para eso, y el programa de este capítulo no lo resuelve.',
    'Del hash solo se dibujan los tres primeros grupos de cinco bits.',
    'Las cuatro palabras del texto van cada una por una rama. Se ha añadido «taza», que coincide con «mesa» en la 18, para que haya un segundo nivel.',
    'El nodo de treinta y dos huecos lleva las mismas cuatro ramas, para poder compararlo con el otro.',
  ],
  fuentes: [CPYTHON],
  piezas: [
    {
      id: 'hash',
      padre: null,
      nombre: 'El hash de la clave',
      ingles: 'hash',
      categoria: 'ilustracion',
      queEs: 'Un número de 32 bits que se calcula a partir del texto. Aquí lo hace `crc32`.',
      porQue: 'Reparte las claves por las ramas aunque se parezcan mucho entre ellas.',
    },
    {
      id: 'primeros',
      padre: 'hash',
      nombre: 'Los cinco bits de abajo',
      categoria: 'ilustracion',
      queEs: 'Un número del 0 al 31. Para «silla» es el 10.',
      porQue: 'Con cinco bits se elige una rama entre treinta y dos.',
    },
    {
      id: 'segundos',
      padre: 'hash',
      nombre: 'Los cinco siguientes',
      categoria: 'ilustracion',
      queEs: 'Eligen la rama en el segundo nivel. Para «silla», la 21.',
      porQue: 'Solo se miran si en el primer nivel había otro nodo.',
    },
    {
      id: 'raiz',
      padre: null,
      nombre: 'Un nodo',
      categoria: 'ilustracion',
      queEs: 'Un mapa de 32 bits y los huecos que hacen falta, ni uno más.',
      porQue: 'Guardar los treinta y dos huecos en todos los nodos llenaría la memoria de huecos vacíos.',
    },
    {
      id: 'mapa',
      padre: 'raiz',
      nombre: 'El mapa de bits',
      ingles: 'bitmap',
      categoria: 'ilustracion',
      queEs: 'Un bit por cada rama posible. Vale 1 si esa rama existe.',
      porQue: 'Contando los unos que hay por debajo de un bit se sabe en qué hueco está su rama.',
      sinElla: 'Habría que recorrer los huecos preguntando de qué rama es cada uno.',
    },
    {
      id: 'pareja',
      padre: 'raiz',
      nombre: 'Un hueco con una pareja',
      categoria: 'ilustracion',
      queEs: 'La clave y su valor.',
      porQue:
        'Es la única clave que ha llegado hasta aquí. Falta compararla, porque el hash de otra puede empezar igual.',
    },
    {
      id: 'hijo',
      padre: 'raiz',
      nombre: 'Un hueco con otro nodo',
      categoria: 'ilustracion',
      queEs: 'Señala a un nodo del segundo nivel.',
      porQue: 'Dos o más claves coincidían en sus cinco primeros bits.',
    },
    {
      id: 'completo',
      padre: null,
      nombre: 'Un nodo con todos los huecos',
      ingles: 'array node',
      categoria: 'implementacion',
      queEs: 'La otra clase de nodo de CPython. Ocupa lo mismo tenga las ramas que tenga.',
      porQue: 'Con muchas ramas ocupadas, el mapa ahorra poco sitio.',
      cita: CPYTHON,
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'primeros', hacia: 'mapa', explicacion: 'Eligen qué bit se mira.' },
    { tipo: 'controla', desde: 'segundos', hacia: 'hijo', explicacion: 'Eligen el bit en el nodo de abajo.' },
    { tipo: 'describe', desde: 'mapa', hacia: 'pareja', explicacion: 'Dice que existe y en qué hueco está.' },
    { tipo: 'describe', desde: 'mapa', hacia: 'hijo', explicacion: 'Lo mismo, si es un nodo.' },
    { tipo: 'equivale', desde: 'completo', hacia: 'raiz', explicacion: 'Hace el mismo papel, sin mapa.' },
  ],
  recorridos: [
    {
      id: 'buscar-silla',
      titulo: 'Buscar «silla»',
      pasos: [
        { pieza: 'hash', texto: 'Se calcula el hash del texto, una vez.' },
        { pieza: 'primeros', texto: 'Sus cinco bits de abajo dan 10.' },
        { pieza: 'mapa', texto: 'El bit 10 del mapa está a 1, así que la rama existe.' },
        { pieza: 'raiz', texto: 'Por debajo del bit 10 solo hay otro 1, el del bit 2. Es el segundo hueco.' },
        { pieza: 'pareja', texto: 'Hay una pareja y su clave es «silla». Vale 5.' },
      ],
    },
  ],
};

export default lamina;
