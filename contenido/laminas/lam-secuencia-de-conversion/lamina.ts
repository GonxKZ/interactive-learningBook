import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-secuencia-de-conversion',
  titulo: 'Los pasos de una conversión',
  pregunta: '¿Qué se puede encadenar para llevar un valor a otro tipo, y qué camino gana?',
  omite: [
    'Las conversiones de punteros a miembro.',
    'Las reglas para enlazar referencias, que también cuentan al elegir una función.',
    'Casi todos los desempates entre dos secuencias del mismo rango. Aquí solo está el del `const`.',
  ],
  fuentes: [{ recurso: CPP23, lugar: '§6.7.4, §7.3, §11.4.8 y §12.2.4, pp. 67, 98 a 103, 286 y 348 a 353' }],
  piezas: [
    {
      id: 'estandar',
      padre: null,
      nombre: 'Una secuencia estándar',
      categoria: 'norma',
      queEs: 'Hasta cuatro pasos, en este orden, y cada uno se puede saltar.',
      porQue: 'Con un orden fijo, el compilador sabe enseguida si se puede llegar.',
      termino: 'secuencia-de-conversion',
      cita: { recurso: CPP23, lugar: '§7.3.1, párr. 1' },
    },
    {
      id: 'estandar/categoria',
      padre: 'estandar',
      nombre: '1. Categoría',
      categoria: 'norma',
      queEs: 'Leer una variable, o cambiar un array o una función por un puntero.',
      porQue: 'Una operación necesita un valor, y lo que hay escrito suele ser el nombre de un objeto.',
      cita: { recurso: CPP23, lugar: '§§7.3.2 a 7.3.4' },
    },
    {
      id: 'estandar/valor',
      padre: 'estandar',
      nombre: '2. Valor',
      categoria: 'norma',
      queEs: 'Una promoción o una conversión. Una sola.',
      porQue: 'Es el paso que puede cambiar los bits y perder algo.',
      sinElla: 'Solo se podría pasar un valor donde se pide su tipo exacto.',
      cita: { recurso: CPP23, lugar: '§§7.3.7 a 7.3.13 y 7.3.15' },
    },
    {
      id: 'estandar/excepciones',
      padre: 'estandar',
      nombre: '3. Excepciones',
      categoria: 'norma',
      queEs: 'Quitar un `noexcept` del tipo de un puntero a función.',
      porQue: 'Una función que no lanza sirve donde se admite una que sí.',
      cita: { recurso: CPP23, lugar: '§7.3.14, párr. 1' },
    },
    {
      id: 'estandar/calificacion',
      padre: 'estandar',
      nombre: '4. Calificación',
      categoria: 'norma',
      queEs: 'Añadir `const` o `volatile` a lo que señala un puntero.',
      porQue: 'Prometer más de lo que se pide no hace daño.',
      termino: 'conversion-de-calificacion',
      cita: { recurso: CPP23, lugar: '§7.3.6' },
    },
    {
      id: 'puntero',
      padre: null,
      nombre: '`Animal const* a = perro;`',
      categoria: 'norma',
      queEs: 'Con `perro` de tipo `Perro*`, y `Perro` derivada de `Animal`.',
      porQue: 'Usa los pasos 1, 2 y 4.',
    },
    {
      id: 'puntero/leer',
      padre: 'puntero',
      nombre: 'Leer `perro`',
      categoria: 'norma',
      queEs: 'De la variable a la dirección que guarda.',
      porQue: 'Es el paso 1.',
      cita: { recurso: CPP23, lugar: '§7.3.2' },
    },
    {
      id: 'puntero/base',
      padre: 'puntero',
      nombre: '`Perro*` a `Animal*`',
      categoria: 'norma',
      queEs: 'Una conversión de punteros.',
      porQue: 'Es el paso 2, y el único que puede cambiar la dirección.',
      cita: { recurso: CPP23, lugar: '§7.3.12, párr. 3' },
    },
    {
      id: 'puntero/const',
      padre: 'puntero',
      nombre: '`Animal*` a `Animal const*`',
      categoria: 'norma',
      queEs: 'Se añade el `const`.',
      porQue: 'Es el paso 4.',
      cita: { recurso: CPP23, lugar: '§7.3.6, párr. 3' },
    },
    {
      id: 'letra',
      padre: null,
      nombre: '`double n = letra;`',
      categoria: 'norma',
      queEs: 'Con `letra` de tipo `char`.',
      porQue: 'Usa los pasos 1 y 2.',
    },
    {
      id: 'letra/leer',
      padre: 'letra',
      nombre: 'Leer `letra`',
      categoria: 'norma',
      queEs: 'De la variable al 65 que guarda.',
      porQue: 'Es el paso 1.',
      cita: { recurso: CPP23, lugar: '§7.3.2' },
    },
    {
      id: 'letra/convertir',
      padre: 'letra',
      nombre: '`char` a `double`',
      categoria: 'norma',
      queEs: 'De un entero a un número de coma flotante.',
      porQue: 'Es el paso 2, y va directo. No pasa antes por `int`, porque entonces serían dos.',
      cita: { recurso: CPP23, lugar: '§7.3.11, párr. 2' },
    },
    {
      id: 'propia',
      padre: null,
      nombre: 'Una secuencia con una conversión tuya',
      categoria: 'norma',
      queEs: 'Una estándar, la tuya y otra estándar.',
      porQue: 'Con dos tuyas, el compilador tendría que buscar caminos por todas las clases del programa.',
      termino: 'conversion-definida-por-el-usuario',
      cita: { recurso: CPP23, lugar: '§12.2.4.2.3' },
    },
    {
      id: 'propia/antes',
      padre: 'propia',
      nombre: 'Estándar, antes',
      categoria: 'norma',
      queEs: 'Lleva lo que hay a lo que pide tu función.',
      porQue: 'El `21` pasa a `double` para entrar en `Celsius(double)`.',
    },
    {
      id: 'propia/tuya',
      padre: 'propia',
      nombre: 'La tuya',
      categoria: 'norma',
      queEs: 'Un constructor sin `explicit` o una función `operator T()`.',
      porQue: 'Una como mucho por cada valor.',
      cita: { recurso: CPP23, lugar: '§11.4.8.1, párr. 4' },
    },
    {
      id: 'propia/despues',
      padre: 'propia',
      nombre: 'Estándar, después',
      categoria: 'norma',
      queEs: 'Lleva lo que da tu función a lo que se pide.',
      porQue: 'El `double` que sale de `Celsius` pasa a `float` para entrar en `doble`.',
    },
    {
      id: 'rangos',
      padre: null,
      nombre: 'Cuál gana',
      categoria: 'norma',
      queEs: 'De mejor a peor, cuando hay varias funciones con el mismo nombre.',
      porQue: 'El compilador se queda con la que necesita cambiar menos.',
      capitulo: 'especializar-y-sobrecargar',
      cita: { recurso: CPP23, lugar: '§12.2.4.3, párrs. 2 y 4' },
    },
    {
      id: 'rangos/exacta',
      padre: 'rangos',
      nombre: 'Exacta',
      categoria: 'norma',
      queEs: 'No cambia el valor. Los pasos 1, 3 y 4 cuentan como nada.',
      porQue: '`f(int)` con un `int`.',
      cita: { recurso: CPP23, lugar: '§12.2.4.2.2, tabla 19' },
    },
    {
      id: 'rangos/promocion',
      padre: 'rangos',
      nombre: 'Promoción',
      categoria: 'norma',
      queEs: 'A `int` desde un tipo pequeño, o de `float` a `double`.',
      porQue: '`f(int)` con un `char`.',
      termino: 'promocion-entera',
      cita: { recurso: CPP23, lugar: '§12.2.4.2.2, tabla 19' },
    },
    {
      id: 'rangos/conversion',
      padre: 'rangos',
      nombre: 'Conversión',
      categoria: 'norma',
      queEs: 'Cualquier otro paso 2, pierda o no.',
      porQue: '`f(double)` con un `int`, y también `f(bool)` con un puntero.',
      cita: { recurso: CPP23, lugar: '§12.2.4.2.2, tabla 19' },
    },
    {
      id: 'rangos/usuario',
      padre: 'rangos',
      nombre: 'Definida por el usuario',
      categoria: 'norma',
      queEs: 'Si hace falta una tuya, o una de la biblioteca.',
      porQue: '`f(std::string)` con un texto entre comillas.',
      cita: { recurso: CPP23, lugar: '§12.2.4.3, párr. 2' },
    },
    {
      id: 'rangos/puntos',
      padre: 'rangos',
      nombre: 'Puntos suspensivos',
      categoria: 'norma',
      queEs: 'Una función `f(...)`, que acepta lo que sea.',
      porQue: 'Es la última, por detrás de todas.',
      cita: { recurso: CPP23, lugar: '§12.2.4.2.4' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'estandar/categoria',
      hacia: 'estandar/valor',
      explicacion: 'Primero hay que tener un valor.',
    },
    {
      tipo: 'precede',
      desde: 'estandar/valor',
      hacia: 'estandar/excepciones',
      explicacion: 'Va detrás si las dos hacen falta.',
    },
    {
      tipo: 'precede',
      desde: 'estandar/excepciones',
      hacia: 'estandar/calificacion',
      explicacion: 'La calificación es siempre la última.',
    },
    {
      tipo: 'precede',
      desde: 'puntero/leer',
      hacia: 'puntero/base',
      explicacion: 'Se lee la dirección y después se cambia de clase.',
    },
    {
      tipo: 'precede',
      desde: 'puntero/base',
      hacia: 'puntero/const',
      explicacion: 'El `const` se añade al final.',
    },
    { tipo: 'equivale', desde: 'puntero/leer', hacia: 'estandar/categoria', explicacion: 'Es el paso 1.' },
    { tipo: 'equivale', desde: 'puntero/base', hacia: 'estandar/valor', explicacion: 'Es el paso 2.' },
    {
      tipo: 'equivale',
      desde: 'puntero/const',
      hacia: 'estandar/calificacion',
      explicacion: 'Es el paso 4.',
    },
    {
      tipo: 'precede',
      desde: 'letra/leer',
      hacia: 'letra/convertir',
      explicacion: 'Se lee la letra y después se convierte.',
    },
    { tipo: 'equivale', desde: 'letra/leer', hacia: 'estandar/categoria', explicacion: 'Es el paso 1.' },
    { tipo: 'equivale', desde: 'letra/convertir', hacia: 'estandar/valor', explicacion: 'Es el paso 2.' },
    { tipo: 'precede', desde: 'propia/antes', hacia: 'propia/tuya', explicacion: 'Prepara el argumento.' },
    { tipo: 'precede', desde: 'propia/tuya', hacia: 'propia/despues', explicacion: 'Remata el resultado.' },
    { tipo: 'compite', desde: 'rangos/exacta', hacia: 'rangos/promocion', explicacion: 'Gana la exacta.' },
    {
      tipo: 'compite',
      desde: 'rangos/promocion',
      hacia: 'rangos/conversion',
      explicacion: 'Gana la promoción.',
    },
    {
      tipo: 'compite',
      desde: 'rangos/conversion',
      hacia: 'rangos/usuario',
      explicacion: 'Gana la conversión, aunque pierda información.',
    },
    { tipo: 'compite', desde: 'rangos/usuario', hacia: 'rangos/puntos', explicacion: 'Gana la tuya.' },
    {
      tipo: 'alimenta',
      desde: 'estandar',
      hacia: 'rangos',
      explicacion: 'Se clasifica por el peor de sus pasos.',
    },
    {
      tipo: 'alimenta',
      desde: 'propia',
      hacia: 'rangos',
      explicacion: 'Va siempre por detrás de una estándar.',
    },
  ],
  recorridos: [
    {
      id: 'un-puntero',
      titulo: 'De un `Perro*` a un `Animal const*`',
      pasos: [
        { pieza: 'puntero/leer', texto: 'Se lee la variable `perro`, que guarda la dirección 0x1000.' },
        {
          pieza: 'puntero/base',
          texto:
            'Se pasa a la clase base, y como `Animal` está al principio de un `Perro` la dirección no cambia.',
        },
        { pieza: 'puntero/const', texto: 'Se añade el `const`, y la dirección sigue siendo la misma.' },
        {
          pieza: 'estandar/excepciones',
          texto: 'Han sido los pasos 1, 2 y 4. En el 3 no había nada que hacer.',
        },
      ],
    },
    {
      id: 'la-segunda-base',
      titulo: 'De un `Nave*` a un `Motor*`',
      pasos: [
        {
          pieza: 'puntero/leer',
          texto: 'Una `Nave` empieza en 0x1000, con un casco de 4 bytes y el motor justo detrás.',
        },
        { pieza: 'puntero/base', texto: 'Para señalar al motor hay que sumar esos 4 bytes, y sale 0x1004.' },
      ],
    },
    {
      id: 'un-puntero-nulo',
      titulo: 'Lo mismo, con un puntero nulo',
      pasos: [
        { pieza: 'puntero/leer', texto: 'Ahora la variable no señala a ninguna nave, y se lee un 0.' },
        {
          pieza: 'puntero/base',
          texto: 'No se suma nada, porque de un puntero nulo tiene que salir otro nulo.',
        },
      ],
    },
    {
      id: 'quitar-un-const',
      titulo: 'De un `Animal const*` a un `Animal*`',
      pasos: [
        { pieza: 'puntero/leer', texto: 'Se lee la variable, y lo que sale es un `Animal const*`.' },
        {
          pieza: 'puntero/const',
          texto: 'El paso 4 añade y no quita. Como ningún otro sabe hacerlo, la línea no compila.',
        },
      ],
    },
    {
      id: 'una-funcion',
      titulo: 'Una función `noexcept` en un puntero corriente',
      pasos: [
        {
          pieza: 'estandar/categoria',
          texto: 'El nombre de la función se cambia por un puntero a ella, que todavía lleva su `noexcept`.',
        },
        {
          pieza: 'estandar/excepciones',
          texto: 'Se le quita el `noexcept`, que es el único trabajo del paso 3.',
        },
      ],
    },
    {
      id: 'una-letra',
      titulo: 'De un `char` a un `double`',
      pasos: [
        { pieza: 'letra/leer', texto: 'Se lee la variable y sale un 65, que es como se guarda una `A`.' },
        { pieza: 'letra/convertir', texto: 'De `char` a `double` de un salto, y el 65 pasa a ser un 65.0.' },
        {
          pieza: 'letra/convertir',
          texto: 'Con dos pasos ha bastado, porque en el 3 y en el 4 no había nada que hacer.',
        },
      ],
    },
    {
      id: 'un-tres-con-nueve',
      titulo: '`int n = 3.9;`',
      pasos: [
        {
          pieza: 'letra/leer',
          texto: 'Un `3.9` escrito ya es un valor, así que no hay ninguna variable que leer.',
        },
        {
          pieza: 'letra/convertir',
          texto: 'Se cortan los decimales y queda un 3, aunque el 4 esté más cerca.',
        },
      ],
    },
    {
      id: 'trescientos-en-un-byte',
      titulo: 'Un 300 en un solo byte',
      pasos: [
        { pieza: 'letra/leer', texto: 'La variable es un `int`, y guarda un 300.' },
        {
          pieza: 'letra/convertir',
          texto: 'Un `std::uint8_t` llega hasta 255, así que se le quitan 256 y queda un 44.',
        },
      ],
    },
    {
      id: 'un-float-justo',
      titulo: 'Un entero que no se puede escribir en un `float`',
      pasos: [
        { pieza: 'letra/leer', texto: 'La variable guarda un 16 777 217, que es 2²⁴ + 1.' },
        {
          pieza: 'letra/convertir',
          texto:
            'Hacen falta 25 bits y un `float` tiene 24 para las cifras, así que sale el número de al lado.',
        },
      ],
    },
    {
      id: 'un-bool',
      titulo: '`bool b = 0.4;`',
      pasos: [
        { pieza: 'letra/leer', texto: 'También el `0.4` es ya un valor, y no hay nada que leer.' },
        {
          pieza: 'letra/convertir',
          texto: 'Con un `bool` no se corta nada. Se mira si es distinto de cero, y como lo es sale `true`.',
        },
      ],
    },
    {
      id: 'un-numero',
      titulo: 'De un entero a una clase tuya',
      pasos: [
        {
          pieza: 'propia/antes',
          texto: 'En `Celsius t = 21;` tu constructor pide un `double`, así que el 21 pasa a ser un 21.0.',
        },
        { pieza: 'propia/tuya', texto: 'Entra `Celsius(double)` y sale un `Celsius`.' },
        { pieza: 'propia/despues', texto: 'Era lo que se pedía, y aquí ya no hace falta nada.' },
      ],
    },
    {
      id: 'de-vuelta',
      titulo: 'De tu clase a un `float`',
      pasos: [
        {
          pieza: 'propia/antes',
          texto: 'En `doble(t)` lo que hay es un `Celsius`, y tu función lo quiere tal cual.',
        },
        { pieza: 'propia/tuya', texto: 'Se llama a `operator double`, que da un 21.0.' },
        { pieza: 'propia/despues', texto: '`doble` pide un `float`, y el `double` pasa a `float`.' },
      ],
    },
    {
      id: 'dos-tuyas',
      titulo: '`saludar("Carla")`, que necesitaría dos',
      pasos: [
        { pieza: 'propia/antes', texto: 'El texto es un array de `char`, y pasa a ser un puntero.' },
        {
          pieza: 'propia/tuya',
          texto: 'Un constructor hace con él un `std::string`, y con eso se gasta la única que se admite.',
        },
        {
          pieza: 'propia/despues',
          texto:
            '`saludar` pide un `Nombre`, y para eso haría falta otro constructor que ya no cabe. No compila.',
        },
      ],
    },
    {
      id: 'con-explicit',
      titulo: '`Celsius t = 21;` con un constructor `explicit`',
      pasos: [
        { pieza: 'propia/antes', texto: 'El 21 podría pasar a 21.0, como antes.' },
        {
          pieza: 'propia/tuya',
          texto: 'El constructor existe, pero `explicit` prohíbe usarlo si no lo has escrito. No compila.',
        },
      ],
    },
    {
      id: 'una-exacta',
      titulo: '`f(dia)` con un `int`, entre `f(int)` y `f(double)`',
      pasos: [
        {
          pieza: 'rangos/exacta',
          texto: 'Para `f(int)` basta con leer la variable, y como leer no cuenta es exacta.',
        },
        { pieza: 'rangos/conversion', texto: 'Para `f(double)` hay que convertir el 7 en un 7.0.' },
        { pieza: 'rangos/exacta', texto: 'Gana la del peldaño más alto, y `f` recibe el 7 como estaba.' },
      ],
    },
    {
      id: 'gana-la-promocion',
      titulo: '`f(letra)` con un `char`, entre las mismas dos',
      pasos: [
        {
          pieza: 'rangos/promocion',
          texto: 'Para `f(int)`, el 65 pasa de `char` a `int`, que es una promoción.',
        },
        {
          pieza: 'rangos/conversion',
          texto: 'Para `f(double)` tendría que pasar a 65.0, que es una conversión.',
        },
        { pieza: 'rangos/promocion', texto: 'Gana la promoción, y `f` recibe un 65.' },
      ],
    },
    {
      id: 'un-empate',
      titulo: '`f(largo)` con un `long`, entre las mismas dos',
      pasos: [
        { pieza: 'rangos/conversion', texto: 'De `long` a `int` hay una conversión, aunque el 7 quepa.' },
        { pieza: 'rangos/conversion', texto: 'De `long` a `double`, otra.' },
        {
          pieza: 'rangos/conversion',
          texto: 'Están en el mismo peldaño, así que no gana ninguna y la llamada no compila.',
        },
      ],
    },
    {
      id: 'dos-exactas',
      titulo: '`f(p)` con un `int*`, entre `f(int*)` y `f(int const*)`',
      pasos: [
        { pieza: 'rangos/exacta', texto: 'Para `f(int*)` basta con leer `p`, y es exacta.' },
        {
          pieza: 'puntero/const',
          texto:
            'Para `f(int const*)` hay que añadir un `const`, y como eso no baja de peldaño también es exacta.',
        },
        {
          pieza: 'rangos/exacta',
          texto:
            'Son dos en el mismo peldaño, y aun así gana `f(int*)`, porque la otra hace lo mismo y algo más.',
        },
      ],
    },
    {
      id: 'const-o-volatile',
      titulo: '`f(p)` con el mismo puntero, entre `f(int const*)` y `f(int volatile*)`',
      pasos: [
        { pieza: 'puntero/const', texto: 'Para la primera se añade un `const`, y es exacta.' },
        { pieza: 'puntero/const', texto: 'Para la segunda se añade un `volatile`, y también lo es.' },
        {
          pieza: 'rangos/exacta',
          texto: 'Cada una hace algo que la otra no hace, así que no gana ninguna y no compila.',
        },
      ],
    },
    {
      id: 'un-texto',
      titulo: '`anotar("comprar pan")`, con un `bool` o con un `std::string`',
      pasos: [
        { pieza: 'estandar/categoria', texto: 'El texto es un array de `char`, y pasa a ser un puntero.' },
        {
          pieza: 'rangos/conversion',
          texto: 'De un puntero a un `bool` se llega con el paso 2, y como no es nulo sale `true`.',
        },
        {
          pieza: 'rangos/usuario',
          texto: 'A `std::string` se llega con un constructor, un peldaño más abajo.',
        },
        {
          pieza: 'rangos/conversion',
          texto: 'Gana la estándar, así que se llama a la del `bool` y del texto no queda nada.',
        },
      ],
    },
    {
      id: 'solo-los-puntos',
      titulo: '`f("hola")`, entre `f(int)` y `f(...)`',
      pasos: [
        {
          pieza: 'rangos/conversion',
          texto: 'De un puntero no se llega solo a un `int`, así que esa no sirve.',
        },
        {
          pieza: 'rangos/puntos',
          texto: 'Queda `f(...)`, que acepta lo que le den, y gana por ser la única.',
        },
      ],
    },
  ],
};

export default lamina;
