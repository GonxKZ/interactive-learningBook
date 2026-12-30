import type { Lamina } from '#dominio/anatomia/lamina.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const C23 = '04-especificacion-2024-wg14-c23-n3220';

const lamina: Lamina = {
  id: 'lam-c-y-cpp-se-solapan',
  titulo: 'Dónde se tocan C y C++',
  pregunta: '¿En cuál de los dos lenguajes vale este programa, y significa lo mismo?',
  omite: [
    'La mayor parte de las diferencias. El anexo C de la norma de C++ apunta 34.',
    'Las clases, las plantillas y las excepciones, que son solo de C++ y nadie confunde con C.',
    'Las ediciones anteriores a C23 y a C++23, salvo donde se dice.',
  ],
  fuentes: [
    {
      recurso: N4950,
      lugar:
        '§6.3, §6.9.3.1, §7.6.1.9, §8.7.4, §9.2.8, §9.4.5, §9.7.1, §9.11, §12.2.4.1, §15.11, §28.7.2 y §C.6',
    },
    {
      recurso: C23,
      lugar:
        '§5.1.2.3.4, §6.2.2, §6.2.3, §6.3.2.3, §6.4.4.5, §6.5.2.1, §6.5.10, §6.6, §6.7, §6.9.2, §6.10.10, §7.12.7.3, §7.24.6.1 y §M.2',
    },
    { recurso: '07-paper-2002-stroustrup-sibling-rivalry', lugar: 'pp. 5 a 12' },
    {
      recurso: '04-especificacion-2003-wg14-c99-rationale',
      lugar: '§6.3.2.3, §6.7.3.1, §6.7.4, §6.7.5.2 y §6.7.8',
    },
    { recurso: '07-spec-2018-wg14-c17-n2310', lugar: '§6.10.8.3 y §6.11.6' },
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'pp. 10 y 12' },
  ],
  piezas: [
    {
      id: 'solo-c',
      padre: null,
      nombre: 'Solo en C',
      categoria: 'ilustracion',
      queEs: 'Programas correctos en C que la norma de C++ no admite.',
      porQue: 'C++ comprueba más y ha dicho que no a algunas cosas de C99.',
      cita: { recurso: N4950, lugar: '§C.6' },
    },
    {
      id: 'solo-c/malloc',
      padre: 'solo-c',
      nombre: '`int *p = malloc(8);`',
      categoria: 'norma',
      queEs: 'Un `void*` que se convierte solo en otro puntero.',
      porQue: 'C++ no se fía de una dirección que no dice de qué es.',
      sinElla: 'En C haría falta un molde en cada llamada a `malloc`.',
      cita: { recurso: N4950, lugar: '§C.6.4, párr. 1' },
    },
    {
      id: 'solo-c/color',
      padre: 'solo-c',
      nombre: '`enum color c = 5;`',
      categoria: 'norma',
      queEs: 'Un entero cualquiera metido en una enumeración.',
      porQue: 'En C++ una enumeración es un tipo aparte.',
      cita: { recurso: N4950, lugar: '§C.6.6, párr. 11' },
    },
    {
      id: 'solo-c/orden',
      padre: 'solo-c',
      nombre: '`{.y = 2, .x = 1}`',
      categoria: 'norma',
      queEs: 'Los miembros de una `struct` dados en otro orden.',
      porQue: 'En C++ se crean en el orden en que están declarados, y hay que escribirlos así.',
      cita: { recurso: N4950, lugar: '§C.6.6, párr. 9' },
    },
    {
      id: 'solo-c/restrict',
      padre: 'solo-c',
      nombre: '`int *restrict p`',
      categoria: 'norma',
      queEs: 'La promesa de que nadie más va a tocar lo que señala `p`.',
      porQue: 'El compilador se ahorra lecturas. C++ no la ha adoptado.',
      cita: { recurso: C23, lugar: '§6.7.4.2' },
    },
    {
      id: 'solo-c/variable',
      padre: 'solo-c',
      nombre: '`int fila[n];`',
      categoria: 'norma',
      queEs: 'Un array cuyo tamaño se decide al llegar a esa línea.',
      porQue: 'Hacía falta para calcular en C. C++ ya tenía `std::vector`.',
      cita: { recurso: C23, lugar: '§6.7.7.3, párr. 5' },
    },
    {
      id: 'solo-cpp',
      padre: null,
      nombre: 'Solo en C++',
      categoria: 'ilustracion',
      queEs: 'Programas correctos en C++ que la norma de C no admite.',
      porQue: 'Son líneas que parecen de C, y al que viene de C++ se le escapan en un archivo `.c`.',
      cita: { recurso: N4950, lugar: '§C.6' },
    },
    {
      id: 'solo-cpp/punto',
      padre: 'solo-cpp',
      nombre: '`punto p;`',
      categoria: 'norma',
      queEs: 'Una `struct punto` usada sin la palabra `struct`.',
      porQue: 'En C, el nombre a secas no es de ningún tipo.',
      cita: { recurso: C23, lugar: '§6.2.3, párr. 1' },
    },
    {
      id: 'solo-cpp/dos',
      padre: 'solo-cpp',
      nombre: '`int f(int); double f(double);`',
      categoria: 'norma',
      queEs: 'Dos funciones con el mismo nombre.',
      porQue: 'C++ elige por el tipo de lo que le das. En C un nombre es de una sola función.',
      sinElla: 'Haría falta un nombre para cada tipo, como `abs`, `labs` y `fabs` en C.',
      cita: { recurso: N4950, lugar: '§12.2.4.1, párr. 3' },
      capitulo: 'especializar-y-sobrecargar',
    },
    {
      id: 'solo-cpp/const',
      padre: 'solo-cpp',
      nombre: '`const int N = 4; int t[N];`',
      categoria: 'norma',
      queEs: 'Una constante usada como tamaño de un array que está fuera de las funciones.',
      porQue: 'Para C sigue siendo una variable, aunque no se pueda cambiar.',
      sinElla: 'En C hay que escribir `#define` o, desde C23, `constexpr`.',
      cita: { recurso: C23, lugar: '§6.6, párr. 8' },
    },
    {
      id: 'comun',
      padre: null,
      nombre: 'Igual en los dos',
      categoria: 'ilustracion',
      queEs: 'Compila en C y en C++ y, fuera del tablero oscuro, hace lo mismo.',
      porQue: 'Aquí tienen que caber las cabeceras que leen los dos lenguajes.',
      sinElla: 'No se podría usar una biblioteca de C desde C++ sin traducirla.',
    },
    {
      id: 'comun/molde',
      padre: 'comun',
      nombre: '`int *p = (int *)malloc(8);`',
      categoria: 'norma',
      queEs: 'La conversión, escrita.',
      porQue: 'C la admite y C++ la exige.',
      cita: { recurso: N4950, lugar: '§C.6.4, párr. 1' },
    },
    {
      id: 'comun/cabecera',
      padre: 'comun',
      nombre: '`#ifdef __cplusplus`',
      categoria: 'norma',
      queEs: 'Una línea de la cabecera que solo ve C++, para que busque las funciones por su nombre de C.',
      porQue: 'C++ mete los tipos en el nombre de cada función, y C no.',
      sinElla: 'El enlazador no encontraría las funciones de una biblioteca de C.',
      cita: { recurso: N4950, lugar: '§9.11, párrs. 1 a 3' },
    },
    {
      id: 'comun/typedef',
      padre: 'comun',
      nombre: '`typedef struct punto {…} punto;`',
      categoria: 'norma',
      queEs: 'El mismo nombre para la `struct` y para un alias.',
      porQue: 'Así `punto` a secas vale también en C.',
      cita: { recurso: N4950, lugar: '§C.6.6, párr. 3' },
    },
    {
      id: 'comun/constexpr',
      padre: 'comun',
      nombre: '`constexpr int N = 4;`',
      categoria: 'norma',
      queEs: 'Una constante que vale como tamaño, en C desde C23.',
      porQue: 'C cogió la palabra de C++, y solo para los objetos.',
      cita: { recurso: C23, lugar: '§6.7.2' },
    },
    {
      id: 'comun/vacio',
      padre: 'comun',
      nombre: '`int f();`',
      categoria: 'norma',
      queEs: 'Una función que no recibe nada. En C, solo desde C23.',
      porQue: 'Antes quería decir que no se sabía qué recibía.',
      cita: { recurso: C23, lugar: '§6.7.7.4, párr. 13' },
    },
    {
      id: 'distinto',
      padre: null,
      nombre: 'Distinto en cada uno',
      categoria: 'ilustracion',
      queEs: 'Compila en los dos y no hace lo mismo.',
      porQue: 'Cada norma lo entiende a su manera, y el compilador casi nunca avisa.',
      cita: { recurso: N4950, lugar: '§C.6' },
    },
    {
      id: 'distinto/letra',
      padre: 'distinto',
      nombre: "`sizeof('a')`",
      categoria: 'norma',
      queEs: 'Lo que ocupa una letra. 4 en C y 1 en C++.',
      porQue: 'C++ necesita que una letra sea un `char` para elegir bien entre funciones.',
      cita: { recurso: N4950, lugar: '§C.6.2, párr. 2' },
    },
    {
      id: 'distinto/mesa',
      padre: 'distinto',
      nombre: 'Una `struct` que se llama como un array',
      categoria: 'norma',
      queEs: 'En C, el nombre a secas es el array. En C++, la `struct` lo tapa.',
      porQue: 'C guarda en otra lista los nombres que van detrás de `struct`.',
      cita: { recurso: N4950, lugar: '§C.6.7, párr. 1' },
    },
    {
      id: 'distinto/abs',
      padre: 'distinto',
      nombre: '`abs(-2.5)`',
      categoria: 'norma',
      queEs: 'El valor absoluto de −2,5. Da 2 en C y 2,5 en C++.',
      porQue: 'C solo tiene uno con ese nombre, y es para enteros.',
      cita: { recurso: C23, lugar: '§7.24.6.1' },
    },
    {
      id: 'distinto/const',
      padre: 'distinto',
      nombre: '`const` fuera de las funciones',
      categoria: 'norma',
      queEs: 'En C se ve desde todo el programa. En C++, solo desde su archivo.',
      porQue: 'C++ quería que las constantes se pudieran poner en una cabecera.',
      cita: { recurso: N4950, lugar: '§C.6.3, párr. 3' },
    },
    {
      id: 'distinto/return',
      padre: 'distinto',
      nombre: 'Llegar al final sin `return`',
      categoria: 'norma',
      queEs: 'Una función que dice que devuelve un `int` y se acaba sin devolver nada.',
      porQue: 'C lo admite porque al principio no tenía `void`.',
      cita: { recurso: N4950, lugar: '§8.7.4, párr. 4' },
    },
    {
      id: 'distinto/inline',
      padre: 'distinto',
      nombre: '`inline` en una cabecera',
      categoria: 'norma',
      queEs: 'Una función corta que el compilador puede copiar donde se usa.',
      porQue: 'C++ deja una de verdad en cada archivo, y C no deja ninguna si no se lo dices.',
      cita: { recurso: C23, lugar: '§6.7.5, párr. 7' },
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'solo-c/malloc',
      hacia: 'comun/molde',
      explicacion: 'Con el molde escrito pasa a valer en los dos.',
    },
    {
      tipo: 'transforma',
      desde: 'solo-cpp/punto',
      hacia: 'comun/typedef',
      explicacion: 'Con un alias que se llame igual, C también lo entiende.',
    },
    {
      tipo: 'transforma',
      desde: 'solo-cpp/const',
      hacia: 'comun/constexpr',
      explicacion: 'Con esta palabra vale en los dos desde C23.',
    },
    {
      tipo: 'compite',
      desde: 'solo-cpp/dos',
      hacia: 'solo-c/color',
      explicacion:
        'Como C++ distingue el `enum` del `int`, puede haber una función para cada uno. C los mezcla.',
    },
    {
      tipo: 'traduce',
      desde: 'comun/cabecera',
      hacia: 'solo-cpp/dos',
      explicacion:
        'Para que pueda haber dos con el mismo nombre, C++ les mete los tipos. Esta línea le pide que no lo haga.',
    },
    {
      tipo: 'protege',
      desde: 'comun/cabecera',
      hacia: 'comun',
      explicacion: 'Sin ella, la cabecera compila en los dos y el programa no se puede juntar.',
    },
    {
      tipo: 'compite',
      desde: 'distinto/const',
      hacia: 'comun/constexpr',
      explicacion: 'En una cabecera, una `const` choca consigo misma en C. Una `constexpr` no.',
    },
    {
      tipo: 'precede',
      desde: 'comun/vacio',
      hacia: 'comun/constexpr',
      explicacion: 'Las dos llegaron a esta zona con C23.',
    },
    {
      tipo: 'compite',
      desde: 'solo-c/orden',
      hacia: 'comun',
      explicacion: 'Escritos en su orden valen en los dos, desde C++20.',
    },
    {
      tipo: 'compite',
      desde: 'solo-c/restrict',
      hacia: 'solo-c/variable',
      explicacion:
        'Las dos llegaron con C99 y la norma de C++ no tiene ninguna. A `restrict` la rechazan GCC y Clang, y el array se cuela en GCC.',
    },
    {
      tipo: 'alimenta',
      desde: 'distinto/letra',
      hacia: 'solo-cpp/dos',
      explicacion:
        'Una letra es un `char` para que C++ elija la función de las letras y no la de los números.',
    },
    {
      tipo: 'compite',
      desde: 'distinto/mesa',
      hacia: 'solo-cpp/punto',
      explicacion: 'Salen de la misma regla. En C++, el nombre de una `struct` es un nombre como los demás.',
    },
    {
      tipo: 'necesita',
      desde: 'distinto/abs',
      hacia: 'solo-cpp/dos',
      explicacion: 'En C++ hay un `abs` para cada tipo de número, y todos se llaman igual.',
    },
    {
      tipo: 'alimenta',
      desde: 'distinto/return',
      hacia: 'distinto',
      explicacion:
        'Los demás dan otro número. Este puede acabar ejecutando una función a la que nadie llama.',
    },
    {
      tipo: 'compite',
      desde: 'distinto/inline',
      hacia: 'distinto/const',
      explicacion:
        'Las dos se ponen en cabeceras. C++ quita las funciones repetidas y esconde las constantes, y C no hace ninguna de las dos cosas.',
    },
  ],
  recorridos: [
    {
      id: 'las-cuatro-zonas',
      titulo: 'Las cuatro zonas',
      pasos: [
        {
          pieza: 'comun',
          texto:
            'Lo de en medio pisa las dos chapas, así que compila en C y en C++. Fuera del tablero oscuro hace además lo mismo.',
        },
        {
          pieza: 'solo-c/malloc',
          texto:
            '`malloc` sin molde solo pisa el cobre. Al ir a pasar, el compilador de C++ contesta que no convierte un `void*` en un `int*`.',
        },
        {
          pieza: 'solo-cpp/punto',
          texto: '`punto p;` es de C++, y aquí quien no la entiende es C, que no conoce ningún tipo `punto`.',
        },
        {
          pieza: 'distinto/letra',
          texto:
            "`sizeof('a')` vale en los dos, y da 4 en uno y 1 en el otro. De esto no avisan ni GCC ni Clang.",
        },
      ],
    },
    {
      id: 'llevar-a-lo-comun',
      titulo: 'Tres líneas que pasan a valer en los dos',
      pasos: [
        {
          pieza: 'solo-c/malloc',
          texto: 'C++ no acepta esta petición de memoria, porque `malloc` no dice de qué es lo que da.',
        },
        { pieza: 'comun/molde', texto: 'Se escribe el tipo delante y ya vale en los dos.' },
        { pieza: 'solo-cpp/punto', texto: 'A C le falta la palabra `struct`.' },
        {
          pieza: 'comun/typedef',
          texto: 'Con un alias que se llame igual que la `struct` se la puede ahorrar.',
        },
        {
          pieza: 'solo-cpp/const',
          texto: 'Una `const` no le sirve a C como tamaño de un array que está fuera de las funciones.',
        },
        { pieza: 'comun/constexpr', texto: 'Con `constexpr` sí, desde C23.' },
      ],
    },
    {
      id: 'lo-que-movio-c23',
      titulo: 'Lo que C23 trajo a la zona común',
      pasos: [
        {
          pieza: 'comun/vacio',
          texto:
            'Hasta C17, `int f();` era del tablero oscuro. En C++ decía que no recibe nada, y en C, que no se sabe.',
        },
        {
          pieza: 'comun/vacio',
          texto: 'C23 le da en C el sentido que ya tenía en C++, y pasa a la zona común.',
        },
        {
          pieza: 'comun/constexpr',
          texto:
            '`constexpr` solo la entendía C++. Ahora vale también en C para los objetos, y se viene detrás.',
        },
        {
          pieza: 'solo-c/color',
          texto:
            'Lo demás no se ha movido. Un `enum` de C sigue admitiendo un 5, y C++ sigue sin dejarlo pasar.',
        },
      ],
    },
    {
      id: 'cuatro-bytes',
      titulo: 'Un cero que borra cuatro bytes',
      pasos: [
        {
          pieza: 'solo-c/malloc',
          texto:
            '`apagar` recibe una dirección sin tipo y la guarda en un `int*`. C compila y se calla, y C++ se para en ese renglón.',
        },
        {
          pieza: 'solo-c/malloc',
          texto:
            'Le damos la dirección de `marca`, un `char` que vale 7. En los tres bytes de detrás hay un 1, un 2 y un 3, que son de otros.',
        },
        {
          pieza: 'solo-c/malloc',
          texto:
            'Un `int` ocupa cuatro bytes, y el cero se escribe en los cuatro. `a`, `b` y `c` se han borrado.',
        },
        {
          pieza: 'comun/molde',
          texto: 'Con el molde también compila C++, y borra los mismos tres bytes que C.',
        },
      ],
    },
    {
      id: 'un-seis',
      titulo: 'Un 5 y un 300 metidos en un color',
      pasos: [
        {
          pieza: 'solo-c/color',
          texto:
            'Los colores son el 0, el 1 y el 2. En C, `c` se queda con un 5. C++ no convierte un entero en un color si no se lo pides.',
        },
        {
          pieza: 'solo-c/color',
          texto: 'Al sumarle uno, C suma enteros y sale un 6. En C++ no hay ningún `++` para los colores.',
        },
        {
          pieza: 'solo-c/color',
          texto:
            'En C++ se suma y se convierte a mano, y el verde pasa a ser azul. C no conoce esa manera de escribirlo.',
        },
        {
          pieza: 'solo-c/color',
          texto:
            'Aquí un color ocupa un byte en los dos. En binario, el 300 tiene nueve cifras, la primera no cabe y lo que queda es un 44.',
        },
      ],
    },
    {
      id: 'escrito-al-reves',
      titulo: 'Dos funciones que dicen cuándo las llaman',
      pasos: [
        {
          pieza: 'solo-c/orden',
          texto:
            '`dos` está escrita delante, y GCC llama antes a `uno`. En C puede hacerlo en el orden que quiera. C++ no acepta los miembros desordenados.',
        },
        {
          pieza: 'solo-c/orden',
          texto: 'Con `x` delante compila en los dos, y C++ promete además que a `uno` la llama primero.',
        },
        {
          pieza: 'solo-c/orden',
          texto:
            'En C++, cada `Cosa` puede hacer algo al nacer y al morir. `x` nace la primera y muere la última.',
        },
      ],
    },
    {
      id: 'la-promesa',
      titulo: 'Dos punteros a la misma variable',
      pasos: [
        {
          pieza: 'solo-c/restrict',
          texto:
            '`p` va a `a` y `q` va a `b`. Nadie más toca lo que señala `p`, así que la promesa se cumple y sale un 1. C++ no conoce la palabra.',
        },
        {
          pieza: 'solo-c/restrict',
          texto:
            'Ahora los dos van a `a`, y la promesa es mentira. Sin optimizar se vuelve a leer `*p`, y sale el 2 que se escribió por `q`.',
        },
        {
          pieza: 'solo-c/restrict',
          texto: 'Con `-O2`, GCC se fía de ti y no vuelve a leer. Devuelve un 1, y en `a` hay un 2.',
        },
        {
          pieza: 'solo-c/restrict',
          texto: 'G++ tiene la misma promesa con otro nombre, `__restrict`, y al romperla ocurre lo mismo.',
        },
      ],
    },
    {
      id: 'tres-millones',
      titulo: 'Un array cada vez más grande en la pila',
      pasos: [
        {
          pieza: 'solo-c/variable',
          texto:
            '`fila` se crea en la pila al llegar a esa línea, y con un 3 gasta 12 bytes. C++ no deja que el tamaño esté en una variable.',
        },
        {
          pieza: 'solo-c/variable',
          texto: 'Con dos millones gasta ocho millones de bytes, y la pila se queda casi llena.',
        },
        {
          pieza: 'solo-c/variable',
          texto:
            'Con tres millones le faltan más de tres millones y medio de bytes, y el programa muere en `int fila[n];`, antes de guardar nada.',
        },
        {
          pieza: 'solo-c/variable',
          texto:
            '`std::vector` pide los doce millones en otra parte, y en la pila deja solo 24 bytes, los que le hacen falta para encontrarlos.',
        },
      ],
    },
    {
      id: 'dos-listas',
      titulo: 'Los nombres de C van en dos listas',
      pasos: [
        {
          pieza: 'solo-cpp/punto',
          texto:
            'C apunta `punto` en la lista de lo que va detrás de `struct`. Cuando lo lee a secas mira en la otra, y no está. C++ tiene una sola.',
        },
        {
          pieza: 'distinto/mesa',
          texto:
            'Aquí hay un array `mesa` y una `struct mesa`. En C, el nombre a secas es el array, de 396 bytes. En C++ la de dentro tapa a la de fuera, y son 4.',
        },
        {
          pieza: 'comun/typedef',
          texto: 'El `typedef` apunta el nombre también en la segunda lista, y C ya entiende `punto p;`.',
        },
        {
          pieza: 'comun/typedef',
          texto:
            'Dentro de las llaves todavía no está apuntado, porque el alias viene detrás. Ahí C necesita `struct nodo`.',
        },
      ],
    },
    {
      id: 'dos-funciones',
      titulo: 'A cada `f`, lo de su tipo',
      pasos: [
        {
          pieza: 'solo-cpp/dos',
          texto:
            'Para C es la misma función escrita dos veces, y no coinciden. C++ mete el tipo en el nombre, y en el archivo objeto quedan dos.',
        },
        {
          pieza: 'solo-cpp/dos',
          texto: 'El 2 es un `int` y va a la primera. El 0,75 es un `double` y va a la segunda.',
        },
        {
          pieza: 'solo-cpp/dos',
          texto:
            '`3L` es un `long`. Para la norma es igual de bueno convertirlo en `int` que en `double`, así que C++ no elige.',
        },
        {
          pieza: 'solo-cpp/dos',
          texto:
            'En C se escribe la lista a mano, con un tipo y su función en cada renglón. C++ no tiene `_Generic`.',
        },
        {
          pieza: 'solo-cpp/dos',
          texto:
            'En esa lista no hay ningún renglón para un `long`, y C no prueba a convertirlo en otra cosa. Tampoco compila.',
        },
      ],
    },
    {
      id: 'una-constante',
      titulo: 'Un 4 y un 0,1 con nombre',
      pasos: [
        {
          pieza: 'solo-cpp/const',
          texto:
            'C++ lee `N` como un 4 y hace sitio para cuatro. Para C es una variable, y fuera de las funciones un array no puede depender de ninguna.',
        },
        {
          pieza: 'comun/constexpr',
          texto: 'Con `constexpr` los dos saben el valor al compilar, y salen los mismos cuatro sitios.',
        },
        {
          pieza: 'comun/constexpr',
          texto: 'El 0,1 no cabe exacto en un `float`. C++ guarda el más cercano, y C se niega a redondear.',
        },
        { pieza: 'comun/constexpr', texto: '`0.1f` ya es ese número redondeado, y C lo acepta.' },
      ],
    },
    {
      id: 'area',
      titulo: 'Un 3 y un 4 para una función que espera decimales',
      pasos: [
        {
          pieza: 'comun/vacio',
          texto:
            'En C17 estos paréntesis no dicen qué recibe. Con dos números con decimales, el compilador los deja en `xmm0` y `xmm1`, que es donde `area` los busca, y sale 12.',
        },
        {
          pieza: 'comun/vacio',
          texto:
            'Un 3 y un 4 son enteros y van a `edi` y a `esi`. `area` sigue mirando en `xmm0` y `xmm1`, donde quedan restos de otras cuentas, y sale 0.',
        },
        {
          pieza: 'comun/vacio',
          texto: 'En C23 los paréntesis vacíos dicen que no recibe nada, como en C++, y ya no compila.',
        },
        {
          pieza: 'comun/vacio',
          texto:
            'Con los tipos escritos, el compilador convierte el 3 y el 4 antes de llamar. Sale 12 en los dos.',
        },
      ],
    },
    {
      id: 'una-cabecera',
      titulo: 'C++ busca una función de C con otro nombre',
      pasos: [
        {
          pieza: 'comun/cabecera',
          texto:
            'La biblioteca se compiló como C, y su función se llama como está escrita. C++ busca otro nombre, con las doce letras contadas y la i del `int`.',
        },
        {
          pieza: 'comun/cabecera',
          texto:
            'El enlazador no tiene ninguna que se llame así. Los tipos entre paréntesis dicen que quien la busca es C++.',
        },
        {
          pieza: 'comun/cabecera',
          texto:
            'Con `extern "C"`, C++ la busca sin los tipos y la encuentra. El marcador suma un 5 y un 3, y sale 8.',
        },
        {
          pieza: 'comun/cabecera',
          texto: 'Pero la biblioteca lee esa misma cabecera, y C no entiende `extern "C"`.',
        },
        {
          pieza: 'comun/cabecera',
          texto: 'Con el `#ifdef`, esa línea solo la ve C++, y la cabecera sirve para los dos.',
        },
      ],
    },
    {
      id: 'cuanto-ocupa',
      titulo: 'Letras y comparaciones, byte a byte',
      pasos: [
        {
          pieza: 'distinto/letra',
          texto: 'En C, la letra es un `int`, un 97 y tres ceros. En C++ es un solo byte con el mismo 97.',
        },
        {
          pieza: 'distinto/letra',
          texto: 'Lo que da una comparación es un `int` en C y un `bool` en C++. Vale 1 en los dos.',
        },
        { pieza: 'distinto/letra', texto: 'Un texto ocupa lo mismo, la letra y el cero que lo termina.' },
        {
          pieza: 'distinto/letra',
          texto: 'En cuanto la letra se guarda en un `char`, es un byte en los dos.',
        },
      ],
    },
    {
      id: 'menos-dos-y-medio',
      titulo: 'Un −2,5 entra en `abs`',
      pasos: [
        {
          pieza: 'distinto/abs',
          texto: 'Con un −2 hacen lo mismo, porque los dos tienen un `abs` para enteros.',
        },
        {
          pieza: 'distinto/abs',
          texto:
            'Con un −2,5, C solo tiene ese, y al entrar se pierde el ,5. C++ tiene otro que recibe un `double`.',
        },
        { pieza: 'distinto/abs', texto: '`fabs` recibe un `double` en los dos, y sale 2,5.' },
      ],
    },
    {
      id: 'dos-archivos',
      titulo: 'La misma constante en dos archivos',
      pasos: [
        {
          pieza: 'distinto/const',
          texto:
            '`juego.c` y `sala.c` incluyen la misma cabecera, y cada uno se queda con su `LIMITE`. En C se ven desde fuera, y en C++ no.',
        },
        {
          pieza: 'distinto/const',
          texto:
            'Al juntarlos, C se encuentra dos con el mismo nombre y se para. C++ no ve ninguna repetida.',
        },
        {
          pieza: 'distinto/const',
          texto:
            'Ahora el valor está solo en `sala.c`, y `juego.c` pide que se lo busquen. En C aparece, y en C++ está escondido en su archivo.',
        },
        {
          pieza: 'comun/constexpr',
          texto: 'Una `constexpr` se queda en su archivo también en C, así que puede ir en la cabecera.',
        },
      ],
    },
    {
      id: 'sin-return',
      titulo: 'Qué hay detrás de la última llave',
      pasos: [
        {
          pieza: 'distinto/return',
          texto:
            'En C, `saludar` vuelve a donde la llamaron aunque no devuelva nada, y el programa sigue hasta escribir «fin».',
        },
        {
          pieza: 'distinto/return',
          texto:
            'G++, sin optimizar, pone ahí una instrucción que para el programa. Sale «hola» y nunca «fin».',
        },
        {
          pieza: 'distinto/return',
          texto:
            'Con `-O2` no pone nada, ni la instrucción de volver. El procesador sigue con lo que hay detrás, otra función a la que nadie ha llamado.',
        },
        { pieza: 'distinto/return', texto: 'Con `return 0;` vuelve en los dos.' },
      ],
    },
    {
      id: 'inline',
      titulo: 'La función `doble`, copiada o llamada',
      pasos: [
        {
          pieza: 'distinto/inline',
          texto:
            '`uno.c` y `dos.c` incluyen `doble`. Con `-O2`, el compilador copia la cuenta en cada uno y nadie la llama.',
        },
        {
          pieza: 'distinto/inline',
          texto:
            'Sin optimizar se la llama de verdad. C++ ha dejado una en cada archivo, y el enlazador se queda con la primera. C no ha dejado ninguna.',
        },
        {
          pieza: 'distinto/inline',
          texto: 'Con esa línea en un archivo más, `cuerpo.c`, C la pone ahí y los otros dos la encuentran.',
        },
        {
          pieza: 'distinto/inline',
          texto:
            'Con `static inline` cada archivo tiene la suya y no se la enseña a nadie, en los dos lenguajes.',
        },
      ],
    },
  ],
};

export default lamina;
