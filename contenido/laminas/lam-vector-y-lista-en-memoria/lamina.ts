import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const norma = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });
const zen4 = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });

/** Lo que imprime `arrays-vectores-y-listas/por-dentro`. */
const medido = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'con `long`, libstdc++ 15 y glibc 2.43',
});

const lamina: Lamina = {
  id: 'lam-vector-y-lista-en-memoria',
  titulo: 'Los mismos números en un vector y en una lista',
  pregunta: '¿Dónde está cada número y qué hay que leer para llegar al siguiente?',
  omite: [
    'Las direcciones no son las de una ejecución concreta. Lo que está a escala son los tamaños y las distancias.',
    'Los nodos se dibujan seguidos, como quedan al crear la lista de un tirón. En un programa que lleva tiempo funcionando estarían repartidos, y las flechas darían saltos de un lado a otro.',
    'De los nueve nodos se dibujan cuatro, que ocupan ya lo mismo que todo el trozo del vector. Los demás son iguales.',
    'Otra biblioteca puede ordenar los campos de otra manera. Estos son los de libstdc++ 15 en x86-64.',
  ],
  fuentes: [
    norma('§16.3.2.4, §23.2.2.2, §23.2.4, §23.3.7, §23.3.11 y §23.3.13'),
    zen4('§2.2, figura 2, p. 13, y §2.12.1, p. 41'),
    { recurso: 'mit-6006-2020-lec02', lugar: 'p. 3' },
  ],
  piezas: [
    {
      id: 'vector',
      padre: null,
      nombre: 'El objeto `std::vector`',
      categoria: 'implementacion',
      queEs: 'Tres direcciones que apuntan a un trozo de memoria, y es en ese trozo donde están los números.',
      porQue:
        'El objeto tiene que medir siempre lo mismo, tenga tres números o tres millones, para poder ser una variable o un campo de otra estructura.',
      sinElla: 'El programa no sabría dónde está el trozo ni cuántos números hay en él.',
      cifras: [medido('mide', '24 bytes')],
      termino: 'vector-dinamico',
      cabida: [{ cuantos: 3, de: 'direcciones de 8 bytes' }],
    },
    {
      id: 'vector/inicio',
      padre: 'vector',
      nombre: 'Principio',
      categoria: 'implementacion',
      queEs: 'La dirección del primer número.',
      porQue: 'Para llegar a la posición `i` se le suman `8 · i` bytes, sin leer nada más.',
      sinElla: 'No habría manera de calcular ninguna dirección.',
      ocupa: { regla: 'bytes del objeto', desde: 0, hasta: 7 },
    },
    {
      id: 'vector/fin',
      padre: 'vector',
      nombre: 'Fin de lo usado',
      categoria: 'implementacion',
      queEs: 'La dirección que va justo detrás del último número. Es lo que devuelve `end()`.',
      porQue: 'Aquí escribe `push_back`. Restándole el principio y dividiendo entre 8 sale `size()`.',
      sinElla: 'Habría que guardar la cuenta de elementos en su lugar, que da lo mismo.',
      ocupa: { regla: 'bytes del objeto', desde: 8, hasta: 15 },
    },
    {
      id: 'vector/tope',
      padre: 'vector',
      nombre: 'Fin de lo reservado',
      categoria: 'implementacion',
      queEs: 'La dirección en la que acaba el trozo pedido.',
      porQue: 'Cuando el fin de lo usado llega hasta aquí, no cabe ni uno más y toca mudarse.',
      sinElla: '`push_back` no sabría si queda sitio y escribiría fuera del trozo.',
      ocupa: { regla: 'bytes del objeto', desde: 16, hasta: 23 },
    },
    {
      id: 'trozo',
      padre: null,
      nombre: 'El trozo del vector',
      categoria: 'norma',
      queEs: 'Un array corriente, con los números pegados unos a otros.',
      porQue: 'La norma exige que los elementos de un vector estén seguidos en la memoria.',
      sinElla: 'La dirección de un elemento dejaría de ser una multiplicación y una suma.',
      detalle: ['Al llenarse se pide otro mayor, se copia todo y este se libera.'],
      cita: norma('§23.3.13.1, párr. 2'),
      termino: 'array',
    },
    {
      id: 'trozo/linea',
      padre: 'trozo',
      nombre: 'Una línea de 64 bytes',
      categoria: 'implementacion',
      queEs: 'Lo que la caché trae de una vez cuando se pide cualquiera de sus bytes.',
      porQue: 'Con números seguidos, los ocho que vienen juntos se van a usar.',
      cabida: [{ cuantos: 8, de: 'números de 8 bytes' }],
      cita: zen4('§2.2, figura 2, p. 13'),
      termino: 'linea-de-cache',
    },
    {
      id: 'trozo/numero',
      padre: 'trozo',
      nombre: 'Un número',
      categoria: 'abi',
      queEs: 'Un `long` de 8 bytes, sin nada alrededor.',
      porQue: 'De lo que ocupa el trozo, todo lo usado son datos.',
      cifras: [medido('de uno al siguiente', '8 bytes')],
    },
    {
      id: 'trozo/libres',
      padre: 'trozo',
      nombre: 'Casillas libres',
      categoria: 'implementacion',
      queEs: 'Sitio pedido y sin usar, entre `size()` y `capacity()`.',
      porQue: 'Gracias a ellas, casi todos los `push_back` son una sola escritura.',
      sinElla: 'Habría que mudarse con cada elemento nuevo, y meter `n` costaría Θ(n²).',
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'El objeto `std::list`',
      categoria: 'implementacion',
      queEs: 'Un nodo sin número que hace de centinela, y una cuenta.',
      porQue: 'Va delante del primero y detrás del último, y así ningún nodo es un caso aparte.',
      sinElla: 'Meter y quitar tendrían que preguntar cada vez si están en un extremo.',
      cifras: [medido('mide', '24 bytes')],
      termino: 'lista-enlazada',
    },
    {
      id: 'lista/primero',
      padre: 'lista',
      nombre: 'Primer nodo',
      categoria: 'implementacion',
      queEs: 'La dirección del nodo con el que empieza la lista.',
      porQue: 'Por aquí se entra. A los demás solo se llega pasando por los anteriores.',
      ocupa: { regla: 'bytes del objeto', desde: 0, hasta: 7 },
    },
    {
      id: 'lista/ultimo',
      padre: 'lista',
      nombre: 'Último nodo',
      categoria: 'implementacion',
      queEs: 'La dirección del nodo con el que acaba.',
      porQue: 'Permite meter y sacar por el final sin recorrer la lista.',
      ocupa: { regla: 'bytes del objeto', desde: 8, hasta: 15 },
    },
    {
      id: 'lista/cuantos',
      padre: 'lista',
      nombre: 'Cuántos hay',
      categoria: 'implementacion',
      queEs: 'El número de nodos, que se corrige cada vez que entra o sale uno.',
      porQue: 'La norma pide que `size()` cueste un tiempo constante, y contar los nodos no lo es.',
      ocupa: { regla: 'bytes del objeto', desde: 16, hasta: 23 },
    },
    {
      id: 'nodo',
      padre: null,
      nombre: 'Un nodo',
      categoria: 'implementacion',
      queEs: 'Un trozo de memoria para un solo número, con las direcciones de sus dos vecinos.',
      porQue: 'Al no tener que ir seguidos, se puede meter o quitar uno sin mover a los demás.',
      sinElla: 'No habría dónde guardar el número ni forma de seguir hasta el próximo.',
      cifras: [medido('mide', '24 bytes'), medido('de un nodo al siguiente', '32 bytes')],
    },
    {
      id: 'nodo/siguiente',
      padre: 'nodo',
      nombre: 'Siguiente',
      categoria: 'implementacion',
      queEs: 'La dirección del nodo que va detrás.',
      porQue: 'Es lo que hay que leer para saber dónde está el próximo número.',
      sinElla: 'La lista se acabaría en este nodo.',
      ocupa: { regla: 'bytes del nodo', desde: 0, hasta: 7 },
      termino: 'persecucion-de-punteros',
    },
    {
      id: 'nodo/anterior',
      padre: 'nodo',
      nombre: 'Anterior',
      categoria: 'implementacion',
      queEs: 'La dirección del nodo que va delante.',
      porQue: 'Para quitar un nodo hay que avisar al de delante, y con esto se sabe cuál es.',
      sinElla:
        'Quedaría una lista simple. Quitar un nodo obligaría a buscar desde el principio al que va delante.',
      ocupa: { regla: 'bytes del nodo', desde: 8, hasta: 15 },
    },
    {
      id: 'nodo/numero',
      padre: 'nodo',
      nombre: 'El número',
      categoria: 'abi',
      queEs: 'Los 8 bytes que el programa quería guardar.',
      porQue: 'De los 32 que gasta cada nodo son la cuarta parte.',
      ocupa: { regla: 'bytes del nodo', desde: 16, hasta: 23 },
    },
    {
      id: 'cabecera',
      padre: null,
      nombre: 'La cabecera de `malloc`',
      categoria: 'implementacion',
      queEs: 'Ocho bytes delante de cada trozo en los que glibc apunta cuánto mide.',
      porQue: '`free` recibe solo una dirección y necesita saber cuántos bytes libera.',
      sinElla: 'El asignador tendría que guardar los tamaños en otro sitio y buscarlos en cada `free`.',
      detalle: ['El trozo del vector lleva una para todos sus números. La lista lleva una por nodo.'],
      capitulo: 'asignador-por-dentro',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'vector/tope',
      hacia: 'trozo/libres',
      explicacion:
        'Al byte que va detrás de la última casilla libre. Cuando coincide con el fin de lo usado, no queda ninguna.',
    },
    {
      tipo: 'alimenta',
      desde: 'trozo/linea',
      hacia: 'trozo/numero',
      explicacion:
        'Cada línea que llega trae ocho números. Uno se había pedido y los otros siete vienen de regalo.',
    },
    {
      tipo: 'apunta',
      desde: 'lista/ultimo',
      hacia: 'nodo',
      explicacion: 'Al nodo del último número, para llegar a él sin pasar por los demás.',
    },
    {
      tipo: 'describe',
      desde: 'lista/cuantos',
      hacia: 'nodo',
      explicacion:
        'Dice cuántos nodos hay. Si no se corrigiera con cada uno que entra o sale, habría que contarlos.',
    },
    {
      tipo: 'apunta',
      desde: 'nodo/anterior',
      hacia: 'nodo',
      explicacion: 'Al nodo que va delante. Al quitar uno, es a ese al que hay que cambiarle el siguiente.',
    },
    {
      tipo: 'equivale',
      desde: 'nodo/numero',
      hacia: 'trozo/numero',
      explicacion:
        'Los dos guardan los mismos 8 bytes. En el vector ocupan 8 y en la lista, con los punteros y la cabecera, 32.',
    },
    {
      tipo: 'apunta',
      desde: 'vector/inicio',
      hacia: 'trozo',
      explicacion: 'Al primer byte del trozo, que es también el primero del número de la posición 0.',
    },
    {
      tipo: 'apunta',
      desde: 'vector/fin',
      hacia: 'trozo/libres',
      explicacion: 'A la primera casilla libre, donde irá el próximo `push_back`.',
    },
    {
      tipo: 'posee',
      desde: 'vector',
      hacia: 'trozo',
      explicacion: 'Cuando el vector se destruye, libera el trozo. Y cuando se muda, también.',
    },
    {
      tipo: 'apunta',
      desde: 'lista/primero',
      hacia: 'nodo',
      explicacion: 'Al nodo del primer número.',
    },
    {
      tipo: 'apunta',
      desde: 'nodo/siguiente',
      hacia: 'nodo',
      explicacion:
        'Al nodo que va detrás, esté donde esté. Hasta que no llega este puntero no se puede pedir el siguiente.',
    },
    {
      tipo: 'describe',
      desde: 'cabecera',
      hacia: 'nodo',
      explicacion: 'Dice cuánto mide el trozo que tiene detrás. En la lista hay una por cada número.',
    },
    {
      tipo: 'describe',
      desde: 'cabecera',
      hacia: 'trozo',
      explicacion: 'La misma cabecera, una sola para todos los números del vector.',
    },
  ],
  recorridos: [
    {
      id: 'recorrer-el-vector',
      titulo: 'Sumar los números del vector',
      pasos: [
        {
          pieza: 'vector/inicio',
          texto: 'Se lee la dirección del 3. Las de los demás salen sumando 8 cada vez, sin leer nada más.',
        },
        {
          pieza: 'trozo/linea',
          texto: 'Se pide el 3 y llega su línea entera, con los ocho primeros números.',
        },
        {
          pieza: 'trozo/numero',
          texto: 'Los otros siete ya están en la caché. Con un viaje a la memoria van sumados 392.',
        },
        {
          pieza: 'vector/fin',
          texto:
            'En la otra línea solo hace falta el 32. Al sumar 8 una vez más sale esta dirección, y ahí se acaba. Total, 424.',
        },
      ],
    },
    {
      id: 'recorrer-la-lista',
      titulo: 'Sumar los de la lista',
      pasos: [
        { pieza: 'lista/primero', texto: 'Se lee la dirección del primer nodo.' },
        { pieza: 'nodo/numero', texto: 'Se pide, y con su línea llega el 3.' },
        {
          pieza: 'nodo/siguiente',
          texto: 'En el mismo nodo está la dirección del próximo. Hasta ahora no se podía saber.',
        },
        { pieza: 'nodo/numero', texto: 'El segundo venía en la misma línea. Van 17.' },
        {
          pieza: 'nodo/siguiente',
          texto: 'El tercero no. Se pide ahora, cuando ya se sabe dónde está, y se espera.',
        },
        {
          pieza: 'nodo',
          texto:
            'La segunda línea trae el 15 y el 92, y van 124. Faltan cinco nodos, que son tres líneas más.',
        },
      ],
    },
    {
      id: 'el-cuarto-en-cada-una',
      titulo: 'Leer el cuarto número en cada una',
      pasos: [
        {
          pieza: 'vector/inicio',
          texto: 'En el vector se le suman 3 · 8 = 24 bytes a la dirección del primero.',
        },
        { pieza: 'trozo/numero', texto: 'Y ahí está el 92. Una cuenta y una lectura.' },
        {
          pieza: 'lista/primero',
          texto:
            'En la lista solo se sabe dónde está el primero, así que se empieza por la posición 0 y se cuenta.',
        },
        {
          pieza: 'nodo/siguiente',
          texto: 'La dirección del 14 está escrita en el nodo del 3. Con ella se llega a la posición 1.',
        },
        {
          pieza: 'nodo/siguiente',
          texto:
            'La del 15 está en el del 14. Hasta que no se ha leído ese nodo no se puede ir a buscar el siguiente.',
        },
        {
          pieza: 'nodo/siguiente',
          texto:
            'Y con otro salto, el mismo 92. Han sido tres. Para llegar al de la posición mil harían falta mil.',
        },
      ],
    },
    {
      id: 'leer-una-casilla-libre',
      titulo: 'Leer una casilla libre',
      pasos: [
        {
          pieza: 'vector/inicio',
          texto: '`v[12]` le suma 12 · 8 = 96 bytes al principio y no mira cuántos números hay.',
        },
        {
          pieza: 'trozo/libres',
          texto:
            'Esa dirección es del trozo, así que se lee lo que haya. Compilado con `-O2`, no salta ningún error.',
        },
        {
          pieza: 'vector/fin',
          texto:
            '`v.at(12)` sí mira hasta dónde se ha usado. Ve que hay nueve números y lanza `std::out_of_range`.',
        },
      ],
    },
    {
      id: 'meter-uno-al-final',
      titulo: 'Un `push_back` con sitio',
      pasos: [
        {
          pieza: 'vector/tope',
          texto: 'Se comparan el fin de lo usado y el de lo reservado. Son distintos, así que hay sitio.',
        },
        { pieza: 'trozo/numero', texto: 'El 38 se escribe en la primera casilla libre, la 9.' },
        { pieza: 'vector/fin', texto: 'El fin de lo usado avanza 8 bytes, y ya está. Nadie se ha movido.' },
      ],
    },
    {
      id: 'el-noveno-no-cabe',
      titulo: 'El noveno no cabe y hay que mudarse',
      pasos: [
        {
          pieza: 'vector/tope',
          texto:
            'Hay ocho números en ocho casillas. Las dos últimas direcciones del objeto son la misma, y el 32 no cabe. Alguien ha guardado en `p` dónde está el 3.',
        },
        { pieza: 'trozo/libres', texto: 'Se pide otro trozo, del doble, donde haya sitio.' },
        { pieza: 'trozo/numero', texto: 'El 32 es el primero que se escribe en él, en la casilla 8.' },
        { pieza: 'trozo/numero', texto: 'Después se copian los ocho de antes, uno por uno.' },
        {
          pieza: 'vector/inicio',
          texto:
            'El trozo viejo se libera y las tres direcciones pasan al nuevo. La de `p` se queda como estaba, y ahí ya no hay nada suyo.',
        },
      ],
    },
    {
      id: 'desde-cero',
      titulo: 'De cero a nueve números, mudanza a mudanza',
      pasos: [
        { pieza: 'vector', texto: 'Recién creado, el vector no tiene trozo. Sus tres direcciones valen 0.' },
        { pieza: 'trozo', texto: 'Para el 3 se pide un trozo de una casilla.' },
        { pieza: 'trozo', texto: 'El 14 no cabe. Se piden dos casillas y se copia un número.' },
        { pieza: 'trozo', texto: 'El 15 tampoco. Cuatro casillas y dos copias.' },
        { pieza: 'trozo', texto: 'Con el 65, ocho casillas y cuatro copias.' },
        {
          pieza: 'trozo/numero',
          texto:
            'Con el 32, dieciséis casillas y ocho copias. Para meter nueve números se han copiado 1 + 2 + 4 + 8 = 15.',
        },
      ],
    },
    {
      id: 'meter-en-medio-del-vector',
      titulo: 'Meter un 7 detrás del 14, en el vector',
      pasos: [
        {
          pieza: 'trozo/numero',
          texto: 'El último, el 32, pasa a la casilla libre, y el fin de lo usado avanza.',
        },
        {
          pieza: 'trozo/numero',
          texto:
            'Los otros seis que van detrás del 14 se corren también, empezando por el final para no pisarse.',
        },
        {
          pieza: 'trozo/numero',
          texto: 'El 7 entra en el hueco. Se han movido siete números para meter uno.',
        },
      ],
    },
    {
      id: 'meter-en-medio-de-la-lista',
      titulo: 'Meter un 7 detrás del 14, en la lista',
      pasos: [
        {
          pieza: 'nodo',
          texto:
            'Se pide un nodo, donde haya sitio, y se escribe en él el 7 con las direcciones de sus dos vecinos. Todavía no se llega a él desde ninguno.',
        },
        { pieza: 'nodo/anterior', texto: 'El 15 cambia su anterior, que ahora es el 7.' },
        {
          pieza: 'nodo/siguiente',
          texto:
            'El 14 cambia su siguiente, y el 7 ya está en la lista. Cuatro direcciones escritas y ningún número movido.',
        },
      ],
    },
    {
      id: 'quitar-el-14',
      titulo: 'Quitar el 14 de la lista',
      pasos: [
        { pieza: 'nodo', texto: 'El nodo del 14 sabe quiénes son sus vecinos: el 3 y el 15.' },
        { pieza: 'nodo/siguiente', texto: 'El 3 pasa a apuntar al 15.' },
        {
          pieza: 'nodo/anterior',
          texto: 'Y el 15, al 3. Siguiendo direcciones ya no se llega al 14 por ningún lado.',
        },
        {
          pieza: 'lista/cuantos',
          texto: 'Su memoria se libera y la cuenta baja a 8. Dos direcciones escritas y nadie se ha movido.',
        },
      ],
    },
    {
      id: 'lista-vacia',
      titulo: 'Una lista vacía, y los dos primeros que entran',
      pasos: [
        {
          pieza: 'lista',
          texto:
            'Sin ningún nodo, las dos direcciones del objeto son la suya: el centinela va delante y detrás de sí mismo.',
        },
        {
          pieza: 'nodo',
          texto:
            'Entra el 3. Sus dos vecinos son el centinela, y para el objeto es a la vez el primero y el último.',
        },
        {
          pieza: 'nodo',
          texto:
            'Entra el 14 detrás de él. Se escriben cuatro direcciones, igual que con el 3, y ninguna de las dos veces se ha preguntado si la lista estaba vacía.',
        },
      ],
    },
  ],
};

export default lamina;
