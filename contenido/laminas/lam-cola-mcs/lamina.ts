import type { Lamina } from '#dominio/anatomia/lamina.ts';

const MCS = 'mellor-crummey-scott-1991-mcs';

const lamina: Lamina = {
  id: 'lam-cola-mcs',
  titulo: 'La cola de un cerrojo MCS',
  pregunta: '¿Qué mira cada hilo mientras espera, y qué escribe quien sale para que entre el siguiente?',
  omite: [
    'Se dibujan tres hilos en un momento concreto. A está dentro, B espera y C acaba de llegar y todavía no se ha enganchado.',
    'Cada nodo ocupa él solo una línea de caché. Los huecos que quedan sin usar no se dibujan.',
  ],
  fuentes: [{ recurso: MCS, lugar: '§2.4, p. 9 a 11 del PDF' }],
  piezas: [
    {
      id: 'ultimo',
      padre: null,
      nombre: '`ultimo`',
      categoria: 'implementacion',
      queEs: 'El cerrojo entero. Un puntero al nodo del último que ha llegado, o nulo si está libre.',
      porQue: 'Quien llega se pone aquí con un solo intercambio, y con lo que había sabe detrás de quién va.',
      sinElla: 'Dos hilos que llegaran a la vez no sabrían cuál va primero.',
      detalle: ['En la lámina ya señala al nodo de C, aunque B no se haya enterado todavía.'],
      termino: 'cerrojo-mcs',
      cita: { recurso: MCS, lugar: 'p. 10 del PDF' },
    },
    {
      id: 'nodo-a',
      padre: null,
      nombre: 'El nodo de A',
      categoria: 'implementacion',
      queEs: 'Lo trajo A al llegar. Encontró `ultimo` vacío, y por eso está dentro.',
      porQue: 'Lo sigue necesitando para saber a quién tiene que avisar al salir.',
      sinElla: 'A no podría soltar el cerrojo.',
    },
    {
      id: 'nodo-a/detras',
      padre: 'nodo-a',
      nombre: '`detras`',
      categoria: 'implementacion',
      queEs: 'Señala al nodo de B. Lo escribió B al llegar.',
      porQue: 'Es la dirección a la que hay que ir a avisar.',
      sinElla: 'A sabría que hay alguien y no sabría quién.',
    },
    {
      id: 'nodo-a/espera',
      padre: 'nodo-a',
      nombre: '`espera`',
      categoria: 'implementacion',
      queEs: 'No lo mira nadie, porque A no tuvo que esperar.',
      porQue: 'Todos los nodos son iguales, y al llegar no se sabe si va a hacer falta.',
    },
    {
      id: 'nodo-b',
      padre: null,
      nombre: 'El nodo de B',
      categoria: 'implementacion',
      queEs: 'B lleva un rato aquí, girando sobre su propio nodo.',
      porQue: 'Al estar en su línea de caché, preguntar no molesta a nadie.',
      sinElla: 'Tendría que mirar algo común a todos, como en el cerrojo de tiquetes.',
    },
    {
      id: 'nodo-b/detras',
      padre: 'nodo-b',
      nombre: '`detras`',
      categoria: 'implementacion',
      queEs: 'Vale nulo. C ya es el último, y aún no ha escrito aquí que va detrás de B.',
      porQue: 'Ponerse el último y engancharse son dos pasos, y entre los dos cabe cualquier cosa.',
      sinElla: 'Cuando B saliera no sabría a quién avisar.',
      detalle: ['Si B sale ahora, ve que `ultimo` no es él y espera a que esto deje de ser nulo.'],
      cita: { recurso: MCS, lugar: 'p. 10 del PDF' },
    },
    {
      id: 'nodo-b/espera',
      padre: 'nodo-b',
      nombre: '`espera`',
      categoria: 'implementacion',
      queEs: 'Vale `true`. B la lee una y otra vez, y solo la escribirá A, una vez, al salir.',
      porQue: 'Quien sale avisa solo a B. La línea de los demás se queda donde está.',
      sinElla: 'B no se enteraría de que le toca.',
    },
    {
      id: 'nodo-c',
      padre: null,
      nombre: 'El nodo de C',
      categoria: 'implementacion',
      queEs: 'C ha hecho el intercambio, sabe que va detrás de B y está a punto de escribirlo.',
      porQue: 'Enseña el único momento delicado del algoritmo.',
      sinElla: 'No se vería por qué, al salir, a veces hay que esperar un poco.',
    },
    {
      id: 'nodo-c/detras',
      padre: 'nodo-c',
      nombre: '`detras`',
      categoria: 'implementacion',
      queEs: 'Vale nulo, y aquí sí es verdad que no hay nadie más.',
      porQue: 'C lo dejó vacío antes de ponerse el último, para que nadie lea un puntero de otra vez.',
    },
    {
      id: 'nodo-c/espera',
      padre: 'nodo-c',
      nombre: '`espera`',
      categoria: 'implementacion',
      queEs: 'Vale `true` desde antes de engancharse.',
      porQue: 'Si lo pusiera después, podría tapar el `false` de B y esperar para siempre.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'ultimo',
      hacia: 'nodo-c',
      explicacion: 'El siguiente que llegue irá detrás de C.',
    },
    {
      tipo: 'apunta',
      desde: 'nodo-a/detras',
      hacia: 'nodo-b',
      explicacion: 'Lo escribió B en cuanto supo que A estaba delante.',
    },
    {
      tipo: 'controla',
      desde: 'nodo-a',
      hacia: 'nodo-b/espera',
      explicacion: 'Al salir, A pone aquí un `false`. Con eso ha soltado el cerrojo y se lo ha dado a B.',
    },
    {
      tipo: 'alimenta',
      desde: 'nodo-c',
      hacia: 'nodo-b/detras',
      explicacion: 'Lo siguiente que hará C será escribir aquí la dirección de su nodo.',
    },
    {
      tipo: 'necesita',
      desde: 'nodo-b/detras',
      hacia: 'ultimo',
      explicacion:
        'Si está a nulo, B mira aquí para saber si de verdad no hay nadie o es que aún no se ha enganchado.',
    },
    {
      tipo: 'equivale',
      desde: 'nodo-a/espera',
      hacia: 'nodo-c/espera',
      explicacion:
        'Es el mismo dato en cada nodo. A uno ya no le sirve y el otro lo va a mirar en cuanto se enganche.',
    },
    {
      tipo: 'precede',
      desde: 'nodo-c/detras',
      hacia: 'ultimo',
      explicacion:
        'Se deja a nulo antes de ponerse el último, porque desde ese momento lo puede escribir otro.',
    },
  ],
  recorridos: [
    {
      id: 'llega-c',
      titulo: 'Llega C',
      pasos: [
        { pieza: 'nodo-c/espera', texto: 'Prepara su nodo. Nadie detrás y toca esperar.' },
        { pieza: 'ultimo', texto: 'Se pone el último de un intercambio, y lo que había era el nodo de B.' },
        {
          pieza: 'nodo-b/detras',
          texto: 'Escribe en el nodo de B que va detrás. En la lámina, esto está a punto de pasar.',
        },
        { pieza: 'nodo-c', texto: 'Y se queda leyendo su propio nodo.' },
      ],
    },
    {
      id: 'sale-a',
      titulo: 'Sale A y entra B',
      pasos: [
        { pieza: 'nodo-a/detras', texto: 'A mira quién va detrás. Es B.' },
        { pieza: 'nodo-b/espera', texto: 'Escribe un `false` en el nodo de B, y no toca nada más.' },
        { pieza: 'nodo-b', texto: 'La línea de B cambia, B lo ve y entra. C ni se entera.' },
      ],
    },
    {
      id: 'sale-b-antes-de-tiempo',
      titulo: 'Sale B y C no se ha enganchado',
      pasos: [
        { pieza: 'nodo-b/detras', texto: 'B mira quién va detrás y ve un nulo.' },
        { pieza: 'ultimo', texto: 'Intenta dejar el cerrojo vacío, pero el último no es él. Hay alguien.' },
        { pieza: 'nodo-b/detras', texto: 'Espera aquí a que C diga quién es. Le falta un paso.' },
        { pieza: 'nodo-c/espera', texto: 'Ya lo sabe, y le avisa.' },
      ],
    },
  ],
};

export default lamina;
