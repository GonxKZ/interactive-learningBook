import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-donde-busca-el-compilador',
  titulo: 'Dónde se busca una función sin apellido',
  pregunta: '¿En qué sitios mira el compilador para saber qué es `avisar(p)`?',
  omite: [
    'Las directivas `using namespace`, que meten nombres de otro espacio en la búsqueda.',
    'Los módulos, que añaden sus propias condiciones.',
    'Las reglas completas para elegir entre las encontradas, que son las del capítulo siguiente.',
  ],
  fuentes: [{ recurso: CPP23, lugar: '§6.5.3 y §6.5.4' }],
  piezas: [
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'ilustracion',
      queEs:
        '`avisar(p)`, escrita dentro de un método de la clase `Alarma`, que está en el espacio de nombres `app`.',
      porQue: '`avisar` no lleva nada delante, y hay que averiguar cuál es.',
    },
    {
      id: 'llamada/nombre',
      padre: 'llamada',
      nombre: '`avisar`',
      categoria: 'ilustracion',
      queEs: 'El nombre que se busca.',
      porQue: 'Puede haber muchas funciones que se llamen así.',
      sinElla: 'No habría nada que buscar.',
      termino: 'nombre',
    },
    {
      id: 'llamada/argumento',
      padre: 'llamada',
      nombre: '`p`',
      categoria: 'ilustracion',
      queEs: 'Un `geo::Punto`.',
      porQue: 'Su tipo está hecho en `geo`, y allí puede haber funciones para él.',
      sinElla: 'Sin argumentos, la segunda búsqueda no tiene dónde mirar.',
    },
    {
      id: 'fuera',
      padre: null,
      nombre: 'De dentro afuera',
      categoria: 'norma',
      queEs: 'Los sitios que rodean a la llamada.',
      porQue: 'Se para en el primero en el que aparezca el nombre, aunque lo que haya allí no encaje.',
      termino: 'busqueda-no-calificada',
      cita: { recurso: CPP23, lugar: '§6.5.3, párr. 2' },
    },
    {
      id: 'fuera/bloque',
      padre: 'fuera',
      nombre: 'El bloque',
      categoria: 'norma',
      queEs: 'Lo declarado antes en la función.',
      porQue: 'Es lo que está más cerca.',
      cita: { recurso: CPP23, lugar: '§6.5.3, párr. 3' },
    },
    {
      id: 'fuera/clase',
      padre: 'fuera',
      nombre: 'La clase y sus bases',
      categoria: 'norma',
      queEs: 'Todo `Alarma`, también lo que está escrito más abajo, y las clases de las que hereda.',
      porQue: 'Desde un método se pueden usar los demás sin poner nada.',
      termino: 'clase-base',
      cita: { recurso: CPP23, lugar: '§6.5.3, nota 1' },
    },
    {
      id: 'fuera/espacio',
      padre: 'fuera',
      nombre: 'El espacio de nombres',
      categoria: 'norma',
      queEs: 'Lo que se ha declarado en `app` hasta esa línea.',
      porQue: 'Quien escribe dentro de `app` no tiene que repetirlo en cada llamada.',
      termino: 'espacio-de-nombres',
      cita: { recurso: CPP23, lugar: '§6.5.3, párr. 2' },
    },
    {
      id: 'fuera/global',
      padre: 'fuera',
      nombre: 'El global',
      categoria: 'norma',
      queEs: 'Lo que no está dentro de nada.',
      porQue: 'Es el último sitio. Si tampoco está ahí, esta búsqueda no encuentra nada.',
      cita: { recurso: CPP23, lugar: '§6.5.3, párr. 2' },
    },
    {
      id: 'freno',
      padre: null,
      nombre: 'Lo que detiene la segunda',
      categoria: 'norma',
      queEs:
        'Que la primera haya dado con un método, con una función declarada en el bloque o con algo que no sea una función.',
      porQue: 'En esos casos está claro a qué se refería quien lo ha escrito.',
      sinElla: 'Un método podría perder contra una función de otro espacio de nombres.',
      cita: { recurso: CPP23, lugar: '§6.5.4, párr. 1' },
    },
    {
      id: 'tipos',
      padre: null,
      nombre: 'Por los argumentos',
      categoria: 'norma',
      queEs: 'Los espacios de nombres de los tipos de los argumentos.',
      porQue: 'Las funciones que acompañan a un tipo suelen estar a su lado.',
      termino: 'busqueda-dependiente-de-argumentos',
      cita: { recurso: CPP23, lugar: '§6.5.4, párr. 3' },
    },
    {
      id: 'tipos/suyo',
      padre: 'tipos',
      nombre: 'El del tipo',
      categoria: 'norma',
      queEs: '`geo`.',
      porQue: 'Es donde está declarado `Punto`.',
      cita: { recurso: CPP23, lugar: '§6.5.4, párr. 4' },
    },
    {
      id: 'tipos/bases',
      padre: 'tipos',
      nombre: 'Los de sus clases base',
      categoria: 'norma',
      queEs: 'Si `Punto` heredara de una clase de otra biblioteca, también se miraría allí.',
      porQue: 'Un derivado puede hacer de base, y se busca lo que valga para los dos.',
      cita: { recurso: CPP23, lugar: '§6.5.4, párr. 3.2' },
    },
    {
      id: 'tipos/huecos',
      padre: 'tipos',
      nombre: 'Los de sus argumentos de plantilla',
      categoria: 'norma',
      queEs: 'Con un `std::vector<geo::Punto>` se mira en `std` y también en `geo`.',
      porQue: 'Quien hace el tipo de dentro puede haber escrito una función para la lista entera.',
      cita: { recurso: CPP23, lugar: '§6.5.4, párr. 3.2' },
    },
    {
      id: 'tipos/amigas',
      padre: 'tipos',
      nombre: 'Las amigas',
      categoria: 'norma',
      queEs: 'Las funciones que `Punto` declara con `friend`.',
      porQue: 'Es la única manera de encontrar una que solo esté escrita dentro de la clase.',
      termino: 'amigo-oculto',
      cita: { recurso: CPP23, lugar: '§6.5.4, párr. 4.2' },
    },
    {
      id: 'reunidas',
      padre: null,
      nombre: 'Las encontradas',
      categoria: 'norma',
      queEs: 'Todas las funciones que han dado las dos búsquedas, juntas.',
      porQue:
        'Con ellas empieza la elección, que mira cuál encaja mejor con los argumentos y no de dónde ha salido cada una.',
      sinElla: 'No habría entre quién elegir.',
      cita: { recurso: CPP23, lugar: '§12.2.2.2.2, párr. 3' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'llamada/nombre',
      hacia: 'fuera/bloque',
      explicacion: 'Es lo que se va buscando.',
    },
    {
      tipo: 'precede',
      desde: 'fuera/bloque',
      hacia: 'fuera/clase',
      explicacion: 'Si no está en el bloque, se mira en la clase.',
    },
    {
      tipo: 'precede',
      desde: 'fuera/clase',
      hacia: 'fuera/espacio',
      explicacion: 'Si no está en la clase, en lo que la rodea.',
    },
    {
      tipo: 'precede',
      desde: 'fuera/espacio',
      hacia: 'fuera/global',
      explicacion: 'Si no está en `app`, fuera del todo.',
    },
    {
      tipo: 'alimenta',
      desde: 'fuera/espacio',
      hacia: 'reunidas',
      explicacion: 'Da las que haya en el sitio en el que se ha parado.',
    },
    {
      tipo: 'alimenta',
      desde: 'fuera/global',
      hacia: 'reunidas',
      explicacion: 'Da las suyas si no han aparecido antes.',
    },
    {
      tipo: 'controla',
      desde: 'fuera/clase',
      hacia: 'freno',
      explicacion: 'Si da con un método, no hay segunda búsqueda.',
    },
    {
      tipo: 'controla',
      desde: 'fuera/bloque',
      hacia: 'freno',
      explicacion: 'Una función declarada en el bloque también la detiene.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamada/argumento',
      hacia: 'tipos/suyo',
      explicacion: 'Su tipo dice dónde mirar.',
    },
    { tipo: 'alimenta', desde: 'llamada/argumento', hacia: 'tipos/bases', explicacion: 'Con lo que herede.' },
    {
      tipo: 'alimenta',
      desde: 'llamada/argumento',
      hacia: 'tipos/huecos',
      explicacion: 'Con lo que lleve entre ángulos.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamada/argumento',
      hacia: 'tipos/amigas',
      explicacion: 'Con las que haya declarado.',
    },
    { tipo: 'controla', desde: 'freno', hacia: 'tipos/suyo', explicacion: 'Impide que se mire.' },
    { tipo: 'alimenta', desde: 'tipos/suyo', hacia: 'reunidas', explicacion: 'Se suman a las otras.' },
    { tipo: 'alimenta', desde: 'tipos/bases', hacia: 'reunidas', explicacion: 'Se suman a las otras.' },
    { tipo: 'alimenta', desde: 'tipos/huecos', hacia: 'reunidas', explicacion: 'Se suman a las otras.' },
    { tipo: 'alimenta', desde: 'tipos/amigas', hacia: 'reunidas', explicacion: 'Se suman a las otras.' },
  ],
  recorridos: [
    {
      id: 'la-de-siempre',
      titulo: 'La búsqueda de siempre',
      pasos: [
        { pieza: 'llamada/nombre', texto: 'Se busca `avisar`, y se empieza por lo que tiene más cerca.' },
        { pieza: 'fuera/bloque', texto: 'En el bloque no hay ninguna.' },
        { pieza: 'fuera/clase', texto: 'En `Alarma` tampoco, ni en las clases de las que hereda.' },
        { pieza: 'fuera/espacio', texto: 'En `app` hay una, y aquí se para.' },
        { pieza: 'fuera/global', texto: 'En el espacio global hay otra, y ya nadie la mira.' },
        { pieza: 'reunidas', texto: 'De esta búsqueda sale una función, la de `app`.' },
      ],
    },
    {
      id: 'la-del-argumento',
      titulo: 'La que añade el argumento',
      pasos: [
        {
          pieza: 'llamada/argumento',
          texto: '`p` es un `geo::Punto`, y su tipo dice en qué otro sitio se puede mirar.',
        },
        {
          pieza: 'freno',
          texto: 'La primera ha dado con una función corriente, así que la barrera se levanta.',
        },
        { pieza: 'tipos/suyo', texto: '`Punto` está declarado en `geo`, y allí hay un `avisar`.' },
        { pieza: 'tipos/bases', texto: '`Punto` no hereda de nadie, así que aquí no hay dónde mirar.' },
        { pieza: 'tipos/huecos', texto: 'Tampoco lleva nada entre ángulos.' },
        { pieza: 'tipos/amigas', texto: 'Dentro de `Punto` hay una más, declarada con `friend`.' },
        { pieza: 'reunidas', texto: 'Las dos nuevas se juntan con la de `app`. Son tres.' },
        {
          pieza: 'reunidas',
          texto:
            'Se llama a la de `geo`, que pide un punto. La de `app` quería un número, y la amiga, dos datos.',
        },
      ],
    },
    {
      id: 'un-metodo-en-medio',
      titulo: 'Un método en medio',
      pasos: [
        { pieza: 'fuera/bloque', texto: 'Se empieza igual, y en el bloque no está.' },
        {
          pieza: 'fuera/clase',
          texto: '`Alarma` tiene ahora un método `avisar(int)`. La búsqueda se para aquí y no llega a `app`.',
        },
        { pieza: 'freno', texto: 'Lo que ha dado es un método, y la barrera se queda bajada.' },
        {
          pieza: 'reunidas',
          texto: 'Hay una sola y pide un `int`. Un punto no se convierte en `int`, así que no compila.',
        },
      ],
    },
    {
      id: 'declarada-en-el-bloque',
      titulo: 'Declarada en el bloque',
      pasos: [
        {
          pieza: 'fuera/bloque',
          texto: 'La función tiene dentro la línea `void avisar(int);`, y no se busca más allá.',
        },
        {
          pieza: 'freno',
          texto: 'Es una función, pero está declarada en el propio bloque, y la barrera no se levanta.',
        },
        { pieza: 'reunidas', texto: 'Se queda sola y no acepta un punto, así que no compila.' },
      ],
    },
    {
      id: 'una-variable-igual',
      titulo: 'Una variable que se llama igual',
      pasos: [
        {
          pieza: 'fuera/bloque',
          texto: 'Aquí hay un `bool avisar = true;`. Se busca el nombre, y este nombre está.',
        },
        { pieza: 'freno', texto: 'No es una función, así que la segunda búsqueda no se hace.' },
        {
          pieza: 'reunidas',
          texto: 'No hay ninguna función, y GCC contesta que `avisar` no se puede usar como una.',
        },
      ],
    },
    {
      id: 'un-using-en-el-bloque',
      titulo: 'Un `using` en el bloque',
      pasos: [
        {
          pieza: 'fuera/bloque',
          texto: 'La línea `using lib::avisar;` pone aquí el nombre de una función de otra biblioteca.',
        },
        { pieza: 'fuera/espacio', texto: 'A `app` ya no se llega, y la suya ha quedado tapada.' },
        {
          pieza: 'freno',
          texto: 'La función sigue siendo de `lib` y no del bloque, así que la barrera se levanta.',
        },
        {
          pieza: 'tipos/suyo',
          texto: 'Se mira en el tipo de `p`, como siempre, y se encuentran la de `geo` y la amiga.',
        },
        {
          pieza: 'reunidas',
          texto: 'Se llama a la de `geo`. Si el argumento fuera un texto, se llamaría a la de `lib`.',
        },
      ],
    },
    {
      id: 'nadie-alrededor',
      titulo: 'Nadie alrededor',
      pasos: [
        { pieza: 'fuera/espacio', texto: 'En este programa `app` no tiene ningún `avisar`.' },
        { pieza: 'fuera/global', texto: 'Fuera tampoco lo hay, y no quedan más sitios.' },
        { pieza: 'freno', texto: 'No dar con nada no es un impedimento, así que la barrera se levanta.' },
        { pieza: 'tipos/suyo', texto: 'El tipo de `p` lleva a `geo`, y allí están las dos.' },
        { pieza: 'reunidas', texto: 'Se llama a la de `geo`, sin haberla nombrado en ninguna parte.' },
      ],
    },
    {
      id: 'nada-por-ningun-lado',
      titulo: 'Nada por ningún lado',
      pasos: [
        {
          pieza: 'llamada/argumento',
          texto: 'El mismo programa, sin las dos de fuera, y se llama con un 7.',
        },
        { pieza: 'fuera/global', texto: 'Se miran los cuatro sitios, y no está en ninguno.' },
        { pieza: 'tipos', texto: 'La barrera se levanta, pero un `int` no lleva a ninguna parte.' },
        { pieza: 'reunidas', texto: 'No hay ninguna, y GCC dice que `avisar` no está declarado.' },
      ],
    },
    {
      id: 'escrita-mas-abajo',
      titulo: 'Escrita más abajo',
      pasos: [
        {
          pieza: 'fuera/espacio',
          texto:
            'Con `avisar(7)`. La de `app` está escrita debajo de la clase, y desde aquí todavía no existe.',
        },
        { pieza: 'fuera/global', texto: 'Se sigue hacia fuera, y la del espacio global sí está antes.' },
        {
          pieza: 'reunidas',
          texto:
            'El programa compila y llama a la global. Con las dos líneas al revés llamaba a la de `app`.',
        },
      ],
    },
    {
      id: 'la-base-que-depende-de-t',
      titulo: 'Una base que depende de `T`',
      pasos: [
        {
          pieza: 'fuera/clase',
          texto:
            '`Alarma` es ahora una plantilla que hereda de `Base<T>`. El `avisar` de la base se salta, porque aún no se sabe cuál será.',
        },
        { pieza: 'fuera/espacio', texto: 'Se sigue hacia fuera y aparece la de `app`.' },
        {
          pieza: 'reunidas',
          texto: 'Con `avisar(7)` se llama a la de `app`. Con `this->avisar(7)`, a la de la base.',
        },
      ],
    },
    {
      id: 'con-un-siete',
      titulo: 'Con un 7',
      pasos: [
        { pieza: 'llamada/argumento', texto: 'Se llama con un 7, que es un `int`.' },
        {
          pieza: 'fuera/espacio',
          texto: 'La primera búsqueda se para en `app`, donde hay una que pide un `double`.',
        },
        { pieza: 'fuera/global', texto: 'La de fuera pide justo un `int`, y no se la mira.' },
        {
          pieza: 'tipos/suyo',
          texto: 'Un `int` no se ha declarado en ningún espacio de nombres, así que no hay dónde ir.',
        },
        { pieza: 'reunidas', texto: 'Se llama a la de `app`, y el 7 se convierte en 7.0.' },
      ],
    },
    {
      id: 'dos-en-el-mismo-sitio',
      titulo: 'Dos en el mismo sitio',
      pasos: [
        { pieza: 'llamada/argumento', texto: 'Se llama con un 7.' },
        { pieza: 'fuera/espacio', texto: 'En `app` hay ahora dos, una para `double` y otra para `int`.' },
        { pieza: 'reunidas', texto: 'Van las dos a la bandeja, y la global sigue sin mirarse.' },
        { pieza: 'reunidas', texto: 'Se llama a la del `int`, que no tiene que convertir nada.' },
      ],
    },
    {
      id: 'entre-parentesis',
      titulo: 'El nombre entre paréntesis',
      pasos: [
        { pieza: 'llamada/nombre', texto: 'Se escribe `(avisar)(p)`.' },
        { pieza: 'fuera/espacio', texto: 'La primera búsqueda hace lo mismo de antes y se para en `app`.' },
        { pieza: 'freno', texto: 'Con los paréntesis, la segunda no se hace.' },
        { pieza: 'reunidas', texto: 'Queda la de `app`, que pide un número, así que no compila.' },
      ],
    },
    {
      id: 'la-de-su-base',
      titulo: 'La función está con su base',
      pasos: [
        { pieza: 'llamada/argumento', texto: '`Punto` hereda ahora de `mapa::Marca`.' },
        { pieza: 'tipos/suyo', texto: 'En `geo` han quitado la suya.' },
        { pieza: 'tipos/bases', texto: '`Marca` está en `mapa`, así que allí también se mira, y hay una.' },
        {
          pieza: 'reunidas',
          texto: 'Se llama a la de `mapa`, que pide una `Marca`, porque todo `Punto` lleva una dentro.',
        },
      ],
    },
    {
      id: 'una-lista-de-puntos',
      titulo: 'Una lista de puntos',
      pasos: [
        { pieza: 'llamada/argumento', texto: 'Se llama con `v`, que es un `std::vector<geo::Punto>`.' },
        { pieza: 'tipos/suyo', texto: 'El vector está en `std`, y `std` no tiene ningún `avisar`.' },
        { pieza: 'tipos/huecos', texto: 'Entre los ángulos va un `geo::Punto`, y por él se mira en `geo`.' },
        { pieza: 'reunidas', texto: 'Se llama a la que `geo` ha escrito para un vector entero.' },
      ],
    },
    {
      id: 'con-el-apellido',
      titulo: 'Con `geo::` delante',
      pasos: [
        {
          pieza: 'llamada/nombre',
          texto: 'Se escribe `geo::avisar(p)`, y con eso ya se ha dicho dónde está.',
        },
        { pieza: 'fuera', texto: 'Alrededor de la llamada no se mira en ningún sitio.' },
        { pieza: 'tipos/suyo', texto: 'Se va derecho a `geo`, y se encuentra la suya.' },
        {
          pieza: 'tipos/amigas',
          texto: 'La amiga no aparece así, porque en `geo` nadie ha escrito su nombre.',
        },
        { pieza: 'reunidas', texto: 'Hay una sola y acepta un punto, así que se la llama.' },
      ],
    },
    {
      id: 'dos-iguales',
      titulo: 'Dos que encajan igual',
      pasos: [
        { pieza: 'fuera/espacio', texto: 'La de `app` pide esta vez un punto.' },
        { pieza: 'tipos/suyo', texto: 'La de `geo` pide lo mismo, y llega por el argumento.' },
        {
          pieza: 'reunidas',
          texto:
            'Las dos valen y ninguna es mejor. El compilador dice que la llamada es ambigua. No compila.',
        },
      ],
    },
  ],
};

export default lamina;
