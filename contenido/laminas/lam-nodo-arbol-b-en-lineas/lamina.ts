import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const rao = (lugar: string) => ({ recurso: 'rao-ross-2000-csb', lugar });

/** Lo que imprime `arboles-para-la-cache/mas`, paso `por-dentro`. */
const visto = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'lo escribe `arboles-para-la-cache/mas`',
});

const lamina: Lamina = {
  id: 'lam-nodo-arbol-b-en-lineas',
  titulo: 'Un nodo de cuatro líneas y cuatro nodos de una',
  pregunta: '¿Qué se aprovecha de cada línea de caché en un árbol B y en un árbol binario?',
  omite: [
    'El nodo es uno de los de arriba de `ArbolMas<256>`, el árbol B+ de este capítulo, con claves de 4 bytes y punteros de 8. Está lleno, y lo normal es que esté a dos tercios.',
    'Los nodos del árbol binario son de `std::set<int>`, de libstdc++. Se dibujan al principio de una línea, y `malloc` a veces los deja entre dos.',
    'No se dibujan las hojas de ninguno de los dos.',
  ],
  fuentes: [rao('pp. 3 y 4')],
  piezas: [
    {
      id: 'nodo',
      padre: null,
      nombre: 'Un nodo del árbol B+',
      categoria: 'implementacion',
      queEs: '256 bytes seguidos, con 20 claves y 21 hijos.',
      porQue: 'Elige entre 21 caminos con un solo viaje, que es lo que se hace esperar.',
      cifras: [visto('lo que ocupa', '256 bytes')],
      termino: 'arbol-b-mas',
    },
    {
      id: 'nodo/claves',
      padre: 'nodo',
      nombre: 'La primera línea',
      categoria: 'implementacion',
      queEs: 'Dieciséis claves, y nada más.',
      porQue: 'Se comparan todas. No hay ni un byte que no se use.',
      sinElla: 'No se sabría por qué hijo seguir.',
      ocupa: { regla: 'bytes del nodo', desde: 0, hasta: 63 },
      termino: 'linea-de-cache',
    },
    {
      id: 'nodo/mezcla',
      padre: 'nodo',
      nombre: 'La segunda línea',
      categoria: 'implementacion',
      queEs: 'Las cuatro claves que faltan, la cuenta de las que hay y los cinco primeros hijos.',
      porQue: 'Se lee siempre, por las claves. Uno de cada cuatro caminos ya sale de aquí.',
      ocupa: { regla: 'bytes del nodo', desde: 64, hasta: 127 },
    },
    {
      id: 'nodo/hijos',
      padre: 'nodo',
      nombre: 'La tercera línea',
      categoria: 'implementacion',
      queEs: 'Las direcciones de los ocho hijos siguientes.',
      porQue: 'Se lee solo si toca uno de ellos, y de los ocho hace falta uno.',
      ocupa: { regla: 'bytes del nodo', desde: 128, hasta: 191 },
      termino: 'puntero',
    },
    {
      id: 'nodo/ultimos',
      padre: 'nodo',
      nombre: 'La cuarta línea',
      categoria: 'implementacion',
      queEs: 'Las direcciones de los ocho últimos.',
      porQue: 'Como la tercera. En una búsqueda se lee una de las dos, o ninguna.',
      detalle: [
        'Los punteros ocupan dos tercios del nodo. El CSB+ guarda solo el primero y llena de claves lo que ocupaban los demás.',
      ],
      ocupa: { regla: 'bytes del nodo', desde: 192, hasta: 255 },
      cita: rao('p. 4'),
    },
    {
      id: 'binario',
      padre: null,
      nombre: 'Cuatro pisos de `std::set`',
      categoria: 'implementacion',
      queEs: 'Cuatro nodos de 40 bytes, cada uno en un sitio cualquiera de la memoria.',
      porQue: 'Entre los cuatro eligen entre 16 caminos, algo menos que el nodo de al lado.',
      cifras: [visto('lo que ocupa cada uno', '40 bytes')],
    },
    {
      id: 'binario/primero',
      padre: 'binario',
      nombre: 'El primer nodo',
      categoria: 'implementacion',
      queEs: 'Una línea, y de ella se usan 12 bytes, la clave y un puntero.',
      porQue: 'La clave dice por dónde seguir, y el puntero, dónde está lo siguiente.',
    },
    {
      id: 'binario/segundo',
      padre: 'binario',
      nombre: 'El segundo',
      categoria: 'implementacion',
      queEs: 'Otra línea, en otra parte.',
      porQue: 'Su dirección está escrita en el anterior, y hasta que ese no llega no se puede pedir.',
    },
    {
      id: 'binario/tercero',
      padre: 'binario',
      nombre: 'El tercero',
      categoria: 'implementacion',
      queEs: 'Otra más.',
      porQue: 'Vuelve a empezar la espera.',
    },
    {
      id: 'binario/cuarto',
      padre: 'binario',
      nombre: 'El cuarto',
      categoria: 'implementacion',
      queEs: 'La última de las cuatro.',
      porQue: 'Cuatro viajes, uno detrás de otro, para cuatro comparaciones.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'nodo/claves',
      hacia: 'nodo/mezcla',
      explicacion: 'Van seguidas en la memoria, así que se piden las dos sin esperar a la primera.',
    },
    {
      tipo: 'controla',
      desde: 'nodo/claves',
      hacia: 'nodo/hijos',
      explicacion: 'Cuántas claves son menores que la buscada dice qué hijo toca.',
    },
    {
      tipo: 'controla',
      desde: 'nodo/mezcla',
      hacia: 'nodo/ultimos',
      explicacion: 'A los ocho últimos se llega si son menores trece claves o más.',
    },
    {
      tipo: 'apunta',
      desde: 'binario/primero',
      hacia: 'binario/segundo',
      explicacion: 'El puntero solo se conoce cuando ha llegado el nodo entero.',
    },
    {
      tipo: 'apunta',
      desde: 'binario/segundo',
      hacia: 'binario/tercero',
      explicacion: 'Aquí pasa lo mismo.',
    },
    {
      tipo: 'apunta',
      desde: 'binario/tercero',
      hacia: 'binario/cuarto',
      explicacion: 'Y aquí otra vez.',
    },
    {
      tipo: 'equivale',
      desde: 'nodo',
      hacia: 'binario',
      explicacion: 'Hacen más o menos el mismo trabajo. Uno espera una vez y el otro, cuatro.',
    },
  ],
  recorridos: [
    {
      id: 'buscar',
      titulo: 'La misma búsqueda en los dos',
      pasos: [
        {
          pieza: 'nodo/claves',
          texto: 'Se piden las dos líneas de claves a la vez y se comparan las veinte.',
        },
        {
          pieza: 'nodo/hijos',
          texto: 'Son menores nueve, así que toca el décimo hijo. Está en la tercera línea.',
        },
        { pieza: 'nodo', texto: 'Tres líneas, y de 21 caminos queda uno.' },
        { pieza: 'binario/primero', texto: 'Aquí se trae una línea para una clave.' },
        { pieza: 'binario/segundo', texto: 'Se espera a que llegue para saber cuál es la siguiente.' },
        { pieza: 'binario/cuarto', texto: 'Con cuatro líneas y cuatro esperas, de 16 caminos queda uno.' },
      ],
    },
  ],
};

export default lamina;
