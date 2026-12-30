import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const lamina: Lamina = {
  id: 'lam-vida-de-un-objeto',
  titulo: 'La vida de una partícula, del primer byte al último',
  pregunta:
    '¿Qué hay en la memoria en cada momento entre un `new` y un `delete`, y qué se puede hacer con el puntero?',
  omite: [
    'Los cuatro momentos están a la misma distancia. En un programa, entre construir y destruir puede pasar un microsegundo o un mes, y las otras esperas suelen ser cortas.',
    'No se dibuja lo que hace por dentro la función que da la memoria. Eso se cuenta en el capítulo del asignador.',
    'El destructor de `Particula` está escrito solo para que se vea cuándo se ejecuta. Con dos `int` no haría falta ninguno.',
    'De la carta se ve la dirección que guarda su texto. Un `std::string` lleva además cuántas letras tiene y cuántas le caben.',
    'De la casilla que se llena de ceros solo se ven los 4 bytes de `valor_`. Lleva otros 16 delante para que no caigan encima las notas que glibc escribe al principio de lo que se libera.',
  ],
  fuentes: [
    cpp23('§6.7.2 a 6.7.5, §6.9.3.2, §7.6.2.8, §7.6.2.9, §11.4.7 y §14.3'),
    { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: '§2.1, §2.4 y §3.3.6' },
  ],
  piezas: [
    {
      id: 'new',
      padre: null,
      nombre: '`new Particula(1, 2)`',
      ingles: 'new-expression',
      categoria: 'norma',
      queEs: 'La palabra que junta las dos primeras operaciones.',
      porQue:
        'Hechas por separado es fácil olvidar una, y también qué hacer con la primera si falla la segunda.',
      sinElla: 'Habría que pedir los bytes, construir en ellos y liberarlos a mano si el constructor lanza.',
      termino: 'expresion-new',
      cita: cpp23('§7.6.2.8, párr. 11'),
    },
    {
      id: 'new/pedir',
      padre: 'new',
      nombre: 'Pedir la memoria',
      ingles: 'allocation',
      categoria: 'norma',
      queEs: 'Una llamada a `operator new` con el número de bytes. Aquí son 8.',
      porQue: 'La partícula tiene que estar en alguna parte, y esa parte no puede ser de nadie más.',
      sinElla: 'No hay dónde construir.',
      detalle: ['Se puede hacer sola, escribiendo `operator new(8)`.'],
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '8 bytes',
          categoria: 'observacion',
          matiz: 'dos `int`, con GCC 15.2 en x86-64',
        },
      ],
      termino: 'funcion-de-asignacion-de-memoria',
    },
    {
      id: 'new/construir',
      padre: 'new',
      nombre: 'Construir',
      ingles: 'construction',
      categoria: 'norma',
      queEs: 'La llamada al constructor, que trabaja sobre esos bytes.',
      porQue: 'Los bytes recién pedidos tienen lo que dejó el último que los usó.',
      sinElla: 'Habría 8 bytes con cualquier cosa. Leer un miembro sería comportamiento indefinido.',
      detalle: ['Se puede hacer sola, con `new (sitio) Particula(1, 2)`.'],
      termino: 'constructor',
    },
    {
      id: 'new/lanza',
      padre: 'new',
      nombre: 'Si el constructor lanza',
      categoria: 'norma',
      queEs: 'El otro final de esta mitad. No hay partícula, y `new` libera los bytes que pidió.',
      porQue: 'Quien escribió `new` todavía no tiene el puntero, así que no puede liberarlos él.',
      detalle: ['La excepción sigue su camino después de liberar.'],
      cita: cpp23('§7.6.2.8, párr. 26'),
    },
    {
      id: 'delete',
      padre: null,
      nombre: '`delete p`',
      ingles: 'delete-expression',
      categoria: 'norma',
      queEs: 'La palabra que junta las otras dos, en orden contrario.',
      porQue: 'Lo último que se hizo es lo primero que se deshace.',
      sinElla: 'La partícula no se destruye y sus bytes no vuelven. Nadie avisa.',
      cita: cpp23('§7.6.2.9, párr. 6 y 7'),
      capitulo: 'raii',
    },
    {
      id: 'delete/destruir',
      padre: 'delete',
      nombre: 'Destruir',
      ingles: 'destruction',
      categoria: 'norma',
      queEs: 'La llamada al destructor.',
      porQue: 'Si la partícula tuviera algo a su cargo, este es el momento de soltarlo.',
      sinElla: 'Los bytes se liberarían igual, y lo que la partícula tuviera a su cargo se perdería.',
      detalle: ['Se puede hacer sola, con `p->~Particula()`.'],
      termino: 'destructor',
      cita: cpp23('§11.4.7, párr. 14'),
      capitulo: 'herencia-y-despacho',
    },
    {
      id: 'delete/liberar',
      padre: 'delete',
      nombre: 'Liberar la memoria',
      ingles: 'deallocation',
      categoria: 'norma',
      queEs: 'Una llamada a `operator delete` con la dirección que dio `operator new`.',
      porQue: 'Los bytes tienen que poder servir para otra cosa.',
      sinElla: 'El sitio se queda reservado hasta que acabe el programa.',
      detalle: ['Se puede hacer sola, escribiendo `operator delete(sitio)`.'],
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'El sitio',
      ingles: 'storage',
      categoria: 'norma',
      queEs: 'Los 8 bytes, desde que se piden hasta que se liberan.',
      porQue: 'Dura más que la partícula por los dos lados.',
      sinElla: 'Un objeto sin sitio no puede existir.',
      termino: 'almacenamiento',
    },
    {
      id: 'sitio/antes',
      padre: 'sitio',
      nombre: 'Sitio sin objeto',
      categoria: 'norma',
      queEs: 'Los bytes ya son del programa y todavía no hay ninguna partícula.',
      porQue: 'La vida empieza cuando el constructor termina, no cuando se consigue la memoria.',
      detalle: ['Lo que se escriba aquí antes de construir no cuenta. El compilador puede borrarlo.'],
      cita: cpp23('§6.7.3, párr. 1'),
    },
    {
      id: 'sitio/vida',
      padre: 'sitio',
      nombre: 'La vida de la partícula',
      ingles: 'lifetime',
      categoria: 'norma',
      queEs: 'Desde que termina el constructor hasta que empieza el destructor.',
      porQue: 'Es el único tramo en el que se le puede pedir algo.',
      sinElla: 'Habría sitio y nada en él.',
      termino: 'vida-util',
      cita: cpp23('§6.7.3, párr. 1'),
    },
    {
      id: 'sitio/despues',
      padre: 'sitio',
      nombre: 'Sitio sin objeto, otra vez',
      categoria: 'norma',
      queEs: 'La partícula ha muerto y los bytes siguen siendo del programa.',
      porQue: 'Aquí se puede construir otra, sin pedir memoria. Es lo que hacen los pools.',
      detalle: [
        'Los bytes suelen conservar los últimos valores. Leerlos como si la partícula siguiera viva es comportamiento indefinido.',
      ],
      termino: 'reutilizacion-de-almacenamiento',
    },
    {
      id: 'puntero',
      padre: null,
      nombre: 'El puntero',
      categoria: 'norma',
      queEs: 'La dirección del sitio. Es la misma en los cuatro momentos.',
      porQue: 'Lo que cambia es qué se puede hacer con ella, y mirando el número no se nota.',
      termino: 'puntero',
    },
    {
      id: 'puntero/vacio',
      padre: 'puntero',
      nombre: 'Con sitio y sin objeto',
      categoria: 'norma',
      queEs: 'Se puede guardar, comparar, pasar como `void*` y usar para construir ahí.',
      porQue: 'La dirección es buena, y al otro lado no hay ninguna partícula a la que preguntar.',
      detalle: [
        'No se puede leer un miembro, llamar a una función de la partícula ni darle el puntero a `delete`.',
      ],
      cita: cpp23('§6.7.3, párr. 6'),
    },
    {
      id: 'puntero/vivo',
      padre: 'puntero',
      nombre: 'Con el objeto vivo',
      categoria: 'norma',
      queEs: 'Se puede todo. `p->x()` tiene a quién preguntar.',
      porQue: 'Es para lo que se quería el puntero.',
    },
    {
      id: 'puntero/liberado',
      padre: 'puntero',
      nombre: 'Con el sitio liberado',
      ingles: 'dangling pointer',
      categoria: 'norma',
      queEs: 'No sirve para nada, ni para construir. Los bytes pueden ser ya de otro.',
      porQue: 'La variable sigue teniendo el mismo número, y nada en él dice que haya caducado.',
      termino: 'puntero-colgante',
      capitulo: 'errores-de-memoria',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'new/pedir',
      hacia: 'new/construir',
      explicacion: 'Se construye en los bytes que se acaban de conseguir.',
      cita: cpp23('§7.6.2.8, párr. 24'),
    },
    {
      tipo: 'necesita',
      desde: 'new/construir',
      hacia: 'new/pedir',
      explicacion: 'El constructor recibe en `this` la dirección que dio la petición.',
    },
    {
      tipo: 'precede',
      desde: 'delete/destruir',
      hacia: 'delete/liberar',
      explicacion: 'El destructor necesita leer los bytes, así que tienen que ser todavía del programa.',
    },
    {
      tipo: 'precede',
      desde: 'new',
      hacia: 'delete',
      explicacion: 'Cada `new` tiene su `delete`, y solo uno.',
    },
    {
      tipo: 'alimenta',
      desde: 'new/pedir',
      hacia: 'sitio/antes',
      explicacion: 'Aquí empieza el sitio.',
    },
    {
      tipo: 'transforma',
      desde: 'sitio/antes',
      hacia: 'sitio/vida',
      explicacion: 'Los mismos bytes pasan a ser una partícula cuando termina el constructor.',
    },
    {
      tipo: 'transforma',
      desde: 'sitio/vida',
      hacia: 'sitio/despues',
      explicacion: 'En cuanto empieza el destructor ya no cuenta como viva.',
    },
    {
      tipo: 'necesita',
      desde: 'sitio/vida',
      hacia: 'new/construir',
      explicacion: 'Sin constructor no empieza.',
    },
    {
      tipo: 'controla',
      desde: 'delete/destruir',
      hacia: 'sitio/vida',
      explicacion: 'Es lo que la termina.',
    },
    {
      tipo: 'controla',
      desde: 'delete/liberar',
      hacia: 'sitio/despues',
      explicacion: 'Con ella acaba el sitio.',
    },
    {
      tipo: 'precede',
      desde: 'new/lanza',
      hacia: 'puntero/liberado',
      explicacion: 'Si el constructor falla, el sitio se libera sin haber llegado a tener partícula.',
    },
    {
      tipo: 'apunta',
      desde: 'puntero/vacio',
      hacia: 'sitio/antes',
      explicacion: 'Vale igual antes de construir y después de destruir.',
    },
    {
      tipo: 'apunta',
      desde: 'puntero/vivo',
      hacia: 'sitio/vida',
      explicacion: 'Es el único tramo en el que `p->x()` está permitido.',
    },
  ],
  recorridos: [
    {
      id: 'una-vida',
      titulo: 'De `new` a `delete`',
      pasos: [
        { pieza: 'new/pedir', texto: '`new` pide primero 8 bytes, que es lo que ocupan dos `int`.' },
        {
          pieza: 'sitio/antes',
          texto:
            'Ya hay sitio. En él está lo que dejara el último que lo usó, así que todavía no se puede llamar partícula.',
        },
        {
          pieza: 'new/construir',
          texto: 'El constructor escribe el 1 y el 2. Mientras trabaja, la partícula está a medio hacer.',
        },
        {
          pieza: 'sitio/vida',
          texto: 'Cuando el constructor termina empieza la vida, y `p->x()` ya tiene a quién preguntar.',
        },
        {
          pieza: 'delete/destruir',
          texto: '`delete` llama al destructor, y la vida se acaba en cuanto empieza a ejecutarse.',
        },
        {
          pieza: 'sitio/despues',
          texto:
            'El 1 y el 2 siguen escritos, pero ya no son de nadie. Los 8 bytes todavía son del programa, y se podría construir otra partícula en ellos.',
        },
        {
          pieza: 'delete/liberar',
          texto: 'Se devuelven los 8 bytes y, aunque `p` conserva el mismo número, ya no sirve para nada.',
        },
      ],
    },
    {
      id: 'constructor-que-lanza',
      titulo: 'Un constructor que lanza',
      pasos: [
        {
          pieza: 'new/pedir',
          texto:
            'Esta partícula solo tiene una masa, y los 4 bytes que hacen falta se consiguen sin problemas.',
        },
        {
          pieza: 'new/construir',
          texto: 'El constructor mira la masa y, como es 0 y no puede serlo, lanza una excepción.',
        },
        {
          pieza: 'new/lanza',
          texto:
            '`new` libera los 4 bytes que acababa de pedir, porque nadie más sabe dónde están, y deja que la excepción siga.',
        },
        {
          pieza: 'puntero/liberado',
          texto:
            'La dirección no ha llegado a ninguna variable, y tampoco hace falta, porque no hay nada que destruir ni que liberar.',
        },
      ],
    },
    {
      id: 'un-pool',
      titulo: 'Tres partículas en el mismo sitio',
      pasos: [
        {
          pieza: 'new/pedir',
          texto: 'Con `operator new(8)` se piden los bytes una sola vez, sin construir nada en ellos.',
        },
        {
          pieza: 'new/construir',
          texto: '`new (sitio) Particula(1, 2)` construye la primera ahí mismo, sin pedir más.',
        },
        {
          pieza: 'delete/destruir',
          texto: 'Se destruye con `p->~Particula()`, y los 8 bytes se quedan donde estaban.',
        },
        {
          pieza: 'sitio/despues',
          texto:
            'Como en ellos ya no vive nadie, se construye la segunda, y la función que da la memoria ni se entera.',
        },
        {
          pieza: 'delete/liberar',
          texto:
            'Después de la tercera se liberan los bytes, también una sola vez. Han nacido tres partículas y solo se ha pedido sitio para una.',
        },
      ],
    },
    {
      id: 'con-malloc',
      titulo: 'Los mismos 8 bytes, con `malloc` y `free`',
      pasos: [
        {
          pieza: 'new/pedir',
          texto: '`malloc` recibe un 8 y no sabe para qué es, así que no puede llamar a ningún constructor.',
        },
        {
          pieza: 'sitio/vida',
          texto:
            'Esta vez es una `struct` con dos `int` a la vista, y desde C++20 se da por creada sin que nadie la construya. Por eso está en alto desde el mismo `malloc`, con lo que hubiera en los bytes.',
        },
        {
          pieza: 'puntero/vivo',
          texto:
            'En cuanto se escriben los dos números a mano, `p->x` da 1. Antes no se podía leer, porque nadie había puesto nada ahí.',
        },
        {
          pieza: 'delete/liberar',
          texto:
            '`free` devuelve los bytes sin llamar a ningún destructor. A esta `struct` le da igual, porque no tiene nada que recoger.',
        },
      ],
    },
    {
      id: 'una-variable',
      titulo: 'Una variable corriente, sin `new`',
      pasos: [
        {
          pieza: 'sitio/antes',
          texto:
            'Al entrar en la función ya hay sitio apartado para `p`, aunque el programa no haya llegado a su línea.',
        },
        {
          pieza: 'new/construir',
          texto: 'Cuando llega a `Particula p(1, 2);` se ejecuta el mismo constructor que con `new`.',
        },
        {
          pieza: 'delete/destruir',
          texto:
            'En la llave que cierra, el compilador ha puesto una llamada al destructor que no se ve escrita.',
        },
        {
          pieza: 'delete/liberar',
          texto: 'Al salir, esos bytes quedan para la siguiente función a la que se llame.',
        },
      ],
    },
    {
      id: 'una-estatica',
      titulo: 'Una variable de fuera de las funciones',
      pasos: [
        {
          pieza: 'sitio/antes',
          texto:
            'Su sitio está desde que se carga el programa, y llega lleno de ceros antes de que se ejecute nada.',
        },
        {
          pieza: 'new/construir',
          texto: 'El constructor se ejecuta antes de que empiece `main`, sin que nadie lo llame.',
        },
        {
          pieza: 'delete/destruir',
          texto:
            'El destructor va después de que acabe `main`. Los bytes no se devuelven, porque se van con el proceso.',
        },
      ],
    },
    {
      id: 'escribir-antes',
      titulo: 'Unos ceros escritos antes de tiempo',
      pasos: [
        {
          pieza: 'new/pedir',
          texto:
            'Esta clase pide sus 24 bytes con una función suya, que los llena de ceros antes de darlos. Aquí se ven los 4 de `valor_`.',
        },
        {
          pieza: 'new/construir',
          texto:
            'El constructor no le da ningún valor a `valor_`, porque cuenta con esos ceros. Pero lo escrito antes de nacer no vale para el que nace.',
        },
        {
          pieza: 'puntero/vivo',
          texto:
            'Sin optimizar, los ceros siguen en su sitio y `valor()` da 0, así que parece que está bien.',
        },
        {
          pieza: 'sitio/antes',
          texto:
            'El mismo programa, compilado con `-O2`. GCC ve que nadie tiene derecho a leer esos ceros y no los escribe, así que se lee lo que dejó el último que usó los bytes. Hay un 1 en cada uno, y los cuatro juntos son 16 843 009.',
        },
      ],
    },
    {
      id: 'construir-encima',
      titulo: 'Otra encima de una que sigue viva',
      pasos: [
        { pieza: 'sitio/vida', texto: 'Hay una partícula viva, con un 1 y un 2.' },
        {
          pieza: 'new/construir',
          texto:
            '`new (p) Particula(3, 4)` construye otra en los mismos bytes. La vida de la primera se acaba ahí, sin que se ejecute su destructor.',
        },
        {
          pieza: 'delete/destruir',
          texto:
            '`delete p` destruye la que hay, que es la segunda. Han nacido dos y el destructor se ha ejecutado una vez.',
        },
      ],
    },
    {
      id: 'destruir-dos-veces',
      titulo: 'Destruir dos veces',
      pasos: [
        {
          pieza: 'delete/destruir',
          texto:
            'Alguien llama a mano a `p->~Particula()`, y la vida se acaba. Los bytes siguen siendo del programa.',
        },
        {
          pieza: 'sitio/despues',
          texto:
            'Después escribe `delete p`, que antes de liberar destruye otra vez, y en esos bytes ya no había ninguna partícula.',
        },
      ],
    },
    {
      id: 'liberar-sin-destruir',
      titulo: 'Liberar una carta sin destruirla',
      pasos: [
        {
          pieza: 'new/construir',
          texto:
            'Una `Carta` lleva dentro un `std::string`. Al construirla, el texto pide por su cuenta otros 17 bytes, que son 16 letras y un cero, y se queda con su dirección.',
        },
        {
          pieza: 'delete/liberar',
          texto:
            '`operator delete(p)` devuelve los 32 bytes de la carta sin llamar a su destructor. Como la dirección de las letras iba ahí dentro, siguen pedidas y ya no hay quien llegue a ellas.',
        },
        {
          pieza: 'delete/destruir',
          texto:
            'Con `delete p`, lo primero es el destructor. El de la carta llama al del texto, que devuelve los 17 bytes cuando todavía sabe dónde están, y después se liberan los 32.',
        },
      ],
    },
    {
      id: 'sin-delete',
      titulo: 'Sin ningún `delete`',
      pasos: [
        {
          pieza: 'puntero/vivo',
          texto: 'La única copia de la dirección está en `p`, que es una variable de la función.',
        },
        {
          pieza: 'sitio/vida',
          texto:
            'La función termina y `p` desaparece. La partícula sigue en sus 8 bytes, y ya no hay manera de llegar a ella.',
        },
        {
          pieza: 'delete/liberar',
          texto:
            'Repetido un millón de veces, se han pedido 8 000 000 de bytes y no ha vuelto ninguno. Con lo que gasta el gestor de memoria en cada petición, son 32 000 000.',
        },
      ],
    },
    {
      id: 'despues-de-liberar',
      titulo: 'Preguntar por `p` después de liberar',
      pasos: [
        {
          pieza: 'delete/liberar',
          texto: 'Los 8 bytes ya se han devuelto, y en `p` sigue escrita su dirección.',
        },
        {
          pieza: 'puntero/liberado',
          texto:
            'Otra parte del programa pide 8 bytes, le toca el mismo sitio y construye ahí la suya, con un 7 y un 8.',
        },
        {
          pieza: 'puntero/liberado',
          texto: '`p->x()` no falla. Contesta 7, que es de la otra, y nada avisa de que `p` había caducado.',
        },
      ],
    },
    {
      id: 'delete-dos-veces',
      titulo: 'Dos veces `delete p`',
      pasos: [
        { pieza: 'delete/liberar', texto: 'El primero destruye la partícula y devuelve sus bytes.' },
        {
          pieza: 'delete/destruir',
          texto: 'El segundo vuelve a llamar al destructor, con unos bytes que ya no son del programa.',
        },
        {
          pieza: 'puntero/liberado',
          texto:
            'Al ir a devolverlos otra vez, la biblioteca de C ve que ya estaban devueltos, escribe `double free` y aborta el programa.',
        },
      ],
    },
    {
      id: 'un-puntero-nulo',
      titulo: '`delete` con un puntero nulo',
      pasos: [
        { pieza: 'puntero', texto: 'En `p` hay un 0, que es como se dice que no señala a nada.' },
        {
          pieza: 'delete',
          texto:
            '`delete p` mira ese 0 y no destruye ni libera nada, así que no hace falta ponerle un `if` delante.',
        },
      ],
    },
    {
      id: 'sin-memoria',
      titulo: 'Pedir más memoria de la que puede haber',
      pasos: [
        {
          pieza: 'new/pedir',
          texto:
            'Se piden 2 elevado a 50 bytes, un pebibyte, que no caben entre todas las direcciones que puede usar un proceso en esta máquina.',
        },
        {
          pieza: 'new/pedir',
          texto: 'Como no hay sitio, `new` lanza `std::bad_alloc` y no se construye nada.',
        },
        {
          pieza: 'puntero',
          texto:
            'Escrito `new (std::nothrow)`, en vez de lanzar da un puntero nulo, y hay que mirarlo antes de usarlo.',
        },
      ],
    },
  ],
};

export default lamina;
