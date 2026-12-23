import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const norma = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });
const morin = (lugar: string) => ({ recurso: 'morin-ods-2015', lugar });

/** Lo que imprime `tablas-hash/la-de-la-biblioteca`. */
const medido = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'con `long`, libstdc++ 15 y x86-64',
});

const lamina: Lamina = {
  id: 'lam-tabla-hash-encadenada-y-abierta',
  titulo: 'La misma clave en una tabla con listas y en una tabla abierta',
  pregunta: '¿Por cuántos sitios de la memoria hay que pasar para saber si una clave está?',
  omite: [
    'Los nodos se dibujan cerca del array. En un programa pueden estar en cualquier parte, cada uno donde lo haya puesto el asignador.',
    'Las direcciones no son las de una ejecución concreta. Los tamaños de los campos y cuántas casillas caben en una línea sí están a escala.',
    'La tabla con listas es la de libstdc++ 15. Otra biblioteca puede apuntar al primer nodo de cada casilla y no al anterior.',
    'La tabla abierta guarda una clave y un valor de 8 bytes por casilla, y usa sondeo lineal.',
  ],
  fuentes: [
    norma('§23.2.8.1, párr. 9'),
    { recurso: 'mit-6006-2020-lec04', lugar: 'p. 3' },
    morin('§5.1 y §5.2, pp. 107 a 117'),
  ],
  piezas: [
    {
      id: 'clave',
      padre: null,
      nombre: 'La clave que se busca',
      categoria: 'ilustracion',
      queEs: 'Un número de 8 bytes. Aquí no se sabe todavía si está en la tabla.',
      porQue: 'De ella sale todo lo demás. No hay índice ni orden que consultar.',
      termino: 'funcion-hash',
    },
    {
      id: 'eleccion',
      padre: null,
      nombre: 'La cuenta que elige casilla',
      categoria: 'implementacion',
      queEs:
        'Convierte la clave en un número de casilla. En la tabla de arriba es el resto de una división entre un número primo. En la de abajo, una multiplicación y un desplazamiento.',
      porQue: 'Hay muchas más claves posibles que casillas.',
      sinElla: 'Habría que mirar las claves una por una.',
      capitulo: 'enteros',
    },
    {
      id: 'casillas',
      padre: null,
      nombre: 'Las casillas de la tabla con listas',
      categoria: 'implementacion',
      queEs: 'Un array de direcciones, una por casilla.',
      porQue: 'Se llega a cualquiera con una suma. Las claves no están aquí, solo dónde empieza cada lista.',
      sinElla: 'Quedaría una sola lista con todas las claves.',
      cabida: [{ cuantos: 8, de: 'direcciones de 8 bytes por línea' }],
      termino: 'encadenamiento',
    },
    {
      id: 'casillas/llena',
      padre: 'casillas',
      nombre: 'Una casilla con claves',
      categoria: 'implementacion',
      queEs: 'La dirección del nodo que va justo delante del primero de los suyos.',
      porQue:
        'Todos los nodos de la tabla forman una sola lista, enlazada en un sentido. Para meter o quitar el primero de una casilla hay que cambiar el puntero del que va delante, y así se sabe cuál es.',
      detalle: ['Por eso una búsqueda pasa por un nodo que no es de su casilla.'],
    },
    {
      id: 'casillas/vacia',
      padre: 'casillas',
      nombre: 'Una casilla vacía',
      categoria: 'implementacion',
      queEs: 'Un puntero nulo.',
      porQue: 'Con leerlo ya se sabe que la clave no está. No hay ninguna búsqueda más corta.',
      cifras: [
        {
          nombre: 'con tantas claves como casillas',
          valor: 'el 37 % están vacías',
          categoria: 'observacion',
          matiz: 'lo cuenta `tablas-hash/mitad-vacias`',
        },
      ],
    },
    {
      id: 'nodo',
      padre: null,
      nombre: 'Un nodo',
      categoria: 'implementacion',
      queEs: 'Un trozo de memoria con una clave, su valor y la dirección del nodo siguiente.',
      porQue:
        'Al crecer la tabla los nodos no se mueven, y por eso las referencias a sus elementos siguen valiendo.',
      sinElla: 'Las claves tendrían que estar en el array, y mudarse con él.',
      cifras: [medido('mide', '24 bytes')],
      cita: norma('§23.2.8.1, párr. 9'),
    },
    {
      id: 'nodo/siguiente',
      padre: 'nodo',
      nombre: 'Siguiente',
      categoria: 'implementacion',
      queEs: 'La dirección del nodo que va detrás, que puede ser ya de otra casilla.',
      porQue: 'Sin leerla no se sabe dónde está la próxima clave.',
      ocupa: { regla: 'bytes del nodo', desde: 0, hasta: 7 },
    },
    {
      id: 'nodo/clave',
      padre: 'nodo',
      nombre: 'Clave',
      categoria: 'implementacion',
      queEs: 'La que se compara con la buscada.',
      porQue:
        'Dos claves distintas pueden estar en la misma casilla. Que coincida la casilla no basta, y hay que comparar.',
      sinElla: 'La búsqueda daría por buena cualquier clave que cayera en la misma casilla.',
      detalle: ['También sirve para saber dónde acaba la casilla. Se vuelve a dividir y se mira si da otra.'],
      ocupa: { regla: 'bytes del nodo', desde: 8, hasta: 15 },
    },
    {
      id: 'nodo/valor',
      padre: 'nodo',
      nombre: 'Valor',
      categoria: 'implementacion',
      queEs: 'Lo que se quería recuperar.',
      porQue: 'Va pegado a su clave, y muchas veces llega en la misma línea.',
      ocupa: { regla: 'bytes del nodo', desde: 16, hasta: 23 },
    },
    {
      id: 'abierta',
      padre: null,
      nombre: 'La tabla abierta',
      categoria: 'ilustracion',
      queEs: 'Un solo array con las claves y los valores dentro.',
      porQue: 'No hay ninguna dirección que leer. La siguiente casilla que hay que probar está al lado.',
      sinElla: 'Cada clave necesitaría su nodo.',
      termino: 'direccionamiento-abierto',
      cabida: [{ cuantos: 4, de: 'casillas de 16 bytes por línea' }],
    },
    {
      id: 'abierta/linea',
      padre: 'abierta',
      nombre: 'Una línea de 64 bytes',
      categoria: 'implementacion',
      queEs: 'Cuatro casillas, que llegan juntas de la memoria.',
      porQue: 'Casi siempre bastan para acabar la búsqueda sin pedir otra.',
      termino: 'linea-de-cache',
    },
    {
      id: 'abierta/suya',
      padre: 'abierta',
      nombre: 'La casilla de la clave',
      categoria: 'ilustracion',
      queEs: 'La que da la cuenta. Si está la clave, aquí acaba todo.',
      porQue: 'Toda búsqueda de esta clave empieza por el mismo sitio.',
      detalle: ['La distancia de cada clave se cuenta desde su casilla. Aquí vale 0.'],
    },
    {
      id: 'abierta/ajena',
      padre: 'abierta',
      nombre: 'Una clave de otra casilla',
      categoria: 'ilustracion',
      queEs: 'Llegó antes, o venía desplazada, y ocupa un sitio por el que hay que pasar.',
      porQue: 'La clave buscada puede estar más allá, porque cuando entró se encontró con esta.',
      detalle: [
        'Con la regla de Robin Hood, si está más cerca de su casilla que la buscada, se puede parar.',
      ],
      termino: 'sondeo-lineal',
    },
    {
      id: 'abierta/vacia',
      padre: 'abierta',
      nombre: 'Una casilla vacía',
      categoria: 'ilustracion',
      queEs: 'El final de la búsqueda. Si la clave estuviera, se habría quedado aquí.',
      porQue: 'Es la única prueba de que la clave no está.',
      sinElla: 'Una búsqueda que falla daría la vuelta a la tabla entera.',
      termino: 'lapida',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'clave',
      hacia: 'eleccion',
      explicacion: 'La cuenta usa la clave y el número de casillas, y nada más.',
    },
    {
      tipo: 'traduce',
      desde: 'eleccion',
      hacia: 'casillas/llena',
      explicacion: 'En la tabla con listas da la casilla donde está el puntero.',
    },
    {
      tipo: 'traduce',
      desde: 'eleccion',
      hacia: 'abierta/suya',
      explicacion: 'En la abierta da la casilla donde debería estar la propia clave.',
    },
    {
      tipo: 'apunta',
      desde: 'casillas/llena',
      hacia: 'nodo',
      explicacion:
        'Al nodo de delante del primero de la casilla. Hasta que no llega esta dirección no se puede pedir el nodo.',
    },
    {
      tipo: 'equivale',
      desde: 'casillas/vacia',
      hacia: 'abierta/vacia',
      explicacion: 'Las dos dicen lo mismo, que la clave no está y que no hay que seguir.',
    },
    {
      tipo: 'posee',
      desde: 'casillas',
      hacia: 'nodo',
      explicacion:
        'La tabla libera sus nodos cuando se destruye. Al crecer cambia el array de casillas y conserva los nodos.',
    },
    {
      tipo: 'apunta',
      desde: 'nodo/siguiente',
      hacia: 'nodo',
      explicacion: 'Al que va detrás en la lista, que puede ser de la misma casilla o de otra.',
    },
    {
      tipo: 'equivale',
      desde: 'nodo/clave',
      hacia: 'abierta/ajena',
      explicacion: 'Las dos tablas comparan claves. Aquí hay que leer un nodo para cada una.',
    },
    {
      tipo: 'necesita',
      desde: 'nodo/valor',
      hacia: 'nodo/clave',
      explicacion: 'El valor solo sirve si la clave de al lado es la buscada.',
    },
    {
      tipo: 'alimenta',
      desde: 'abierta/linea',
      hacia: 'abierta/ajena',
      explicacion:
        'La línea de la primera casilla trae también las de al lado, y mirarlas ya no cuesta otro viaje.',
    },
    {
      tipo: 'precede',
      desde: 'abierta/suya',
      hacia: 'abierta/ajena',
      explicacion: 'Se empieza siempre por la propia y se avanza de una en una.',
    },
    {
      tipo: 'precede',
      desde: 'abierta/ajena',
      hacia: 'abierta/vacia',
      explicacion: 'Se pasa por todas las ocupadas hasta dar con la clave o con una vacía.',
    },
  ],
  recorridos: [
    {
      id: 'acierto-con-listas',
      titulo: 'Encontrar una clave en la tabla con listas',
      pasos: [
        { pieza: 'eleccion', texto: 'Se divide la clave entre el número de casillas y se toma el resto.' },
        { pieza: 'casillas/llena', texto: 'Primera lectura, la dirección que hay en esa casilla.' },
        {
          pieza: 'nodo/siguiente',
          texto: 'Segunda lectura. Es el nodo de delante, y de él solo interesa a cuál lleva.',
        },
        {
          pieza: 'nodo/clave',
          texto: 'Tercera lectura, la clave del primer nodo de la casilla. Se compara.',
        },
        { pieza: 'nodo/valor', texto: 'Si es la buscada, su valor está detrás.' },
      ],
    },
    {
      id: 'fallo-en-la-abierta',
      titulo: 'Saber que una clave no está en la tabla abierta',
      pasos: [
        { pieza: 'eleccion', texto: 'Se multiplica la clave y se toman los bits de arriba.' },
        { pieza: 'abierta/suya', texto: 'La casilla está ocupada por otra clave. Hay que seguir.' },
        {
          pieza: 'abierta/ajena',
          texto: 'La de al lado tampoco es. Ha llegado con la misma línea que la primera.',
        },
        { pieza: 'abierta/vacia', texto: 'Una vacía. Si la clave estuviera, estaría aquí o antes.' },
      ],
    },
    {
      id: 'borrar-en-la-abierta',
      titulo: 'Quitar una clave de la tabla abierta',
      pasos: [
        { pieza: 'abierta/suya', texto: 'Se encuentra la clave. Vaciar su casilla sin más sería un error.' },
        {
          pieza: 'abierta/ajena',
          texto:
            'Detrás hay claves que pasaron por aquí al entrar. Si se encuentran un hueco antes de llegar a su sitio, se darán por perdidas.',
        },
        {
          pieza: 'abierta/linea',
          texto: 'O se deja una lápida, o se corren hacia atrás las que lo necesiten, que están al lado.',
        },
        { pieza: 'abierta/vacia', texto: 'El hueco acaba quedando delante de otra casilla vacía.' },
      ],
    },
  ],
};

export default lamina;
