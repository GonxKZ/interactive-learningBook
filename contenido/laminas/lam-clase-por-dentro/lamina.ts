import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });
const itanium = (lugar: string) => ({ recurso: '06-2026-itanium-cxx-abi', lugar });
const guia = (lugar: string) => ({ recurso: '07-guide-2026-isocpp-core-guidelines', lugar });
const psabi = (lugar: string) => ({ recurso: 'system-v-2025-amd64-psabi', lugar });

/** Los bytes de un objeto se cuentan desde el primero, que es el 0. */
const bytes = (desde: number, hasta: number) => ({ regla: 'bytes de la ración', desde, hasta });

const lamina: Lamina = {
  id: 'lam-clase-por-dentro',
  titulo: 'Una clase, sus bytes y sus instrucciones',
  pregunta: '¿Qué queda en la memoria y en el ejecutable de lo que se escribe en una clase?',
  omite: [
    'Las instrucciones son las de GCC 15.2 con `-O2` en Linux sobre x86-64. Otro compilador puede escribir otras, y en otro procesador lo serán seguro.',
    'Cuando el cuerpo de una función está a la vista, el compilador suele meterlo dentro de quien la llama y la función suelta no se usa. Aquí se dibuja la función suelta.',
    'Falta el código del constructor, que en este programa el compilador ha deshecho dentro de quien crea la ración.',
    'Una clase con funciones virtuales guarda algo más en cada objeto. Eso se cuenta en el capítulo de la herencia.',
  ],
  fuentes: [
    cpp23('§§6.7.1 a 6.7.3, 7.5.2, 7.6.5, 11.4, 11.8.1, 11.9.3 y 14.3'),
    itanium('§3.1.2.1 y §5.1.2'),
    guia('C.2, C.40, C.90 y NL.16'),
    psabi('§3.1.2 y §3.2.3, pp. 19, 26 y 28'),
    { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: '§§2.3 y 2.4, pp. 4, 7 y 14' },
    { recurso: '07-guide-2026-stroustrup-faq', lugar: '«Why is this not a reference?»' },
  ],
  piezas: [
    {
      id: 'clase',
      padre: null,
      nombre: 'La clase, como se escribe',
      categoria: 'norma',
      queEs: 'La declaración de `Racion`, con lo que ofrece, lo que esconde y lo que promete.',
      porQue:
        'Una ración lleva una fracción y unos gramos, y no vale cualquier pareja. La clase es el sitio donde se dice cuáles valen.',
      sinElla: 'Los 16 bytes serían iguales y cualquiera podría escribir en ellos lo que quisiera.',
      detalle: [
        'En el ejecutable no hay ninguna pieza que sea «la clase». Se ha repartido entre los bytes de cada objeto, las funciones y el contador.',
      ],
      termino: 'clase',
      capitulo: 'clases',
    },
    {
      id: 'clase/invariante',
      padre: 'clase',
      nombre: 'La invariante',
      ingles: 'class invariant',
      categoria: 'ilustracion',
      queEs: 'Lo que cumple toda ración, que los gramos son más de 0 y que su fracción no tiene un 0 abajo.',
      porQue: 'Las funciones de la clase cuentan con ello y no lo comprueban en cada llamada.',
      sinElla: 'Cada función tendría que mirar los gramos y el denominador antes de usarlos.',
      detalle: [
        'La mitad de abajo llega hecha. `Racion` no mira el denominador, porque no se puede hacer una `Fraccion` que lo tenga mal.',
        'No está escrita en ninguna línea que el compilador entienda. Está en un comentario y en lo que comprueba el constructor.',
      ],
      termino: 'invariante-de-clase',
      cita: guia('C.2'),
    },
    {
      id: 'clase/acceso',
      padre: 'clase',
      nombre: '`public` y `private`',
      ingles: 'access specifiers',
      categoria: 'norma',
      queEs: 'Dicen en qué partes del programa se puede escribir el nombre de cada miembro.',
      porQue:
        'Con los gramos a la vista de todos, la promesa de la clase dependería de todas las líneas del programa.',
      sinElla: 'Cualquiera podría dejar una ración en 0 gramos.',
      detalle: ['Se comprueban al compilar, y en el ejecutable no queda nada de ellas.'],
      termino: 'control-de-acceso',
      cita: cpp23('§11.8.1, párr. 1'),
    },
    {
      id: 'clase/constructor',
      padre: 'clase',
      nombre: 'El constructor',
      ingles: 'constructor',
      categoria: 'norma',
      queEs: 'Recibe la fracción y los gramos, los guarda y comprueba que los gramos valgan.',
      porQue: 'La invariante tiene que ser cierta desde que la ración existe.',
      sinElla: 'Se podría tener una ración de −3 gramos.',
      detalle: ['Si lanza una excepción, la ración no llega a existir y nadie se queda con ella.'],
      termino: 'constructor',
      cita: guia('C.40'),
    },
    {
      id: 'clase/funciones',
      padre: 'clase',
      nombre: '`servir()` y `servida()`',
      ingles: 'member functions',
      categoria: 'norma',
      queEs: 'Lo que se le puede pedir a una ración. Una la marca como servida y la otra lo pregunta.',
      porQue: 'Son la única entrada a los miembros privados.',
      sinElla: 'Se podrían crear raciones y no se podría hacer nada con ellas.',
    },
    {
      id: 'clase/estatico',
      padre: 'clase',
      nombre: '`static inline int creadas_`',
      ingles: 'static data member',
      categoria: 'norma',
      queEs: 'Un contador de raciones, declarado dentro de la clase y compartido por todas.',
      porQue: 'Cuántas hay es un dato del conjunto, y ninguna ración lo puede saber sola.',
      termino: 'miembro-estatico',
      cita: cpp23('§11.4.9.3, párr. 1'),
    },
    {
      id: 'objeto',
      padre: null,
      nombre: 'Una ración, en la memoria',
      ingles: 'object',
      categoria: 'abi',
      queEs: 'Dieciséis bytes seguidos. Es todo lo que tiene cada objeto.',
      porQue: 'Cada ración necesita sus propios gramos y su propia fracción.',
      sinElla: 'Las funciones no tendrían a qué objeto ir, y `rdi` no llevaría ninguna dirección.',
      detalle: [
        'Puede estar en la pila, entre las variables globales, en el montón o dentro de otro objeto. Los 16 bytes son iguales en los cuatro sitios.',
        'No hay nada aquí que diga que es una `Racion`, ni qué miembros son privados.',
      ],
      cifras: [
        { nombre: 'Tamaño', valor: '16 bytes', categoria: 'observacion', matiz: 'con GCC 15.2 en x86-64' },
        { nombre: 'Alineación', valor: '4', categoria: 'abi', cita: psabi('§3.1.2') },
      ],
      cabida: [{ cuantos: 16, de: 'bytes' }],
      termino: 'objeto',
    },
    {
      id: 'objeto/parte',
      padre: 'objeto',
      nombre: '`parte_`',
      ingles: 'member subobject',
      categoria: 'norma',
      queEs: 'Una `Fraccion` entera, con sus dos enteros, al principio de la ración.',
      porQue: 'Está declarada la primera, y los miembros se colocan en ese orden.',
      detalle: ['Su dirección es la misma que la de la ración. Lo que las distingue es el tipo.'],
      ocupa: bytes(0, 7),
      termino: 'composicion',
      cita: cpp23('§6.7.2, párr. 2'),
    },
    {
      id: 'objeto/parte/num',
      padre: 'objeto/parte',
      nombre: '`num_`',
      categoria: 'norma',
      queEs: 'El número de arriba de la fracción, un `int`.',
      porQue: 'Es la mitad de lo que hace falta para escribir una fracción.',
      ocupa: bytes(0, 3),
    },
    {
      id: 'objeto/parte/den',
      padre: 'objeto/parte',
      nombre: '`den_`',
      categoria: 'norma',
      queEs: 'El número de abajo, otro `int`. En estos cuatro bytes nunca hay un 0.',
      porQue: 'Es la otra mitad.',
      detalle: [
        'Quien lo impide es el constructor de `Fraccion`. A la memoria le da igual, y un 0 copiado byte a byte entra sin problemas.',
      ],
      ocupa: bytes(4, 7),
    },
    {
      id: 'objeto/gramos',
      padre: 'objeto',
      nombre: '`gramos_`',
      categoria: 'norma',
      queEs: 'Cuántos gramos hay que repartir. Es un `int`.',
      porQue: 'Es el miembro del que se ocupa la propia `Racion`.',
      ocupa: bytes(8, 11),
    },
    {
      id: 'objeto/servida',
      padre: 'objeto',
      nombre: '`servida_`',
      categoria: 'norma',
      queEs: 'Un `bool`. Ocupa un byte, el 12, y vale 0 o 1.',
      porQue: 'Hay que recordar si la ración ya ha salido.',
      sinElla: '`servir()` no tendría dónde escribir.',
      ocupa: bytes(12, 12),
    },
    {
      id: 'objeto/relleno',
      padre: 'objeto',
      nombre: 'Relleno',
      ingles: 'padding',
      categoria: 'abi',
      queEs: 'Tres bytes sin usar al final.',
      porQue:
        'En un array de raciones, la siguiente tiene que empezar en un múltiplo de 4 para que sus `int` queden alineados.',
      detalle: [
        'Subir `servida_` al principio no los quitaría. Los tres bytes pasarían a estar detrás de él.',
      ],
      ocupa: bytes(13, 15),
      termino: 'relleno',
      capitulo: 'structs-por-dentro',
      cita: psabi('§3.1.2'),
    },
    {
      id: 'programa',
      padre: null,
      nombre: 'Lo que hay una sola vez',
      categoria: 'implementacion',
      queEs: 'Las funciones y el contador, en sus secciones del ejecutable, haya una ración o un millón.',
      porQue: 'Repetir el código en cada objeto no serviría de nada, porque sería siempre el mismo.',
      capitulo: 'del-archivo-al-proceso',
    },
    {
      id: 'programa/creadas',
      padre: 'programa',
      nombre: '`Racion::creadas_`, en `.bss`',
      categoria: 'implementacion',
      queEs: 'El contador. Son 4 bytes entre las variables globales que empiezan en 0.',
      porQue: 'Tiene que durar lo que el programa y no puede estar dentro de ninguna ración.',
      cifras: [
        { nombre: 'Tamaño', valor: '4 bytes', categoria: 'observacion', matiz: 'con GCC 15.2 en x86-64' },
      ],
    },
    {
      id: 'programa/rdi',
      padre: 'programa',
      nombre: '`rdi`',
      ingles: 'first argument register',
      categoria: 'abi',
      queEs:
        'El registro del primer argumento. Aquí lleva la dirección de la ración, que en C++ se llama `this`.',
      porQue: 'La función es una sola, y hay que decirle en cada llamada con qué objeto trabaja.',
      sinElla: 'La instrucción `movb` no sabría a qué ración sumarle los 12 bytes.',
      termino: 'puntero-this',
      cita: itanium('§3.1.2.1'),
    },
    {
      id: 'programa/servir',
      padre: 'programa',
      nombre: '`_ZN6Racion6servirEv`',
      categoria: 'observacion',
      queEs:
        'La función `servir`, compilada. Escribe un 1 en el byte que está 12 más allá de `rdi` y vuelve.',
      porQue: 'Es lo que queda de `servida_ = true;`.',
      detalle: [
        'Son dos instrucciones, `movb $0x1,0xc(%rdi)` y `retq`. El 12, en hexadecimal `0xc`, es el sitio de `servida_` dentro de la ración.',
        'El nombre se lee por trozos. `N6Racion6servirE` es `Racion::servir`, y la `v` dice que no recibe nada.',
      ],
      cita: itanium('§5.1.2'),
    },
    {
      id: 'programa/servida',
      padre: 'programa',
      nombre: '`_ZNK6Racion7servidaEv`',
      categoria: 'observacion',
      queEs: 'La función `servida`. Lee ese mismo byte y lo deja en el registro de la respuesta.',
      porQue: 'Es lo que queda de `return servida_;`.',
      detalle: [
        'La `K` del nombre es el `const` de la función. En las instrucciones no se nota.',
        'Dentro son `movzbl 0xc(%rdi),%eax` y `retq`.',
      ],
      cita: itanium('§5.1.2'),
    },
    {
      id: 'en-c',
      padre: null,
      nombre: 'La misma función, escrita en C',
      categoria: 'observacion',
      queEs: '`racion_servir`, que recibe un puntero a una `struct` con los mismos campos.',
      porQue: 'Sirve para comprobar qué ha añadido la clase a las instrucciones. No ha añadido ninguna.',
      detalle: [
        'GCC escribe para ella `movb $0x1,0xc(%rdi)` y `retq`, letra por letra lo mismo que para `Racion::servir`.',
        'Lo que en C no hay es quien impida llamarla con una ración sin rellenar.',
      ],
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'clase/acceso',
      hacia: 'clase/invariante',
      explicacion: 'Deja fuera a quien podría romper la promesa.',
    },
    {
      tipo: 'describe',
      desde: 'clase',
      hacia: 'objeto',
      explicacion: 'De la lista de miembros sale cuántos bytes son y qué hay en cada uno.',
      cita: cpp23('§11.4.1, párr. 20'),
    },
    {
      tipo: 'protege',
      desde: 'clase/constructor',
      hacia: 'clase/invariante',
      explicacion: 'Comprueba los gramos antes de que nadie pueda usar la ración.',
    },
    {
      tipo: 'necesita',
      desde: 'clase/funciones',
      hacia: 'clase/constructor',
      explicacion: 'Trabajan con una ración ya hecha, y dan por comprobado lo que él comprobó.',
    },
    {
      tipo: 'transforma',
      desde: 'clase/funciones',
      hacia: 'programa/servir',
      explicacion: 'El compilador convierte `servida_ = true;` en una instrucción que escribe un byte.',
    },
    {
      tipo: 'transforma',
      desde: 'clase/funciones',
      hacia: 'programa/servida',
      explicacion: 'Y `return servida_;`, en una que lo lee.',
    },
    {
      tipo: 'transforma',
      desde: 'clase/estatico',
      hacia: 'programa/creadas',
      explicacion: 'Se declara en la clase y acaba junto a las variables globales.',
    },
    {
      tipo: 'apunta',
      desde: 'programa/rdi',
      hacia: 'objeto',
      explicacion: 'Lleva la dirección de su primer byte.',
    },
    {
      tipo: 'necesita',
      desde: 'programa/servir',
      hacia: 'programa/rdi',
      explicacion: 'Le suma 12 para saber dónde escribir.',
    },
    {
      tipo: 'necesita',
      desde: 'programa/servida',
      hacia: 'programa/rdi',
      explicacion: 'Le suma 12 para saber dónde leer.',
    },
    {
      tipo: 'controla',
      desde: 'programa/servir',
      hacia: 'objeto/servida',
      explicacion: 'Es la función que pone el 1.',
    },
    {
      tipo: 'alimenta',
      desde: 'objeto/servida',
      hacia: 'programa/servida',
      explicacion: 'El byte viaja de la memoria a `eax`.',
    },
    {
      tipo: 'equivale',
      desde: 'en-c',
      hacia: 'programa/servir',
      explicacion: 'Tienen las mismas dos instrucciones. Solo cambia el nombre.',
    },
    {
      tipo: 'describe',
      desde: 'clase/invariante',
      hacia: 'objeto/gramos',
      explicacion: 'Dice que aquí hay siempre un número mayor que 0.',
    },
    {
      tipo: 'describe',
      desde: 'clase/invariante',
      hacia: 'objeto/parte/den',
      explicacion: 'Dice que aquí nunca hay un 0, y de eso responde `Fraccion`.',
    },
    {
      tipo: 'precede',
      desde: 'objeto/parte/num',
      hacia: 'objeto/parte/den',
      explicacion: 'Se declaró antes, así que está en una dirección más baja.',
      cita: cpp23('§11.4.1, párr. 20'),
    },
    {
      tipo: 'necesita',
      desde: 'objeto/relleno',
      hacia: 'objeto/servida',
      explicacion: 'Está para completar los cuatro bytes que ese `bool` ha dejado a medias.',
    },
  ],
  recorridos: [
    {
      id: 'que-queda',
      titulo: 'Dónde acaba cada línea de la clase',
      pasos: [
        {
          pieza: 'objeto',
          texto: 'De los tres miembros corrientes salen los 16 bytes que tiene cada ración.',
        },
        {
          pieza: 'programa/servir',
          texto:
            'De `servir` y `servida` salen dos funciones, que están una sola vez en el ejecutable aunque haya un millón de raciones.',
        },
        {
          pieza: 'clase/estatico',
          texto: 'A esos 16 bytes la línea `static` no les añade ninguno, aunque también declara un miembro.',
        },
        {
          pieza: 'programa/creadas',
          texto: 'De ella sale una sola variable para todas, lejos de las raciones.',
        },
        {
          pieza: 'clase/acceso',
          texto:
            'De `public` y `private` no sale nada, porque solo las lee el compilador. De la promesa, que es un comentario, tampoco.',
        },
      ],
    },
    {
      id: 'nacer',
      titulo: 'Una ración que nace miembro a miembro',
      pasos: [
        {
          pieza: 'objeto',
          texto:
            'Hay 16 bytes reservados que todavía no son una ración, porque el constructor no ha empezado.',
        },
        { pieza: 'objeto/parte', texto: 'Nace la fracción, que es el primer miembro y llega ya comprobada.' },
        { pieza: 'objeto/gramos', texto: 'Detrás se guardan los gramos, sin mirar todavía si valen.' },
        { pieza: 'objeto/servida', texto: 'En el `bool` se pone el 0 que está escrito en su declaración.' },
        {
          pieza: 'clase/constructor',
          texto: 'Con los tres miembros hechos, el cuerpo mira los gramos y, como 250 es más que 0, sigue.',
        },
        {
          pieza: 'programa/creadas',
          texto: 'Suma uno al contador de todas y termina. Ahora sí hay una ración.',
        },
      ],
    },
    {
      id: 'sin-gramos',
      titulo: 'Una ración de 0 gramos, que no llega a nacer',
      pasos: [
        {
          pieza: 'objeto/gramos',
          texto:
            'El 0 se guarda igual que se habría guardado un 250, porque los miembros nacen antes de que nadie los mire.',
        },
        {
          pieza: 'clase/constructor',
          texto: 'El cuerpo pregunta si es más que 0 y, como no lo es, lanza una excepción.',
        },
        { pieza: 'objeto', texto: 'La fracción se destruye, y los 16 bytes vuelven a ser un hueco.' },
        {
          pieza: 'programa/creadas',
          texto: 'No se ha llegado a la línea que suma, así que el contador sigue en 0.',
        },
      ],
    },
    {
      id: 'servir',
      titulo: '`comida.servir()`, hasta el byte que cambia',
      pasos: [
        {
          pieza: 'clase/funciones',
          texto: 'El compilador ve que `servir` es pública y deja llamarla desde fuera.',
        },
        { pieza: 'programa/rdi', texto: 'Pone en `rdi` la dirección de `comida` y salta a la función.' },
        { pieza: 'programa/servir', texto: 'La función le suma 12 a esa dirección y escribe ahí un 1.' },
        {
          pieza: 'objeto/servida',
          texto: 'El byte 12 pasa de 0 a 1, y los otros quince se quedan como estaban.',
        },
      ],
    },
    {
      id: 'preguntar',
      titulo: '`comida.servida()`, que lee ese byte y no lo toca',
      pasos: [
        {
          pieza: 'programa/rdi',
          texto: 'Al llamar a `servida`, en `rdi` va otra vez la dirección de `comida`.',
        },
        { pieza: 'objeto/servida', texto: 'La función suma 12 y lee ese byte, en el que ahora hay un 1.' },
        {
          pieza: 'programa/servida',
          texto: 'Lo deja en `eax`, donde quien ha llamado va a recoger la respuesta.',
        },
      ],
    },
    {
      id: 'otra-racion',
      titulo: 'Se sirve la cena y no la comida',
      pasos: [
        {
          pieza: 'objeto',
          texto: 'Se crea `cena`, 1/2 de 400 gramos, con sus propios 16 bytes en otra dirección.',
        },
        { pieza: 'programa/rdi', texto: 'Al escribir `cena.servir()`, en `rdi` va la dirección de `cena`.' },
        {
          pieza: 'programa/servir',
          texto: 'La función es la misma de antes, pero suma sus 12 a otra dirección y el 1 cae en la cena.',
        },
        {
          pieza: 'objeto/servida',
          texto: 'En `comida`, el byte 12 sigue en 0, porque a la función nadie le ha hablado de ella.',
        },
      ],
    },
    {
      id: 'una-copia',
      titulo: '`Racion otra = comida;`, y el contador ni se entera',
      pasos: [
        {
          pieza: 'objeto',
          texto: 'Los tres miembros se copian uno a uno, y quedan los mismos números en otros 16 bytes.',
        },
        {
          pieza: 'programa/creadas',
          texto:
            'Hay dos raciones y el contador sigue en 1, porque de copiar se encarga otro constructor, que no suma.',
        },
      ],
    },
    {
      id: 'por-detras',
      titulo: 'Un 0 en los gramos sin pedirle permiso a la clase',
      pasos: [
        {
          pieza: 'clase/acceso',
          texto: '`comida.gramos_ = 0;` no compila, porque `gramos_` está debajo de `private`.',
        },
        {
          pieza: 'objeto',
          texto: '`std::memset(&comida, 0, 16);` compila, porque recibe una dirección y no nombra a nadie.',
        },
        {
          pieza: 'clase/invariante',
          texto:
            'Quedan un 0 en los gramos y otro abajo en la fracción. La promesa ya no es verdad, y el programa sigue.',
        },
      ],
    },
    {
      id: 'la-siguiente',
      titulo: 'La ración siguiente de un array, sin relleno y con él',
      pasos: [
        {
          pieza: 'objeto/relleno',
          texto: 'Sin relleno empezaría en el 13, que no es múltiplo de 4, y ahí no puede ir un `int`.',
        },
        { pieza: 'objeto/relleno', texto: 'Con tres bytes más empieza en el 16, que sí lo es.' },
      ],
    },
    {
      id: 'los-nombres',
      titulo: '`_ZN6Racion6servirEv`, leído por trozos',
      pasos: [
        {
          pieza: 'programa/servir',
          texto: 'Así se llama la función para el enlazador, que solo entiende nombres de una pieza.',
        },
        {
          pieza: 'programa/servir',
          texto:
            '`6Racion`, `6servir` y una `v`, que quiere decir que no recibe nada. Juntos son `Racion::servir()`.',
        },
        {
          pieza: 'programa/servida',
          texto: 'En la otra hay una `K` delante, y es el `const` que promete no cambiar nada.',
        },
      ],
    },
    {
      id: 'con-un-nulo',
      titulo: '`servir()` con un puntero que no señala a nadie',
      pasos: [
        {
          pieza: 'programa/rdi',
          texto: 'Se escribe `ninguna->servir()` con un puntero nulo, y en `rdi` va un 0.',
        },
        {
          pieza: 'programa/servir',
          texto:
            'La función no lo mira. Le suma 12, como a cualquier otra dirección, y va a escribir en la 12, que no es de nadie, así que el sistema para el programa.',
        },
      ],
    },
    {
      id: 'en-c',
      titulo: 'Las mismas dos instrucciones, escritas en C',
      pasos: [
        {
          pieza: 'programa/servir',
          texto: 'La función de la clase son dos instrucciones, con el 12 escrito dentro.',
        },
        { pieza: 'en-c', texto: 'La de C son las mismas dos, con el mismo 12.' },
        {
          pieza: 'clase/invariante',
          texto:
            'Lo que C no tiene es esta promesa, que ya estaba comprobada antes de llegar a las instrucciones.',
        },
      ],
    },
  ],
};

export default lamina;
