import type { Lamina } from '#dominio/anatomia/lamina.ts';

const articulo = (lugar: string) => ({
  recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions',
  lugar,
});
const historia = (lugar: string) => ({ recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar });
const fortran = (lugar: string) => ({ recurso: '05-1957-backus-fortran-automatic-coding-system', lugar });

const lamina: Lamina = {
  id: 'lam-celda-cons-en-la-ibm-704',
  titulo: 'Dos direcciones en una palabra',
  pregunta: '¿Cómo cabe una lista en una memoria que solo sabe guardar palabras de 36 bits?',
  omite: [
    'Las direcciones son inventadas. Se escriben en octal, con una cifra por cada tres bits, y así quince bits son cinco cifras.',
    'La ficha de cada átomo es también una lista, con su nombre y otras cosas que se sepan de él. Aquí es una placa con la letra.',
    'La memoria del dibujo tiene ocho celdas. La lista libre del primer LISP empezaba con unas 15 000.',
    'McCarthy dibuja la dirección a la izquierda y el decremento a la derecha, para que la lista se lea en su orden. En la palabra están al revés, y así están aquí.',
  ],
  fuentes: [articulo('§3 y §4, pp. 8 a 11 y 22 a 28'), historia('pp. 4 a 10'), fortran('pp. 192 a 194')],
  piezas: [
    {
      id: 'palabra',
      padre: null,
      nombre: 'Una palabra de la 704',
      categoria: 'implementacion',
      queEs: 'Lo que hay en una dirección de la memoria. Son 36 bits, y se leen y se escriben de una vez.',
      porQue:
        'En ella caben dos direcciones de 15 bits, así que con una sola palabra se puede decir dónde están dos cosas.',
      sinElla: 'Una pareja ocuparía dos palabras, y en la misma memoria cabrían la mitad de parejas.',
      cabida: [{ cuantos: 36, de: 'bits' }],
      cita: historia('p. 4'),
    },
    {
      id: 'direccion',
      padre: 'palabra',
      nombre: 'La dirección',
      ingles: 'address',
      categoria: 'implementacion',
      queEs: 'Los quince bits de la derecha, con la dirección del primer elemento. Es lo que da `car`.',
      porQue: 'Es el campo en el que cualquier instrucción de la 704 llevaba su dirección.',
      sinElla: 'La lista tendría celdas y no tendría elementos.',
      ocupa: { regla: 'bits de la palabra', desde: 21, hasta: 35 },
      cita: historia('p. 4'),
    },
    {
      id: 'decremento',
      padre: 'palabra',
      nombre: 'El decremento',
      ingles: 'decrement',
      categoria: 'implementacion',
      queEs: 'Quince bits con la dirección de lo que sigue. Es lo que da `cdr`.',
      porQue:
        'La 704 tenía instrucciones que llevaban este trozo de una palabra a un registro índice y al revés, así que leerlo era barato.',
      sinElla: 'No habría dónde guardar el resto de la lista.',
      ocupa: { regla: 'bits de la palabra', desde: 3, hasta: 17 },
      cita: historia('p. 4'),
    },
    {
      id: 'celda-a',
      padre: null,
      nombre: 'La celda de A',
      categoria: 'ilustracion',
      queEs: 'La primera de `(A B C)`. Su dirección es la de la lista entera.',
      porQue: 'Una lista no tiene otra cabecera. Quien sepa dónde está esta celda tiene la lista.',
      sinElla: 'A las otras dos se podría llegar todavía, pero serían la lista `(B C)`.',
      cita: articulo('§4.a, p. 24'),
    },
    {
      id: 'celda-b',
      padre: null,
      nombre: 'La celda de B',
      categoria: 'ilustracion',
      queEs: 'La segunda de `(A B C)`, y también la segunda de `(D B C)`.',
      porQue:
        'A esta celda apuntan dos. Nada en ella lo dice, y por eso ninguna de las dos listas puede borrarla por su cuenta.',
      cita: articulo('§4.a, pp. 24 y 25'),
    },
    {
      id: 'celda-c',
      padre: null,
      nombre: 'La celda de C',
      categoria: 'ilustracion',
      queEs: 'La última. En el decremento lleva `NIL`.',
      porQue: 'Algo tiene que decir que no hay más. En el primer LISP, `NIL` era la dirección 0.',
      cita: articulo('§4.a, p. 24'),
    },
    {
      id: 'atomos',
      padre: null,
      nombre: 'Los átomos',
      ingles: 'atomic symbols',
      categoria: 'ilustracion',
      queEs: 'Una ficha por cada nombre distinto. Todas las `A` del programa son la misma dirección.',
      porQue: 'Para saber si dos átomos son iguales basta con comparar dos direcciones.',
      cita: articulo('§4.a y §4.b, pp. 23 y 25'),
    },
    {
      id: 'celda-d',
      padre: null,
      nombre: 'Una celda más',
      categoria: 'ilustracion',
      queEs: 'La primera de `(D B C)`. Es la única que ha hecho falta para tener esa lista.',
      porQue: '`cons` escribe dos direcciones y no copia nada de lo que haya en ellas.',
      cita: articulo('§4.a, p. 25'),
    },
    {
      id: 'free',
      padre: null,
      nombre: 'FREE',
      categoria: 'implementacion',
      queEs: 'La dirección de la primera celda que no usa nadie.',
      porQue: '`cons` necesita una celda y no tiene que buscarla. Coge esta y apunta la siguiente.',
      sinElla: 'Habría que recorrer la memoria en cada `cons`.',
      cita: articulo('§4.c, p. 26'),
    },
    {
      id: 'registros-base',
      padre: null,
      nombre: 'Los registros base',
      ingles: 'base registers',
      categoria: 'implementacion',
      queEs: 'Unos cuantos sitios fijos con las direcciones de las listas que el programa tiene en la mano.',
      porQue:
        'A todo lo que el programa pueda usar se llega desde aquí, siguiendo `car` y `cdr`. Lo demás no lo puede encontrar nadie.',
      sinElla: 'No habría por dónde empezar a marcar, y se recuperaría también lo que se está usando.',
      cita: articulo('§4.c, p. 26'),
    },
    {
      id: 'prefijo',
      padre: 'palabra',
      nombre: 'El prefijo',
      ingles: 'prefix',
      categoria: 'implementacion',
      queEs: 'Los tres primeros bits. El primero de todos es el signo.',
      porQue:
        'LISP no lo usa para la lista. El signo queda libre, y sirve para poner una marca cuando hay que recuperar celdas.',
      ocupa: { regla: 'bits de la palabra', desde: 0, hasta: 2 },
      cita: historia('p. 4'),
    },
    {
      id: 'libres',
      padre: null,
      nombre: 'La lista libre',
      ingles: 'free-storage list',
      categoria: 'implementacion',
      queEs: 'Las celdas que sobran, cada una con la dirección de la siguiente.',
      porQue:
        'Como todas las celdas miden lo mismo, cualquiera sirve, y guardarlas no gasta memoria. La lista está hecha de ellas.',
      sinElla: 'Cada celda abandonada se perdería para siempre.',
      cita: articulo('§4.c, pp. 26 y 27'),
    },
    {
      id: 'etiqueta',
      padre: 'palabra',
      nombre: 'La etiqueta',
      ingles: 'tag',
      categoria: 'implementacion',
      queEs: 'Otros tres bits, entre las dos direcciones.',
      porQue:
        'Con el prefijo suman seis bits, separados. Para contar cuántos apuntan a la celda no daban, y se quedaron sin usar.',
      ocupa: { regla: 'bits de la palabra', desde: 18, hasta: 20 },
      cita: historia('p. 8'),
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'direccion', hacia: 'atomos', explicacion: 'Aquí, al elemento.' },
    { tipo: 'apunta', desde: 'decremento', hacia: 'celda-b', explicacion: 'Aquí, a la celda siguiente.' },
    { tipo: 'apunta', desde: 'celda-a', hacia: 'celda-b', explicacion: 'Con su decremento.' },
    { tipo: 'apunta', desde: 'celda-b', hacia: 'celda-c', explicacion: 'Con su decremento.' },
    {
      tipo: 'apunta',
      desde: 'celda-d',
      hacia: 'celda-b',
      explicacion: 'A la misma celda que la otra lista. Las dos comparten lo que viene detrás.',
    },
    { tipo: 'apunta', desde: 'celda-a', hacia: 'atomos', explicacion: 'Con su dirección, a la A.' },
    { tipo: 'apunta', desde: 'celda-d', hacia: 'atomos', explicacion: 'Con su dirección, a la D.' },
    { tipo: 'apunta', desde: 'registros-base', hacia: 'celda-a', explicacion: 'Uno de ellos.' },
    { tipo: 'apunta', desde: 'registros-base', hacia: 'celda-d', explicacion: 'Otro.' },
    { tipo: 'apunta', desde: 'free', hacia: 'libres', explicacion: 'A la primera.' },
    {
      tipo: 'controla',
      desde: 'prefijo',
      hacia: 'libres',
      explicacion: 'Las celdas que no lleven la marca en el signo vuelven a la lista libre.',
    },
    {
      tipo: 'compite',
      desde: 'etiqueta',
      hacia: 'prefijo',
      explicacion: 'Juntas habrían dado seis bits seguidos. Separadas no servían para un contador.',
    },
  ],
  recorridos: [
    {
      id: 'llegar-a-la-c',
      titulo: 'Llegar a la C',
      pasos: [
        {
          pieza: 'registros-base',
          texto: 'En el primero está la lista, 77660. Se copia en el otro para ir avanzando con él.',
        },
        {
          pieza: 'decremento',
          texto: '`CDR` lee la palabra 77660 y se queda con este trozo, 77662. Es la lista `(B C)`.',
        },
        {
          pieza: 'celda-b',
          texto: 'Otro `CDR`. Se lee la palabra 77662 y sale 77661, que es la última celda.',
        },
        {
          pieza: 'direccion',
          texto:
            '`CAR` de la 77661 se queda con la otra mitad, 01352. Es la ficha de la C, y han hecho falta tres lecturas.',
        },
      ],
    },
    {
      id: 'un-cons',
      titulo: 'Poner una D delante',
      pasos: [
        { pieza: 'free', texto: 'Hace falta una celda. FREE dice dónde está la primera.' },
        { pieza: 'libres', texto: 'Se coge esa, y en FREE se escribe la dirección de la segunda.' },
        { pieza: 'direccion', texto: 'En la dirección de la celda nueva va la de la ficha de D.' },
        { pieza: 'decremento', texto: 'En el decremento, la de la celda de B, que ya estaba en uso.' },
        { pieza: 'celda-d', texto: 'Es la lista `(D B C)`. Se ha escrito una palabra.' },
      ],
    },
    {
      id: 'una-lista-dentro',
      titulo: 'Meter la lista entera en otra',
      pasos: [
        {
          pieza: 'direccion',
          texto: 'En lugar de la ficha de un átomo, 77660, que es la primera celda de `(A B C)`.',
        },
        {
          pieza: 'celda-d',
          texto:
            'En la otra mitad va `NIL`, porque detrás no hay nada. Es `((A B C))`, que solo tiene un elemento, y su hilo de delante lleva a otra lista.',
        },
      ],
    },
    {
      id: 'otra-b-delante',
      titulo: 'Poner otra B delante',
      pasos: [
        {
          pieza: 'atomos',
          texto: 'Para tener `(B B C)` hace falta la B. Ya tiene su ficha, en 01306, y no se hace otra.',
        },
        {
          pieza: 'direccion',
          texto: '`CONS` coge una celda y escribe 01306 en esta mitad.',
        },
        {
          pieza: 'celda-d',
          texto:
            'En la otra mitad va la dirección de la celda de B. Es la lista `(B B C)`, y a la ficha de la B le llegan ahora dos hilos.',
        },
        {
          pieza: 'registros-base',
          texto:
            '¿Son iguales el primero y el segundo? `CAR` saca las dos direcciones, 01306 y 01306, y `EQ` compara los números. No mira ninguna letra.',
        },
      ],
    },
    {
      id: 'a-mano',
      titulo: 'Devolver una lista a mano',
      pasos: [
        {
          pieza: 'registros-base',
          texto: 'El programa ya no quiere `(A B C)`. La otra lista, `(D B C)`, la sigue usando.',
        },
        {
          pieza: 'libres',
          texto:
            'Devuelve sus tres celdas, y en cada una se escribe dónde está la siguiente que sobra. Lo que había en la de B se ha perdido.',
        },
        {
          pieza: 'free',
          texto:
            'Luego hace la lista `(A A)`. Las dos primeras que sobran eran la de C y la de B, y escribe en ellas.',
        },
        {
          pieza: 'celda-d',
          texto: 'En esta no ha escrito nadie. Sigue llevando a la 77662, y su lista es ahora `(D A A)`.',
        },
      ],
    },
    {
      id: 'llevar-la-cuenta',
      titulo: 'Si cada celda llevara su cuenta',
      pasos: [
        {
          pieza: 'etiqueta',
          texto: 'En estos tres bits, cuántas señalan a la celda. A la de B llegan dos, y pone 2.',
        },
        {
          pieza: 'celda-a',
          texto:
            'El programa suelta `(A B C)`. A esta no le queda nadie, y vuelve en ese momento a la lista libre.',
        },
        {
          pieza: 'celda-b',
          texto:
            'La de A ya no la señala y se le resta uno. Le queda la de D, así que sigue donde estaba, con la C detrás.',
        },
      ],
    },
    {
      id: 'un-ciclo',
      titulo: 'Recuperar lo que ya no usa nadie',
      pasos: [
        {
          pieza: 'registros-base',
          texto: 'Donde estaba la dirección de `(A B C)` se escribe un cero. No se devuelve ninguna celda.',
        },
        {
          pieza: 'free',
          texto:
            'El programa gasta las cuatro que sobraban en otra lista, y también la suelta. Pide una más, y aquí hay un cero.',
        },
        {
          pieza: 'celda-d',
          texto: 'Se empieza por los registros base. El segundo lleva a esta, y se le cambia el signo.',
        },
        {
          pieza: 'celda-c',
          texto:
            'Por su decremento se llega a la de B, y de esa, a esta. Se marcan las dos. Detrás hay un `NIL`.',
        },
        {
          pieza: 'libres',
          texto:
            'Ahora se recorre la memoria entera, de la última celda a la primera. Las cuatro del final no tienen marca y se enganchan a la lista libre.',
        },
        {
          pieza: 'celda-a',
          texto:
            'A las tres marcadas se les quita la marca. Esta no la tenía, y es la quinta que vuelve de las ocho.',
        },
      ],
    },
    {
      id: 'casi-todo-en-uso',
      titulo: 'Un ciclo que recupera una sola celda',
      pasos: [
        {
          pieza: 'registros-base',
          texto:
            'Ahora el primero tiene una lista con las cuatro últimas celdas. La única abandonada es la de A.',
        },
        { pieza: 'prefijo', texto: 'Se pide una celda y no quedan. Hay que marcar siete.' },
        { pieza: 'libres', texto: 'Se recorren las ocho y vuelve una. Han sido quince visitas.' },
        {
          pieza: 'free',
          texto:
            'El `CONS` que la esperaba la gasta, y aquí vuelve a haber un cero. El siguiente tendrá que empezar otra vez.',
        },
      ],
    },
    {
      id: 'la-ultima-a-la-primera',
      titulo: 'Si detrás de la C viniera la A',
      pasos: [
        {
          pieza: 'celda-c',
          texto:
            'En lugar de `NIL`, la dirección de la primera. Con `CONS` no se puede hacer, porque solo escribe en celdas nuevas.',
        },
        {
          pieza: 'registros-base',
          texto:
            'Quien busque el final da vueltas. Después de la A, la B y la C, el segundo registro está otra vez en la A.',
        },
        {
          pieza: 'prefijo',
          texto:
            'Quien marca no se pierde. Al volver a la de A ve que ya tiene el signo cambiado, y por ahí no sigue.',
        },
        {
          pieza: 'libres',
          texto:
            'Si el programa la suelta, a ninguna de las tres se llega desde un registro base, y las tres vuelven.',
        },
      ],
    },
  ],
};

export default lamina;
