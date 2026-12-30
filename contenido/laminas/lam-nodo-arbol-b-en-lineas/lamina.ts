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
  fuentes: [
    rao('pp. 3 a 5'),
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.12.1, p. 41' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§23.2.7.1' },
  ],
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
      id: 'en-el-nodo',
      titulo: 'Buscar el 39 en el nodo de cuatro líneas',
      pasos: [
        {
          pieza: 'nodo/claves',
          texto:
            'Se sabe dónde empieza el nodo, y con eso, dónde están sus cuatro líneas. Las dos que llevan claves se piden a la vez.',
        },
        {
          pieza: 'nodo/claves',
          texto: 'Llegan casi juntas. Se comparan las veinte claves, y nueve son menores que 39.',
        },
        {
          pieza: 'nodo/hijos',
          texto:
            'Toca el décimo hijo. Su dirección está en la tercera línea, que va detrás de las otras dos y suele venir ya de camino.',
        },
        {
          pieza: 'nodo/hijos',
          texto:
            'Ahora se sabe dónde empieza ese hijo, del que cuelga lo que va del 37 al 40, y se pide. La cuarta línea no ha hecho falta.',
        },
      ],
    },
    {
      id: 'en-el-binario',
      titulo: 'Buscar el 39 en cuatro nodos sueltos',
      pasos: [
        {
          pieza: 'binario/primero',
          texto: 'Se pide el primer nodo. De los otros tres no se sabe ni dónde están.',
        },
        {
          pieza: 'binario/primero',
          texto:
            'Llega. El 39 es mayor que 32, y el puntero de la derecha dice dónde está el siguiente. Hasta ahora no se podía pedir.',
        },
        { pieza: 'binario/segundo', texto: 'Segunda espera, y es un 48. Se sigue por la izquierda.' },
        { pieza: 'binario/tercero', texto: 'Tercera, y es un 40. Otra vez por la izquierda.' },
        {
          pieza: 'binario/cuarto',
          texto:
            'Cuarta. Con el 36 se sigue por la derecha, y queda un camino de los 16. Han sido cuatro esperas, una detrás de otra.',
        },
      ],
    },
    {
      id: 'segun-la-clave',
      titulo: 'Qué líneas hacen falta según la clave',
      pasos: [
        {
          pieza: 'nodo/mezcla',
          texto:
            'Buscando el 10 hay dos claves menores. El tercer hijo está en la segunda línea, que se ha leído de todas formas. Con dos líneas basta.',
        },
        { pieza: 'nodo/hijos', texto: 'Buscando el 39 hay nueve, y hace falta la tercera.' },
        {
          pieza: 'nodo/hijos',
          texto:
            'Buscando el 77 hay diecinueve. El vigésimo hijo está en la cuarta, y ahora es la tercera la que no hace falta.',
        },
      ],
    },
    {
      id: 'los-extremos',
      titulo: 'Una menor que todas y otra mayor',
      pasos: [
        {
          pieza: 'nodo/mezcla',
          texto:
            'Buscando el 3 no hay ninguna clave menor. Toca el primer hijo, donde cuelga todo lo que no pasa de 4.',
        },
        {
          pieza: 'nodo/hijos',
          texto:
            'Buscando el 90 son menores las veinte. Toca el último hijo, del que cuelga todo lo que pasa de 80, y la tercera línea no se ha llegado a pedir.',
        },
      ],
    },
    {
      id: 'esta-escrita',
      titulo: 'Buscar el 36, que está escrito en el nodo',
      pasos: [
        {
          pieza: 'nodo/claves',
          texto: 'Aquí se ve el 36, y la búsqueda no se para. Cuenta las menores, como siempre, y son ocho.',
        },
        {
          pieza: 'nodo/hijos',
          texto:
            'Toca el noveno hijo, que lleva a lo que va del 33 al 36. El de arriba es una copia puesta para separar, y el de verdad está en una hoja.',
        },
      ],
    },
    {
      id: 'a-medio-llenar',
      titulo: 'Un nodo a medio llenar',
      pasos: [
        {
          pieza: 'nodo/mezcla',
          texto:
            'Así queda un nodo cuando se parte uno lleno, con diez claves y once hijos. En las casillas de clave que sobran se pone el entero más grande que hay, que aquí es el ∞.',
        },
        {
          pieza: 'nodo/hijos',
          texto:
            'Buscando el 39 salen nueve menores, igual que con el nodo lleno. El ∞ no es menor que nada, así que se puede contar sin mirar cuántas casillas están ocupadas.',
        },
        {
          pieza: 'nodo/hijos',
          texto:
            'Con el nodo lleno se leen esas mismas tres líneas y se elige entre 21 caminos. A medio llenar eran once.',
        },
      ],
    },
    {
      id: 'meter-una',
      titulo: 'Una clave más en el nodo',
      pasos: [
        {
          pieza: 'nodo/hijos',
          texto:
            'El sexto hijo guardaba lo que va del 21 al 24. Se ha llenado, se ha partido por el 22, y este nodo tiene que apuntar a las dos mitades.',
        },
        {
          pieza: 'nodo/claves',
          texto: 'Las cinco claves de detrás del 20 se corren una casilla, y sus cinco hijos también.',
        },
        {
          pieza: 'nodo/mezcla',
          texto:
            'Entran el 22 y la dirección del hijo nuevo, y la cuenta sube. No ha habido que esperar a nada, porque las tres líneas ya se habían traído al bajar.',
        },
      ],
    },
    {
      id: 'no-cabe',
      titulo: 'Una clave más en un nodo lleno',
      pasos: [
        {
          pieza: 'nodo/mezcla',
          texto: 'Se ha partido el sexto hijo, y aquí ya hay veinte claves. No queda sitio para el 22.',
        },
        {
          pieza: 'nodo/claves',
          texto:
            'Se quedan las diez primeras. El 44 sube al nodo de arriba, y las nueve de detrás se van a un nodo nuevo, del que se ve la primera línea. Con ellas se van también sus diez hijos.',
        },
        { pieza: 'nodo/claves', texto: 'Ahora sí cabe. El 22 es menor que 44, así que entra en esta mitad.' },
      ],
    },
    {
      id: 'un-solo-puntero',
      titulo: 'El mismo nodo con un solo puntero',
      pasos: [
        {
          pieza: 'nodo/hijos',
          texto: 'De los 256 bytes del nodo, 168 son direcciones. En cada búsqueda se usa una.',
        },
        {
          pieza: 'nodo/claves',
          texto:
            'Si los hijos se guardan seguidos en la memoria, basta con la dirección del primero. El tercero está dos nodos más allá, y en este sobra mucho sitio.',
        },
        {
          pieza: 'nodo',
          texto:
            'Donde estaban las otras veinte direcciones caben 41 claves más. Son 61 claves, y se elige entre 62 caminos.',
        },
      ],
    },
  ],
};

export default lamina;
