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
      id: 'cabeza',
      padre: null,
      nombre: 'La cabeza de la lista',
      categoria: 'implementacion',
      queEs: 'La dirección del primer nodo de todos. Va aparte del array, en el propio objeto de la tabla.',
      porQue:
        'Todos los nodos forman una sola lista, y de algún sitio hay que partir para recorrerla. Hace además de nodo de delante para la casilla que va la primera.',
      sinElla: 'El primer nodo no tendría a nadie delante, y meterlo o quitarlo sería un caso aparte.',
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
      nombre: 'Una clave desplazada',
      categoria: 'ilustracion',
      queEs: 'La que encontró ocupada su casilla y se quedó en la primera libre que venía detrás.',
      porQue: 'En cada casilla solo cabe una clave, y a dos distintas les puede tocar la misma.',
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
      tipo: 'apunta',
      desde: 'casillas/llena',
      hacia: 'cabeza',
      explicacion:
        'La casilla de la primera clave de la lista lleva aquí, porque no hay ningún nodo delante del suyo.',
    },
    {
      tipo: 'apunta',
      desde: 'cabeza',
      hacia: 'nodo',
      explicacion: 'Al primero de la lista. Por aquí se empieza a recorrer la tabla entera.',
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
      titulo: 'Buscar la 17 con listas',
      pasos: [
        {
          pieza: 'eleccion',
          texto:
            'Se divide la 17 entre las cinco casillas y se toma el resto, 2. Lo que está en blanco no se ha leído todavía.',
        },
        { pieza: 'casillas/llena', texto: 'Primera lectura, la casilla 2. Trae la dirección de un nodo.' },
        {
          pieza: 'nodo/siguiente',
          texto:
            'Segunda lectura, ese nodo. Es el de delante, el de la 24, y de él solo interesa a cuál lleva.',
        },
        {
          pieza: 'nodo/clave',
          texto:
            'Tercera lectura, el primer nodo de la casilla. Se compara su clave, y es la 17. El valor ha venido con ella, el 52.',
        },
      ],
    },
    {
      id: 'casilla-vacia-con-listas',
      titulo: 'Caer en una casilla vacía',
      pasos: [
        { pieza: 'eleccion', texto: 'Se busca la 13. Entre cinco deja 3 de resto.' },
        {
          pieza: 'casillas/vacia',
          texto: 'Se lee la casilla 3 y no hay ninguna dirección. La 13 no está, y ha bastado una lectura.',
        },
      ],
    },
    {
      id: 'fallo-con-listas',
      titulo: 'Buscar una clave que no está',
      pasos: [
        { pieza: 'eleccion', texto: 'A la 34 le toca la casilla 4.' },
        {
          pieza: 'casillas/llena',
          texto: 'La dirección que hay en ella lleva al nodo de la 30, que va justo delante de los suyos.',
        },
        {
          pieza: 'nodo/siguiente',
          texto: 'La 30 no se compara, porque es de otra casilla. De su nodo solo se lee a cuál lleva.',
        },
        { pieza: 'nodo/clave', texto: 'La 29 es de la casilla 4, y no es la que se busca.' },
        { pieza: 'nodo/clave', texto: 'Detrás va la 24, de la misma casilla. Tampoco es.' },
        {
          pieza: 'nodo/clave',
          texto:
            'La siguiente es la 17, que deja 2 de resto. Las de la casilla 4 se han acabado, así que la 34 no está. Han sido cinco lecturas.',
        },
      ],
    },
    {
      id: 'cambiar-un-valor',
      titulo: 'Cambiar un valor',
      pasos: [
        { pieza: 'nodo/valor', texto: 'Se ha buscado la 17, y ahí está su valor, el 52.' },
        {
          pieza: 'nodo/valor',
          texto: 'Se escribe el 60 encima. Ni la clave ni ninguna dirección han cambiado.',
        },
      ],
    },
    {
      id: 'meter-con-listas',
      titulo: 'Meter una clave más',
      pasos: [
        {
          pieza: 'casillas/llena',
          texto:
            'A la 44 le toca la casilla 4. Se ha buscado en ella, y no estaba. La casilla lleva al nodo de la 30, que va delante de los suyos.',
        },
        {
          pieza: 'nodo/siguiente',
          texto:
            'Se pide un nodo para la 44. Como siguiente se le pone el que tenía la 30, que es el de la 29.',
        },
        {
          pieza: 'nodo/siguiente',
          texto:
            'Y el de la 30 pasa a llevar al nuevo. Se han escrito dos direcciones, y la casilla sigue como estaba.',
        },
      ],
    },
    {
      id: 'estrenar-una-casilla',
      titulo: 'Estrenar una casilla',
      pasos: [
        {
          pieza: 'casillas/vacia',
          texto:
            'A la 13 le toca la casilla 3, que está vacía. No hay ningún nodo suyo junto al que ponerse.',
        },
        {
          pieza: 'nodo',
          texto:
            'Se pide un nodo, con un cero de valor. Va a ser el primero de toda la lista, así que se le pone como siguiente el de la 30.',
        },
        {
          pieza: 'casillas/llena',
          texto:
            'Quedan tres direcciones por escribir. La cabeza lleva ahora a la 13 y la casilla 3, a la cabeza. Y la 0, que llevaba a la cabeza, pasa a llevar al nodo de la 13, el que tiene delante la 30.',
        },
      ],
    },
    {
      id: 'quitar-con-listas',
      titulo: 'Quitar una clave de la lista',
      pasos: [
        {
          pieza: 'nodo/clave',
          texto:
            'La 30 es de la casilla 0, y está sola en ella. La que viene detrás, la 29, ya es de la casilla 4.',
        },
        {
          pieza: 'casillas/llena',
          texto:
            'La casilla 0 se vacía. Y la 4, que llevaba al nodo de la 30, pasa a llevar a la cabeza, que es lo que habrá delante de los suyos.',
        },
        {
          pieza: 'cabeza',
          texto:
            'La cabeza se cambia para que lleve a la 29. Al nodo de la 30 ya no llega ninguna dirección, y se libera.',
        },
      ],
    },
    {
      id: 'crecer-con-listas',
      titulo: 'Crecer sin mover los nodos',
      pasos: [
        { pieza: 'casillas', texto: 'Cinco casillas para cuatro claves. Se le piden once.' },
        { pieza: 'casillas', texto: 'Se reserva otro array, con las once vacías.' },
        {
          pieza: 'eleccion',
          texto:
            'Hay que volver a dividir todas las claves, ahora entre once. La 17, que estaba en la casilla 2, va a la 6.',
        },
        {
          pieza: 'nodo',
          texto:
            'Se escriben las direcciones en el array nuevo, y el de antes se libera. Los cuatro nodos siguen donde estaban, pero cada uno lleva ahora a otro, y la lista va al revés.',
        },
      ],
    },
    {
      id: 'acierto-en-la-abierta',
      titulo: 'Buscar la 24 en la abierta',
      pasos: [
        {
          pieza: 'eleccion',
          texto: 'A la 24 le toca la casilla 1, igual que a la 17. En blanco, lo que no se ha leído.',
        },
        {
          pieza: 'abierta/suya',
          texto:
            'Se pide la casilla 1 y llega su línea entera, con las cuatro primeras. En la 1 está la 17, que no es.',
        },
        {
          pieza: 'abierta/ajena',
          texto:
            'Se pasa a la de al lado, que ya había llegado. Ahí está la 24, con su valor. La otra línea se ha quedado sin pedir.',
        },
      ],
    },
    {
      id: 'fallo-en-la-abierta',
      titulo: 'Parar en una vacía',
      pasos: [
        {
          pieza: 'eleccion',
          texto: 'Se busca la 10. Se multiplica y se toman los tres bits de arriba. Le toca la casilla 1.',
        },
        { pieza: 'abierta/suya', texto: 'Llega la primera línea. La casilla 1 la tiene ocupada la 17.' },
        { pieza: 'abierta/ajena', texto: 'La 24, en la 2, tampoco es.' },
        {
          pieza: 'abierta/vacia',
          texto: 'La 3 está vacía. Si la 10 estuviera, estaría aquí o antes. Ha bastado una línea.',
        },
      ],
    },
    {
      id: 'juntar-dos-tramos',
      titulo: 'Juntar dos tramos',
      pasos: [
        {
          pieza: 'abierta/vacia',
          texto: 'La 10 quiere la casilla 1. Están ocupadas la 1 y la 2, y le queda la 3.',
        },
        {
          pieza: 'abierta/ajena',
          texto:
            'Entra en ella. La 3 separaba dos tramos ocupados, y ahora forman uno solo, de la casilla 1 a la 4.',
        },
        {
          pieza: 'abierta/vacia',
          texto:
            'La 35 también quiere la 1. Para saber que no está hay que mirar cinco casillas, y las dos últimas son de otra línea. Sin la 10 habrían bastado tres.',
        },
      ],
    },
    {
      id: 'llenar-la-abierta',
      titulo: 'Llenar la abierta',
      pasos: [
        {
          pieza: 'abierta/suya',
          texto:
            'Han entrado también la 10, la 35 y la 11, y solo queda libre la casilla 0. Llega la 18. Le toca la 7, que es la última, y ya la tiene la 11.',
        },
        {
          pieza: 'abierta/ajena',
          texto: 'Detrás de la última va la primera. La 18 se queda en la 0, y ya no hay ninguna vacía.',
        },
        {
          pieza: 'abierta/suya',
          texto:
            'Se busca la 42, que no está. Se miran las ocho casillas, se vuelve a la 1, y no ha aparecido nada que diga que hay que parar.',
        },
      ],
    },
    {
      id: 'vaciar-sin-mas',
      titulo: 'Vaciar una casilla y perder otra clave',
      pasos: [
        {
          pieza: 'abierta/suya',
          texto: 'La 17 está en su casilla. Para quitarla se vacía, y no se toca nada más.',
        },
        {
          pieza: 'abierta/vacia',
          texto:
            'Alguien busca la 24. Le toca la casilla 1, que está vacía, y la búsqueda acaba ahí. La 24 está en la de al lado, y ya no la encuentra nadie.',
        },
        {
          pieza: 'abierta/suya',
          texto:
            'Como parece que no está, se vuelve a meter, y entra en la 1. Ahora hay dos veces la 24, y cada una tiene un valor distinto.',
        },
      ],
    },
    {
      id: 'dejar-una-lapida',
      titulo: 'Dejar una lápida',
      pasos: [
        {
          pieza: 'abierta/suya',
          texto: 'Al sacar la 17 se deja una marca en su casilla, que dice que ahí hubo algo.',
        },
        {
          pieza: 'abierta/ajena',
          texto:
            'Quien busca la 24 pasa por encima de la marca, como si la casilla estuviera ocupada, y la encuentra.',
        },
        {
          pieza: 'abierta/vacia',
          texto:
            'Llega la 10, que también quiere la 1. Antes de meterla se busca, y hay que seguir hasta una vacía para saber que no está.',
        },
        { pieza: 'abierta/suya', texto: 'La 10 se queda con el sitio de la marca.' },
      ],
    },
    {
      id: 'borrar-en-la-abierta',
      titulo: 'Cerrar el hueco',
      pasos: [
        { pieza: 'abierta/suya', texto: 'Se quiere quitar la 17, que está en su casilla.' },
        {
          pieza: 'abierta/ajena',
          texto:
            'Al sacarla queda un hueco, y se mira la de detrás. La 24 pasó por esa casilla al entrar, así que puede volver a ella.',
        },
        {
          pieza: 'abierta/linea',
          texto:
            'Se corre a la casilla 1. El hueco queda en la 2, y detrás ya hay una vacía. No hay que mover nada más.',
        },
        {
          pieza: 'abierta/suya',
          texto: 'La tabla está como si la 17 no hubiera entrado nunca, y la 24 se encuentra a la primera.',
        },
      ],
    },
  ],
};

export default lamina;
