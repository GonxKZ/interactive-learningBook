import type { Lamina } from '#dominio/anatomia/lamina.ts';

const shun = (lugar: string) => ({ recurso: 'mit-6172-2018-lec22', lugar });

const lamina: Lamina = {
  id: 'lam-grafo-en-csr',
  titulo: 'Un grafo en dos arrays',
  pregunta: '¿Cómo se encuentran los vecinos de uno sin ningún puntero?',
  omite: [
    'Los pesos. Si cada arista tuviera el suyo, iría en otro array del mismo largo que el de los vecinos.',
    'Las líneas de caché. Con un grafo tan pequeño, cada array cabe entero en una.',
    'La tabla de parejas lleva un número por casilla. En un programa basta con un bit.',
    'Los trozos de los vectores están dibujados uno al lado de otro. En un programa están donde los haya puesto `malloc`.',
    'Un vector guarda tres direcciones. Aquí pone, en su lugar, cuántos vecinos hay y cuántos caben.',
  ],
  fuentes: [shun('pp. 13 a 18, 22 y 23')],
  piezas: [
    {
      id: 'dibujo',
      padre: null,
      nombre: 'El grafo',
      categoria: 'ilustracion',
      queEs: 'Seis vértices y nueve aristas, cada una en un sentido.',
      porQue:
        'Es lo que hay que guardar: qué vértices hay y adónde se va desde cada uno. La forma del dibujo no se guarda.',
      termino: 'grafo',
    },
    {
      id: 'dibujo/v0',
      padre: 'dibujo',
      nombre: 'El vértice 0',
      categoria: 'ilustracion',
      queEs: 'De él se va al 1, al 3 y al 4.',
      porQue: 'Es el primero, y sus vecinos ocupan las primeras casillas del array.',
    },
    {
      id: 'dibujo/v1',
      padre: 'dibujo',
      nombre: 'El vértice 1',
      categoria: 'ilustracion',
      queEs: 'De él se va al 2 y al 4.',
      porQue:
        'Sus vecinos van detrás de los del 0. Para darle otro hay que mover todos los que vienen después.',
    },
    {
      id: 'dibujo/v2',
      padre: 'dibujo',
      nombre: 'El vértice 2',
      categoria: 'ilustracion',
      queEs: 'Le llegan dos aristas y no sale ninguna.',
      porQue: 'Empieza en la misma casilla que el 3, y por eso se sabe que no tiene vecinos.',
    },
    {
      id: 'dibujo/v3',
      padre: 'dibujo',
      nombre: 'El vértice 3',
      categoria: 'ilustracion',
      queEs: 'De él se va al 0 y al 4.',
      porQue: 'Entre él y el 0 hay una arista en cada sentido, y se guardan las dos.',
    },
    {
      id: 'dibujo/v4',
      padre: 'dibujo',
      nombre: 'El vértice 4',
      categoria: 'ilustracion',
      queEs: 'Le llegan tres aristas y salen dos, al 5 y al 2.',
      porQue: 'Adónde va se lee en dos casillas. Quién llega a él no se sabe sin mirar todo el array.',
    },
    {
      id: 'dibujo/v5',
      padre: 'dibujo',
      nombre: 'El vértice 5',
      categoria: 'ilustracion',
      queEs: 'Le llega una arista y no sale ninguna.',
      porQue: 'Detrás de él no hay otro vértice que diga dónde acaban los suyos.',
    },
    {
      id: 'inicio',
      padre: null,
      nombre: 'Dónde empieza cada uno',
      ingles: 'offsets',
      categoria: 'implementacion',
      queEs: 'Un array con un número por vértice, y otro más al final.',
      porQue:
        'Los vecinos de todos están seguidos en el otro array, y aquí se mira dónde empiezan los de cada uno.',
      sinElla: 'Se tendrían los números de los vecinos sin saber de quién es cada uno.',
      cita: shun('p. 15'),
    },
    {
      id: 'inicio/empieza',
      padre: 'inicio',
      nombre: 'Una casilla de inicio',
      categoria: 'implementacion',
      queEs: 'El número de la casilla en la que empiezan los vecinos de un vértice.',
      porQue: 'Con ella y la siguiente se sabe dónde están todos y cuántos son.',
      cita: shun('p. 22'),
    },
    {
      id: 'inicio/total',
      padre: 'inicio',
      nombre: 'La casilla de más',
      categoria: 'implementacion',
      queEs: 'Cuántas aristas hay en total.',
      porQue: 'Le dice al último vértice dónde acaban los suyos.',
      sinElla: 'Habría que preguntar en cada vértice si es el último.',
      cita: shun('p. 22'),
    },
    {
      id: 'marca',
      padre: null,
      nombre: 'Una marca',
      categoria: 'ilustracion',
      queEs: 'El sitio al que lleva un número de `inicio`.',
      porQue:
        'Entre una marca y la siguiente están los vecinos de un vértice, y si caen juntas no hay ninguno.',
    },
    {
      id: 'vecinos',
      padre: null,
      nombre: 'Los vecinos de todos',
      ingles: 'edges',
      categoria: 'implementacion',
      queEs: 'Un array con el destino de cada arista. Primero van las que salen del 0, después las del 1…',
      porQue: 'Los de un mismo vértice están seguidos, y se leen avanzando de casilla en casilla.',
      termino: 'csr',
      cabida: [{ cuantos: 16, de: 'vecinos de 4 bytes por línea de caché' }],
      cita: shun('p. 15'),
    },
    {
      id: 'vecinos/arista',
      padre: 'vecinos',
      nombre: 'Una arista',
      categoria: 'implementacion',
      queEs: 'El número del vértice al que llega.',
      porQue: 'De cuál sale no está escrito, porque se sabe por el sitio que ocupa.',
    },
    {
      id: 'tabla',
      padre: null,
      nombre: 'La tabla de parejas',
      ingles: 'adjacency matrix',
      categoria: 'implementacion',
      queEs: 'Una casilla por cada pareja de vértices, con un 1 si hay arista y un 0 si no.',
      porQue: 'Con leer una sola casilla se sabe si dos están unidos.',
      cita: shun('p. 13'),
    },
    {
      id: 'vectores',
      padre: null,
      nombre: 'Un vector por vértice',
      ingles: 'adjacency list',
      categoria: 'implementacion',
      queEs: 'Los vecinos de cada vértice, cada uno en su propio trozo de memoria.',
      porQue: 'Para añadir una arista solo hay que tocar los de un vértice.',
      termino: 'lista-de-adyacencia',
      cita: shun('p. 14'),
    },
  ],
  relaciones: [
    ...['v0', 'v1', 'v2', 'v3', 'v4', 'v5'].map((v) => ({
      tipo: 'traduce' as const,
      desde: `dibujo/${v}`,
      hacia: 'inicio/empieza',
      explicacion: 'Su número es la casilla de `inicio` que hay que leer.',
    })),
    {
      tipo: 'traduce',
      desde: 'inicio/empieza',
      hacia: 'marca',
      explicacion: 'El número que lleva dentro dice delante de qué casilla cae.',
    },
    {
      tipo: 'traduce',
      desde: 'inicio/total',
      hacia: 'marca',
      explicacion: 'La suya cae detrás de todos los vecinos.',
    },
    {
      tipo: 'precede',
      desde: 'marca',
      hacia: 'vecinos/arista',
      explicacion: 'Detrás de cada una está el primer vecino de su vértice, si tiene alguno.',
    },
    {
      tipo: 'necesita',
      desde: 'vecinos',
      hacia: 'inicio',
      explicacion: 'Sin él no se sabe de quién es cada vecino.',
    },
    {
      tipo: 'equivale',
      desde: 'dibujo',
      hacia: 'vecinos',
      explicacion: 'Las nueve flechas son las nueve casillas.',
    },
    {
      tipo: 'equivale',
      desde: 'tabla',
      hacia: 'vecinos',
      explicacion: 'Son los unos de la tabla, fila a fila, cada uno con el número de su columna.',
    },
    {
      tipo: 'equivale',
      desde: 'vectores',
      hacia: 'vecinos',
      explicacion: 'Los mismos números, con los de cada vértice en un sitio distinto.',
    },
  ],
  recorridos: [
    {
      id: 'los-del-tres',
      titulo: 'Los vecinos del 3',
      pasos: [
        { pieza: 'dibujo/v3', texto: 'Se quiere saber adónde se va desde el 3 sin mirar el dibujo.' },
        {
          pieza: 'inicio/empieza',
          texto: 'En la casilla 3 de `inicio` hay un 5. Sus vecinos empiezan en la casilla 5 del otro array.',
        },
        {
          pieza: 'inicio/empieza',
          texto:
            'En la de al lado hay un 7, que es donde empiezan los del 4. Los del 3 acaban antes, en la 6.',
        },
        { pieza: 'vecinos/arista', texto: 'En la 5 hay un 0, así que una flecha va del 3 al 0.' },
        {
          pieza: 'vecinos/arista',
          texto: 'En la 6 hay un 4, y otra flecha va del 3 al 4. La siguiente es la 7, que ya es de otro.',
        },
      ],
    },
    {
      id: 'uno-sin-nadie',
      titulo: 'Un vértice sin vecinos',
      pasos: [
        { pieza: 'dibujo/v2', texto: 'Al 2 llegan dos flechas, y de él no sale ninguna.' },
        {
          pieza: 'inicio/empieza',
          texto: 'Se mira igual que los demás. En su casilla de `inicio` hay un 5, y ahí cae su marca.',
        },
        {
          pieza: 'marca',
          texto:
            'En la casilla siguiente hay otro 5. Las dos marcas caen juntas, y entre ellas no queda nada que leer.',
        },
      ],
    },
    {
      id: 'el-ultimo',
      titulo: 'El final del array',
      pasos: [
        { pieza: 'dibujo/v5', texto: 'El 5 es el último vértice, y de él no sale ninguna flecha.' },
        {
          pieza: 'inicio/empieza',
          texto: 'Sus vecinos empezarían en la casilla 9, y el array solo llega a la 8.',
        },
        {
          pieza: 'inicio/total',
          texto:
            'La casilla de más tiene otro 9. Empiezan en la 9 y acaban antes de la 9, así que no se lee ninguna.',
        },
        {
          pieza: 'vecinos/arista',
          texto:
            'Si se le da una arista, del 5 al 2, se escribe detrás de todas. Solo cambia el total, que pasa a 10.',
        },
      ],
    },
    {
      id: 'estan-unidos',
      titulo: '¿Hay arista del 0 al 4?',
      pasos: [
        { pieza: 'dibujo', texto: 'Se quiere saber si desde el 0 se puede ir al 4 de un solo paso.' },
        {
          pieza: 'marca',
          texto: 'Los vecinos del 0 van de la casilla 0 a la 2. Si el 4 está entre ellos, la arista existe.',
        },
        { pieza: 'vecinos/arista', texto: 'En la 0 hay un 1 y en la 1, un 3. Hay que seguir.' },
        {
          pieza: 'vecinos/arista',
          texto:
            'En la 2 está el 4. Ha habido que leer los tres vecinos, y para saber que uno no está también se leen todos.',
        },
      ],
    },
    {
      id: 'ida-y-vuelta',
      titulo: 'Ida y vuelta entre dos vértices',
      pasos: [
        { pieza: 'dibujo', texto: 'Entre el 0 y el 3 hay dos flechas, una en cada sentido.' },
        { pieza: 'vecinos/arista', texto: 'La que va del 0 al 3 es un 3 entre los vecinos del 0.' },
        {
          pieza: 'vecinos/arista',
          texto:
            'La que vuelve es un 0 entre los vecinos del 3. Se guardan por separado, y se puede quitar una y dejar la otra.',
        },
      ],
    },
    {
      id: 'quien-llega',
      titulo: 'Quién llega al 4',
      pasos: [
        { pieza: 'dibujo/v4', texto: 'Al 4 llegan tres flechas, y se quiere saber de dónde vienen.' },
        {
          pieza: 'vecinos',
          texto:
            'Hay un 4 en tres sitios, cada uno entre los vecinos de otro vértice. Para encontrarlos hay que mirar las nueve casillas.',
        },
        {
          pieza: 'vecinos',
          texto:
            'Se guarda también el grafo del revés, con todas las flechas dadas la vuelta. En los dos arrays cambia casi todo.',
        },
        {
          pieza: 'vecinos/arista',
          texto: 'Ahora los que llegan al 4 están seguidos, en las casillas 5, 6 y 7. Son el 0, el 1 y el 3.',
        },
      ],
    },
    {
      id: 'de-quien-es',
      titulo: 'De qué vértice sale una arista',
      pasos: [
        { pieza: 'vecinos/arista', texto: 'La casilla 4 solo dice que alguien va al 4.' },
        {
          pieza: 'inicio/empieza',
          texto:
            'Se busca en `inicio` el último número que no pase de 4. Es el 3 de la casilla 1, porque detrás viene un 5.',
        },
        { pieza: 'dibujo/v1', texto: 'La casilla 1 es la del vértice 1. La arista va del 1 al 4.' },
      ],
    },
    {
      id: 'anadir-una',
      titulo: 'Añadir la arista del 1 al 5',
      pasos: [
        {
          pieza: 'dibujo',
          texto: 'Se dibuja la flecha nueva. Los vecinos que ya tiene el 1 ocupan las casillas 3 y 4.',
        },
        {
          pieza: 'vecinos',
          texto:
            'El nuevo tiene que ir justo detrás, en la 5. Las cuatro que hay desde ahí se corren un sitio.',
        },
        {
          pieza: 'vecinos/arista',
          texto:
            'Se escribe el 5 en el hueco. Con los números que hay en `inicio`, todavía parece un vecino del 3.',
        },
        {
          pieza: 'inicio',
          texto: 'Se suma uno a las casillas 2 a 6. Para añadir una arista se han escrito diez números.',
        },
      ],
    },
    {
      id: 'construir',
      titulo: 'Construir los dos arrays',
      pasos: [
        {
          pieza: 'vecinos/arista',
          texto:
            'Las aristas llegan en cualquier orden. De cada una se tiene el vértice del que sale, a la izquierda, y el vértice al que va.',
        },
        {
          pieza: 'inicio',
          texto:
            'Se cuentan las que salen de cada uno, y la cuenta se apunta una casilla más allá. Del 0 salen tres, y ese 3 va en la casilla 1.',
        },
        {
          pieza: 'inicio',
          texto:
            'Se suman de izquierda a derecha, y en cada casilla quedan todas las que van antes. Ya se sabe dónde empieza cada vértice.',
        },
        {
          pieza: 'vecinos/arista',
          texto:
            'Se vuelve al principio de la lista. La primera sale del 4, que empieza en la casilla 7, y ahí se pone su 5.',
        },
        {
          pieza: 'vecinos',
          texto: 'Con las demás se hace lo mismo, cada una en la primera casilla libre de su vértice.',
        },
      ],
    },
    {
      id: 'la-tabla',
      titulo: 'Una casilla para cada pareja',
      pasos: [
        {
          pieza: 'tabla',
          texto:
            'La fila es el vértice del que se sale y la columna, el vértice al que se llega. Hay un 1 donde hay una arista.',
        },
        {
          pieza: 'tabla',
          texto:
            'Para saber si hay arista del 0 al 4 se mira la fila 0 en la columna 4. Hay un 1, y ha bastado una lectura.',
        },
        {
          pieza: 'tabla',
          texto:
            'Para ver los vecinos del 3 hay que leer su fila entera, y cuatro de las seis casillas son un 0.',
        },
        {
          pieza: 'tabla',
          texto: 'Añadir la arista del 1 al 5 es cambiar un 0 por un 1. Lo demás se queda donde estaba.',
        },
      ],
    },
    {
      id: 'sin-los-ceros',
      titulo: 'De la tabla a los dos arrays',
      pasos: [
        { pieza: 'tabla', texto: 'De las 36 casillas, 27 son un 0. Ocupan lo mismo que las otras.' },
        {
          pieza: 'vecinos/arista',
          texto:
            'Se quitan los ceros. Para no perder la columna de cada 1, se escribe su número en vez del 1.',
        },
        {
          pieza: 'vecinos',
          texto: 'Las filas se ponen una detrás de otra. Ya no se distingue dónde acaba cada una.',
        },
        { pieza: 'inicio', texto: 'Por eso en otro array se apunta dónde empieza cada fila.' },
      ],
    },
    {
      id: 'un-vector-por-vertice',
      titulo: 'Los vecinos, cada uno por su lado',
      pasos: [
        {
          pieza: 'vectores',
          texto:
            'En cada vector pone cuántos vecinos hay y cuántos caben, y de los que tienen alguno sale un hilo hasta su trozo de memoria.',
        },
        {
          pieza: 'vectores',
          texto:
            'Los del 2 y el 5 están vacíos y no tienen ningún trozo. Aun así ocupan 24 bytes, como los demás.',
        },
        {
          pieza: 'vectores',
          texto:
            'Se va a añadir la arista del 1 al 5, y en el trozo del 1 ya no cabe. Su vector pide otro el doble de grande.',
        },
        { pieza: 'vectores', texto: 'Copia los dos vecinos que tenía y pone el nuevo detrás.' },
        {
          pieza: 'vectores',
          texto: 'Libera el trozo de antes. Los vecinos de los demás no se han movido.',
        },
      ],
    },
  ],
};

export default lamina;
