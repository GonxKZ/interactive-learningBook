import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });
const guia = (lugar: string) => ({ recurso: '07-guide-2026-isocpp-core-guidelines', lugar });

const lamina: Lamina = {
  id: 'lam-copia-superficial-y-profunda',
  titulo: 'Una estela, su copia y las alturas',
  pregunta: '¿Qué queda duplicado al copiar, qué se comparte y qué pasa al destruir la copia?',
  omite: [
    'Las direcciones no son las de una ejecución concreta. Los tamaños sí: 16 bytes por estela y 24 por cada trozo de tres alturas, en x86-64.',
    'Cada trozo pedido lleva delante unos bytes del asignador, que aquí no se dibujan.',
    'Las estelas se ven juntas y en orden. En la pila el compilador las pone donde quiere.',
    'El 99 no está a escala, y del millón de alturas solo se han plantado unas pocas.',
  ],
  fuentes: [
    cpp23('§11.4.5.3, párr. 14'),
    guia('C.21 y C.61'),
    { recurso: '07-course-2026-stanford-cs106l-12', lugar: 'pp. 30 a 34' },
  ],
  piezas: [
    {
      id: 'superficial',
      padre: null,
      nombre: 'Con la copia del compilador',
      ingles: 'shallow copy',
      categoria: 'ilustracion',
      queEs: 'Dos estelas y un solo trozo de memoria con las alturas.',
      porQue: 'El compilador copia los miembros, y uno de ellos es una dirección.',
      termino: 'copia-superficial',
    },
    {
      id: 'superficial/real',
      padre: 'superficial',
      nombre: '`real`',
      categoria: 'implementacion',
      queEs: 'El original, 16 bytes en la pila.',
      porQue: 'Fue quien pidió la memoria, y nada le avisa de que ahora hay otro que la cree suya.',
    },
    {
      id: 'superficial/real/n',
      padre: 'superficial/real',
      nombre: '`n_`',
      categoria: 'implementacion',
      queEs: 'Cuántas alturas hay, un 3.',
      porQue: 'La dirección sola no dice dónde acaban.',
      ocupa: { regla: 'bytes de la estela', desde: 0, hasta: 7 },
    },
    {
      id: 'superficial/real/y',
      padre: 'superficial/real',
      nombre: '`y_`',
      categoria: 'implementacion',
      queEs: 'La dirección de la primera altura.',
      porQue: 'Las alturas pueden ser muchas o pocas, y el objeto tiene que medir siempre lo mismo.',
      ocupa: { regla: 'bytes de la estela', desde: 8, hasta: 15 },
      termino: 'puntero',
    },
    {
      id: 'superficial/prueba',
      padre: 'superficial',
      nombre: '`prueba`',
      categoria: 'implementacion',
      queEs: 'La copia, otros 16 bytes con el mismo contenido.',
      porQue: 'Es un objeto distinto, con su sitio en la pila. Lo que no es distinto es lo que guarda.',
      detalle: ['Al cerrarse su bloque se ejecuta su destructor, que libera las alturas de los dos.'],
    },
    {
      id: 'superficial/prueba/y',
      padre: 'superficial/prueba',
      nombre: 'Su `y_`',
      categoria: 'implementacion',
      queEs: 'La misma dirección que en `real`.',
      porQue: 'Copiar un puntero es copiar un número de 8 bytes.',
      ocupa: { regla: 'bytes de la estela', desde: 8, hasta: 15 },
      cita: cpp23('§11.4.5.3, párr. 14'),
    },
    {
      id: 'superficial/alturas',
      padre: 'superficial',
      nombre: 'Las alturas',
      categoria: 'implementacion',
      queEs: 'Un trozo de 24 bytes, pedido con `new[]`.',
      porQue: 'Tiene dos dueños, y cada uno lo devolverá cuando muera.',
      sinElla: 'Las estelas no tendrían nada que enseñar.',
      cabida: [{ cuantos: 3, de: 'números de 8 bytes' }],
      detalle: ['La segunda vez que se libera, glibc lo ve y aborta el programa.'],
      termino: 'doble-liberacion',
    },
    {
      id: 'superficial/alturas/ultima',
      padre: 'superficial/alturas',
      nombre: 'La que se corrige',
      categoria: 'implementacion',
      queEs: 'La tercera altura, que pasa de 8,1 a 99.',
      porQue: 'Se ha escrito a través de `prueba`, y `real` lee el mismo sitio.',
      ocupa: { regla: 'bytes del trozo', desde: 16, hasta: 23 },
    },
    {
      id: 'profunda',
      padre: null,
      nombre: 'Con una copia de verdad',
      ingles: 'deep copy',
      categoria: 'ilustracion',
      queEs: 'Dos estelas, cada una con sus alturas.',
      porQue: 'El constructor de copia pide otro trozo y copia los números.',
      termino: 'copia-profunda',
    },
    {
      id: 'profunda/real',
      padre: 'profunda',
      nombre: '`real`',
      categoria: 'implementacion',
      queEs: 'El original, igual que antes.',
      porQue: 'Copiarlo no lo cambia. El constructor de copia lo recibe como `const`.',
    },
    {
      id: 'profunda/real/alturas',
      padre: 'profunda/real',
      nombre: 'Sus alturas',
      categoria: 'implementacion',
      queEs: 'El trozo que pidió al nacer. Aquí sigue el 8,1.',
      porQue: 'Nadie más tiene su dirección.',
      sinElla: 'La copia no tendría de dónde copiar.',
    },
    {
      id: 'profunda/prueba',
      padre: 'profunda',
      nombre: '`prueba`',
      categoria: 'implementacion',
      queEs: 'La copia. Su `n_` es el mismo y su `y_`, otra dirección.',
      porQue: 'Vale lo mismo que el original aunque sus bytes no sean iguales.',
    },
    {
      id: 'profunda/prueba/alturas',
      padre: 'profunda/prueba',
      nombre: 'Las suyas',
      categoria: 'implementacion',
      queEs: 'Otro trozo de 24 bytes, con los mismos tres números hasta que alguien los cambie.',
      porQue: 'Se puede escribir en él y liberarlo sin preguntar a nadie.',
      sinElla: 'La copia volvería a ser superficial.',
      detalle: ['Es lo que cuesta copiar. Pedir memoria y pasar todos los números de un sitio a otro.'],
    },
    {
      id: 'profunda/prueba/alturas/ultima',
      padre: 'profunda/prueba/alturas',
      nombre: 'La que se corrige',
      categoria: 'implementacion',
      queEs: 'Un 99 que solo está aquí.',
      porQue: 'Es lo que se quería, probar sin estropear.',
      ocupa: { regla: 'bytes del trozo', desde: 16, hasta: 23 },
    },
  ],
  relaciones: [
    {
      tipo: 'compite',
      desde: 'superficial',
      hacia: 'profunda',
      explicacion: 'Son las dos maneras de copiar una estela. En las dos se escribe `Estela prueba = real;`.',
    },
    {
      tipo: 'describe',
      desde: 'superficial/real/n',
      hacia: 'superficial/alturas',
      explicacion: 'Dice cuántos números hay detrás de la dirección.',
    },
    {
      tipo: 'apunta',
      desde: 'superficial/real/y',
      hacia: 'superficial/alturas',
      explicacion: 'Aquí están las alturas de `real`.',
    },
    {
      tipo: 'apunta',
      desde: 'superficial/prueba/y',
      hacia: 'superficial/alturas',
      explicacion: 'Y aquí las de `prueba`, que son las mismas.',
    },
    {
      tipo: 'copia',
      desde: 'superficial/real',
      hacia: 'superficial/prueba',
      explicacion: 'Miembro a miembro, el 3 y la dirección.',
    },
    {
      tipo: 'invalida',
      desde: 'superficial/prueba',
      hacia: 'superficial/real/y',
      explicacion: 'Cuando `prueba` muere libera el trozo, y la dirección que guarda `real` ya no sirve.',
    },
    {
      tipo: 'invalida',
      desde: 'superficial/prueba/y',
      hacia: 'superficial/alturas/ultima',
      explicacion: 'Por aquí se escribe el 99 encima del 8,1 que era de `real`.',
    },
    {
      tipo: 'copia',
      desde: 'profunda/real/alturas',
      hacia: 'profunda/prueba/alturas',
      explicacion: 'Número a número, en un trozo recién pedido.',
    },
    {
      tipo: 'posee',
      desde: 'profunda/real',
      hacia: 'profunda/real/alturas',
      explicacion: 'Un dueño para un trozo.',
    },
    {
      tipo: 'posee',
      desde: 'profunda/prueba',
      hacia: 'profunda/prueba/alturas',
      explicacion: 'Y otro para el otro. Cada uno libera el suyo.',
    },
    {
      tipo: 'equivale',
      desde: 'profunda/real',
      hacia: 'profunda/prueba',
      explicacion: 'Recién hecha la copia tienen las mismas alturas, y eso es ser iguales.',
    },
    {
      tipo: 'compite',
      desde: 'superficial/alturas/ultima',
      hacia: 'profunda/prueba/alturas/ultima',
      explicacion: 'El mismo 99, escrito por la misma línea. Arriba lo ven los dos y abajo, uno.',
    },
  ],
  recorridos: [
    {
      id: 'probar-con-la-del-compilador',
      titulo: 'Probar una altura con la copia del compilador',
      pasos: [
        {
          pieza: 'superficial/real',
          texto: '`real` tiene sus tres alturas en un trozo de memoria, y en `y_` guarda dónde empieza.',
        },
        {
          pieza: 'superficial/prueba/y',
          texto:
            'Al copiarla se copian el 3 y la dirección. Ahora hay dos estelas y sigue habiendo un trozo.',
        },
        {
          pieza: 'superficial/alturas/ultima',
          texto: 'Se escribe un 99 en la tercera altura de `prueba`, que es también la tercera de `real`.',
        },
        {
          pieza: 'superficial/alturas',
          texto:
            'Se acaba el bloque de `prueba` y su destructor devuelve el trozo. glibc aprovecha los 16 primeros bytes para sus apuntes, y `real` sigue guardando la dirección.',
        },
        {
          pieza: 'superficial/real/y',
          texto:
            'Muere `real`, y su destructor devuelve la misma dirección. glibc ve que ese trozo ya se lo habían devuelto y para el programa.',
        },
      ],
    },
    {
      id: 'probar-con-una-de-verdad',
      titulo: 'La misma prueba con una copia de verdad',
      pasos: [
        {
          pieza: 'profunda/real',
          texto: 'El principio es el mismo, una estela que tiene sus tres alturas en un trozo.',
        },
        {
          pieza: 'profunda/prueba/alturas',
          texto:
            'El constructor de copia pide otros 24 bytes, que le tocan en …2d0, y pasa a ellos los tres números.',
        },
        {
          pieza: 'profunda/prueba/alturas/ultima',
          texto: 'El 99 se escribe en el trozo nuevo, así que la tercera altura de `real` sigue siendo 8,1.',
        },
        {
          pieza: 'profunda/prueba',
          texto: '`prueba` muere y devuelve su trozo. El de `real` no lo toca, porque no tiene su dirección.',
        },
        {
          pieza: 'profunda/real',
          texto:
            'Cuando muere `real`, devuelve el otro. Se han pedido dos trozos y se han devuelto los dos, una vez cada uno.',
        },
      ],
    },
    {
      id: 'asignar-con-la-del-compilador',
      titulo: 'Asignar con la función del compilador',
      pasos: [
        {
          pieza: 'superficial/prueba',
          texto: 'Esta vez `prueba` ya existe, y tiene sus propias alturas en el trozo de …2d0.',
        },
        {
          pieza: 'superficial/prueba/y',
          texto:
            'Al asignar se escribe …2b0 encima de …2d0. Como nadie más guardaba esa dirección, el segundo trozo se ha perdido.',
        },
        {
          pieza: 'superficial/alturas',
          texto: 'Se acaba el bloque de las dos. Muere primero `prueba`, y devuelve el trozo de `real`.',
        },
        {
          pieza: 'superficial/real/y',
          texto:
            'Muere `real`, devuelve el mismo y el programa se para. El de …2d0 sigue pedido, y ya no hay quien lo devuelva.',
        },
      ],
    },
    {
      id: 'asignar-con-una-de-verdad',
      titulo: 'Asignar copiando antes de soltar',
      pasos: [
        { pieza: 'profunda/prueba', texto: 'Cada una tiene sus alturas, y toca ejecutar `prueba = real;`.' },
        {
          pieza: 'profunda/prueba',
          texto:
            'La función recibe lo de la derecha por valor, así que antes de entrar en ella se hace `otra`, una copia de `real` con su propio trozo.',
        },
        {
          pieza: 'profunda/prueba',
          texto:
            'Dentro, `prueba` y `otra` se cambian la dirección, y no hace falta copiar ninguna altura más.',
        },
        {
          pieza: 'profunda/prueba/alturas',
          texto: 'Al acabar la función muere `otra`, que devuelve las alturas viejas de `prueba`.',
        },
      ],
    },
    {
      id: 'asignarla-a-si-misma',
      titulo: 'Asignarla a sí misma',
      pasos: [
        {
          pieza: 'profunda/real',
          texto:
            'Aquí la asignación está escrita en otro orden y empieza devolviendo lo viejo. A la izquierda y a la derecha está `real`.',
        },
        {
          pieza: 'profunda/real/alturas',
          texto: 'Devuelve sus alturas, que eran también las que tenía que copiar.',
        },
        {
          pieza: 'profunda/real/alturas',
          texto:
            'Pide un trozo, le dan el que acaba de soltar y lo copia encima de sí mismo. El programa sigue como si nada, y dos de las alturas ya no están.',
        },
      ],
    },
    {
      id: 'pasarla-a-una-funcion',
      titulo: 'Pasarla por valor a una función',
      pasos: [
        {
          pieza: 'superficial/real',
          texto: '`mirar` recibe una estela por valor, escribe sus alturas y no cambia ninguna.',
        },
        {
          pieza: 'superficial/prueba',
          texto:
            'Su parámetro, `e`, es una variable más, y nace copiando `real` aunque en la llamada no se vea ningún `=`.',
        },
        {
          pieza: 'superficial/alturas',
          texto:
            '`mirar` acaba, `e` muere y devuelve el trozo. A `real` solo la han mirado, y ha perdido sus dos primeras alturas.',
        },
      ],
    },
    {
      id: 'el-trozo-para-otra',
      titulo: 'Otra estela pide memoria',
      pasos: [
        {
          pieza: 'superficial/real/y',
          texto: '`prueba` ya ha muerto y el trozo está devuelto, pero `real` sigue guardando su dirección.',
        },
        {
          pieza: 'superficial/prueba',
          texto:
            'Nace `otra`, que no tiene nada que ver con ellas, y pide 24 bytes. glibc le da lo último que le han devuelto de ese tamaño.',
        },
        {
          pieza: 'superficial/real',
          texto:
            'Quien lea ahora las alturas de `real` verá las de `otra`, y si escribe un 7 en la primera se lo cambia a las dos.',
        },
        {
          pieza: 'superficial/real/y',
          texto:
            'Muere `otra` y devuelve su trozo. Después muere `real`, devuelve el mismo, y es entonces cuando se para el programa.',
        },
      ],
    },
    {
      id: 'sin-memoria-para-la-copia',
      titulo: 'Copiar cuando no queda memoria',
      pasos: [
        {
          pieza: 'profunda/prueba',
          texto:
            'El constructor de copia ya ha copiado el 3 y va a pedir 24 bytes. `prueba` está a medio hacer.',
        },
        {
          pieza: 'profunda/prueba/alturas',
          texto: 'No los hay. `new` lanza `std::bad_alloc`, y el constructor no llega a acabar.',
        },
        {
          pieza: 'profunda/real',
          texto: '`prueba` no ha llegado a nacer y no hay nada que destruir. A `real` no le ha pasado nada.',
        },
      ],
    },
    {
      id: 'otro-nombre',
      titulo: 'Una referencia en lugar de una copia',
      pasos: [
        {
          pieza: 'superficial/real',
          texto:
            'Con `&` no se hace otra estela. `prueba` es un segundo nombre de la que ya hay, y no se ha copiado ni un byte.',
        },
        {
          pieza: 'superficial/alturas/ultima',
          texto: 'El 99 que se escribe en `prueba` se escribe en `real`, y esta vez es lo que se ha pedido.',
        },
        {
          pieza: 'superficial/real',
          texto:
            'Se acaba el bloque, y con él el segundo nombre. No ha muerto ninguna estela, así que el trozo sigue siendo de `real`.',
        },
      ],
    },
    {
      id: 'con-un-vector',
      titulo: 'Con un vector en lugar del puntero',
      pasos: [
        {
          pieza: 'superficial/real',
          texto:
            'El único miembro es ahora un `std::vector`, y es él quien guarda la dirección de las alturas.',
        },
        {
          pieza: 'superficial/prueba',
          texto:
            'El compilador copia ese miembro como se copian los vectores, y la copia de un vector pide otro trozo y pasa los números.',
        },
        {
          pieza: 'superficial/alturas/ultima',
          texto: 'El 99 se queda en la copia, y en la clase no hay escrita ninguna función que copie.',
        },
        {
          pieza: 'superficial/alturas',
          texto: 'Con cada estela muere su vector, y cada vector devuelve lo suyo.',
        },
      ],
    },
    {
      id: 'copia-prohibida',
      titulo: 'Copiar lo que no se deja',
      pasos: [
        {
          pieza: 'superficial/prueba',
          texto:
            'La clase ha prohibido la copia con `= delete`, y la línea que la pide no compila. Sin programa no hay nada que pueda abortar.',
        },
        {
          pieza: 'superficial/real',
          texto:
            'A una función que solo quiera mirarla se le pasa por referencia, y entonces `e` es un segundo nombre de `real`.',
        },
      ],
    },
    {
      id: 'un-millon-de-alturas',
      titulo: 'Copiar un millón de alturas',
      pasos: [
        {
          pieza: 'profunda/real/alturas',
          texto: 'En las dos mitades `real` tiene ahora un millón de alturas, que ocupan 8 MB.',
        },
        {
          pieza: 'profunda/prueba/alturas',
          texto: 'La copia de verdad pide otros 8 MB y los llena, altura por altura.',
        },
        {
          pieza: 'superficial/prueba/y',
          texto: 'La del compilador escribe 16 bytes, los mismos que cuando las alturas eran tres.',
        },
      ],
    },
    {
      id: 'una-vacia',
      titulo: 'Copiar una estela vacía',
      pasos: [
        {
          pieza: 'profunda/real',
          texto:
            'Una estela sin ninguna altura también ha llamado a `new`, y guarda la dirección de un trozo de 0 bytes.',
        },
        {
          pieza: 'profunda/prueba/alturas',
          texto: 'Su copia pide otro, también de 0 bytes, y le toca otra dirección.',
        },
        {
          pieza: 'profunda/real/alturas',
          texto: 'En ninguno de los dos se podía leer nada, y aun así había que devolverlos.',
        },
      ],
    },
    {
      id: 'mover-en-lugar-de-copiar',
      titulo: 'Mover en lugar de copiar',
      pasos: [
        {
          pieza: 'profunda/real',
          texto:
            '`std::move` avisa de que `real` ya no hace falta, y con eso se elige el constructor de movimiento en lugar del de copia.',
        },
        {
          pieza: 'profunda/prueba',
          texto:
            '`prueba` se queda con el trozo, y a `real` le deja un 0 y un puntero nulo. No se ha pedido memoria ni se ha copiado ninguna altura.',
        },
        {
          pieza: 'profunda/real/alturas',
          texto:
            'Al final mueren las dos, y el trozo lo devuelve `prueba`. `real` suelta un puntero nulo, que es no soltar nada.',
        },
      ],
    },
  ],
};

export default lamina;
