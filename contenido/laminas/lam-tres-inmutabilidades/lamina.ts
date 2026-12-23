import type { Lamina } from '#dominio/anatomia/lamina.ts';

const JAVA = { recurso: '09-2026-jls27', lugar: '§4.12.4, p. 103' };
const OKASAKI = {
  recurso: '09-1996-okasaki-purely-functional-data-structures-thesis',
  lugar: 'p. 2',
};

const lamina: Lamina = {
  id: 'lam-tres-inmutabilidades',
  titulo: 'Tres cosas a las que se llama inmutable',
  pregunta: '¿Qué se queda quieto en cada una, y qué se puede mover todavía?',
  omite: [
    'Rust tiene su propia respuesta. Sin `mut` no se puede cambiar ni el nombre ni la lista, y la excepción se cuenta en otro capítulo.',
    'Los objetos no llevan dibujadas sus cabeceras.',
  ],
  fuentes: [JAVA, OKASAKI],
  piezas: [
    {
      id: 'nombre',
      padre: null,
      nombre: 'Un nombre fijo',
      ingles: 'final',
      categoria: 'norma',
      queEs: 'Una variable `final` de Java. Señala siempre al mismo objeto.',
      porQue: 'Quien lee el programa sabe que ese nombre no cambia de objeto a mitad de la función.',
      cita: JAVA,
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'La lista que señala',
      categoria: 'ilustracion',
      queEs: 'Un `ArrayList` corriente. Se le pueden añadir y quitar elementos.',
      porQue: '`final` habla de la flecha. De lo que hay al final de la flecha no dice nada.',
    },
    {
      id: 'objeto',
      padre: null,
      nombre: 'Un objeto que no cambia',
      categoria: 'ilustracion',
      queEs: 'Una tupla de Python con dos huecos. Lo que hay en ellos se decide al crearla.',
      porQue: 'Se puede dar a cualquiera sin miedo a que la cambie.',
      termino: 'inmutabilidad',
    },
    {
      id: 'dentro',
      padre: null,
      nombre: 'La lista de dentro',
      categoria: 'ilustracion',
      queEs: 'Una lista a la que señala uno de los huecos de la tupla.',
      porQue: 'La tupla guarda su dirección, y la dirección no cambia aunque la lista crezca.',
      sinElla: 'Con números y textos en los huecos, la tupla no cambiaría de ninguna manera.',
    },
    {
      id: 'version-vieja',
      padre: null,
      nombre: 'La versión de antes',
      categoria: 'ilustracion',
      queEs: 'La raíz de un árbol tal como estaba.',
      porQue: 'Se puede seguir usando después del cambio.',
      cita: OKASAKI,
      termino: 'estructura-persistente',
    },
    {
      id: 'version-nueva',
      padre: null,
      nombre: 'La versión de ahora',
      categoria: 'ilustracion',
      queEs: 'Otra raíz, con el elemento añadido.',
      porQue: 'Cambiar algo consiste en crear esta y no tocar la otra.',
      cita: OKASAKI,
    },
    {
      id: 'comun',
      padre: null,
      nombre: 'Lo que comparten',
      categoria: 'ilustracion',
      queEs: 'Los nodos a los que se llega desde las dos raíces.',
      porQue: 'Son iguales en las dos versiones, y nadie los va a cambiar.',
      sinElla: 'Cada versión sería una copia completa.',
      termino: 'comparticion-estructural',
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'nombre', hacia: 'lista', explicacion: 'Esta flecha no se puede mover.' },
    { tipo: 'apunta', desde: 'objeto', hacia: 'dentro', explicacion: 'Esta tampoco, y la lista sí cambia.' },
    { tipo: 'apunta', desde: 'version-vieja', hacia: 'comun', explicacion: 'Por aquí se llega a casi todo.' },
    { tipo: 'apunta', desde: 'version-nueva', hacia: 'comun', explicacion: 'Y por aquí también.' },
    {
      tipo: 'precede',
      desde: 'version-vieja',
      hacia: 'version-nueva',
      explicacion: 'Se hace a partir de ella.',
    },
  ],
  recorridos: [
    {
      id: 'que-se-mueve',
      titulo: 'Qué se puede mover en cada una',
      pasos: [
        { pieza: 'nombre', texto: 'La flecha está clavada.' },
        { pieza: 'lista', texto: 'La lista crece, y el nombre ve el elemento nuevo.' },
        { pieza: 'objeto', texto: 'Aquí están clavadas todas las flechas que salen del objeto.' },
        { pieza: 'dentro', texto: 'Lo que hay al otro lado de una de ellas cambia igual.' },
        { pieza: 'version-nueva', texto: 'En la tercera no se cambia nada. Se hace otra raíz.' },
        { pieza: 'comun', texto: 'Y las dos señalan a lo que tienen igual.' },
      ],
    },
  ],
};

export default lamina;
