import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-embudo-de-la-sobrecarga',
  titulo: 'De cuatro funciones a una',
  pregunta: '¿Cómo se llega de todas las que se llaman igual a la que se ejecuta?',
  omite: [
    'Los otros desempates, que tienen que ver con conversiones, constructores heredados y operadores reescritos.',
    'Los métodos, donde el objeto cuenta como un argumento más.',
  ],
  fuentes: [{ recurso: CPP23, lugar: '§12.2' }],
  piezas: [
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'ilustracion',
      queEs: 'La línea que pide enviar algo. En el papel es `enviar(carta)`.',
      porQue: 'Dice cómo se llama lo que se busca y qué se le da.',
      sinElla: 'No habría nada que elegir.',
    },
    {
      id: 'candidatas',
      padre: null,
      nombre: 'Las candidatas',
      categoria: 'norma',
      queEs: 'Todas las funciones que se llaman `enviar` y que se encuentran desde aquí.',
      porQue: 'Se reúnen por el nombre, sin mirar si sirven.',
      cita: { recurso: CPP23, lugar: '§12.2.2.2.2, párr. 3' },
    },
    {
      id: 'candidatas/numero',
      padre: 'candidatas',
      nombre: '`enviar(int)`',
      categoria: 'ilustracion',
      queEs: 'La que envía un número.',
      porQue: 'Está en el espacio global, donde se hace la llamada.',
    },
    {
      id: 'candidatas/texto',
      padre: 'candidatas',
      nombre: '`enviar(std::string const&)`',
      categoria: 'ilustracion',
      queEs: 'La que envía un texto.',
      porQue: 'Está al lado de la anterior, y se la encuentra igual.',
    },
    {
      id: 'candidatas/carta',
      padre: 'candidatas',
      nombre: '`correo::enviar(Carta const&)`',
      categoria: 'ilustracion',
      queEs: 'La que envía una carta.',
      porQue: 'Se la encuentra porque `Carta` se declaró en `correo`.',
      termino: 'busqueda-dependiente-de-argumentos',
    },
    {
      id: 'candidatas/copias',
      padre: 'candidatas',
      nombre: '`correo::enviar(Carta const&, int)`',
      categoria: 'ilustracion',
      queEs: 'La que envía varias copias de una carta.',
      porQue: 'Se llama igual, y eso basta para entrar en la lista.',
    },
    {
      id: 'viables',
      padre: null,
      nombre: 'Las viables',
      categoria: 'norma',
      queEs: 'Las que pueden recibir lo que se les da.',
      porQue: 'Hace falta que cuadre el número de argumentos y que cada uno pueda llegar a su parámetro.',
      termino: 'funcion-viable',
      cita: { recurso: CPP23, lugar: '§12.2.3, párrs. 2 a 4' },
    },
    {
      id: 'viables/numero',
      padre: 'viables',
      nombre: 'Cómo le llega a la de números',
      categoria: 'ilustracion',
      queEs: 'La carta tiene que convertirse en un `int`.',
      porQue: '`Carta` tiene un `operator int`, que es una conversión escrita por alguien.',
      termino: 'conversion-definida-por-el-usuario',
    },
    {
      id: 'viables/texto',
      padre: 'viables',
      nombre: 'Cómo le llega a la de textos',
      categoria: 'ilustracion',
      queEs: 'La carta no puede llegar, y la función se queda fuera.',
      porQue: 'De una carta no se saca un `std::string`.',
    },
    {
      id: 'viables/carta',
      padre: 'viables',
      nombre: 'Cómo le llega a la de cartas',
      categoria: 'ilustracion',
      queEs: 'La carta llega tal cual.',
      porQue: 'Ya es lo que se pide.',
    },
    {
      id: 'viables/copias',
      padre: 'viables',
      nombre: 'Cómo le llega a la de las copias',
      categoria: 'ilustracion',
      queEs: 'Se queda fuera, porque pide dos cosas y se le da una.',
      porQue: 'Nadie ha dicho cuántas copias, y ella no trae ningún número puesto.',
    },
    {
      id: 'placas',
      padre: null,
      nombre: 'Las placas',
      categoria: 'norma',
      queEs: 'La altura dice cómo de buena es la manera de llegar.',
      porQue: 'Cuanto menos hay que hacerle al argumento, más arriba queda.',
      termino: 'secuencia-de-conversion-implicita',
      cita: { recurso: CPP23, lugar: '§12.2.4.2.2, tabla 19, y §12.2.4.3, párr. 2' },
    },
    {
      id: 'mejor',
      padre: null,
      nombre: 'La elegida',
      categoria: 'norma',
      queEs: 'La que no pierde en ningún argumento y gana en alguno.',
      porQue: 'Es la única manera de que nadie pueda discutirla.',
      termino: 'resolucion-de-sobrecarga',
      cita: { recurso: CPP23, lugar: '§12.2.4.1, párrs. 2 y 3' },
    },
    {
      id: 'empate',
      padre: null,
      nombre: 'Los desempates',
      categoria: 'norma',
      queEs: 'Lo que se pregunta cuando los argumentos no deciden.',
      porQue: 'Van en orden, y se para en el primero que distinga.',
      cita: { recurso: CPP23, lugar: '§12.2.4.1, párrs. 2.4 a 2.6' },
    },
    {
      id: 'empate/corriente',
      padre: 'empate',
      nombre: 'Primero, la función corriente',
      categoria: 'norma',
      queEs: 'Se prefiere a la que sale de una plantilla.',
      porQue: 'Alguien la ha escrito para ese caso.',
      cita: { recurso: CPP23, lugar: '§12.2.4.1, párr. 2.4' },
    },
    {
      id: 'empate/particular',
      padre: 'empate',
      nombre: 'Después, la plantilla más particular',
      categoria: 'norma',
      queEs: 'Entre `enviar(T)` y `enviar(T*)`, la segunda.',
      porQue: 'Vale para menos cosas.',
      termino: 'orden-parcial-de-plantillas',
      cita: { recurso: CPP23, lugar: '§12.2.4.1, párr. 2.5' },
    },
    {
      id: 'empate/exigente',
      padre: 'empate',
      nombre: 'Y al final, la que exige más',
      categoria: 'norma',
      queEs: 'Entre dos con los mismos parámetros, la de la condición más estricta.',
      porQue: 'Deja fuera más casos.',
      cita: { recurso: CPP23, lugar: '§12.2.4.1, párr. 2.6, y §13.7.7.3, párr. 2' },
    },
    {
      id: 'despues',
      padre: null,
      nombre: 'Lo que se mira después',
      categoria: 'norma',
      queEs: 'Si la elegida se puede usar.',
      porQue: 'Una función privada o borrada puede ganar, y entonces el programa no compila.',
      cita: { recurso: CPP23, lugar: '§12.2.1, párr. 3' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'llamada', hacia: 'candidatas/numero', explicacion: 'Se llama igual.' },
    { tipo: 'alimenta', desde: 'llamada', hacia: 'candidatas/texto', explicacion: 'Se llama igual.' },
    {
      tipo: 'alimenta',
      desde: 'llamada',
      hacia: 'candidatas/carta',
      explicacion: 'Se llama igual, y está con el tipo del argumento.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamada',
      hacia: 'candidatas/copias',
      explicacion: 'Se llama igual, y está con el tipo del argumento.',
    },
    {
      tipo: 'transforma',
      desde: 'candidatas/numero',
      hacia: 'viables/numero',
      explicacion: 'Puede, convirtiendo la carta.',
    },
    {
      tipo: 'transforma',
      desde: 'candidatas/texto',
      hacia: 'viables/texto',
      explicacion: 'No puede. De una carta no se saca un texto.',
    },
    {
      tipo: 'transforma',
      desde: 'candidatas/carta',
      hacia: 'viables/carta',
      explicacion: 'Puede, sin convertir nada.',
    },
    {
      tipo: 'transforma',
      desde: 'candidatas/copias',
      hacia: 'viables/copias',
      explicacion: 'No puede. Le falta un argumento.',
    },
    {
      tipo: 'describe',
      desde: 'placas',
      hacia: 'viables',
      explicacion: 'Dicen cómo le llega a cada una lo que se le da.',
    },
    {
      tipo: 'compite',
      desde: 'viables/numero',
      hacia: 'viables/carta',
      explicacion: 'Una convierte y la otra no.',
    },
    { tipo: 'alimenta', desde: 'viables/carta', hacia: 'mejor', explicacion: 'Es la que gana.' },
    {
      tipo: 'precede',
      desde: 'empate/corriente',
      hacia: 'empate/particular',
      explicacion: 'Se pregunta antes.',
    },
    {
      tipo: 'precede',
      desde: 'empate/particular',
      hacia: 'empate/exigente',
      explicacion: 'Se pregunta antes.',
    },
    {
      tipo: 'controla',
      desde: 'empate',
      hacia: 'mejor',
      explicacion: 'Solo si con los argumentos hay empate.',
    },
    { tipo: 'precede', desde: 'mejor', hacia: 'despues', explicacion: 'Primero se elige.' },
  ],
  recorridos: [
    {
      id: 'una-carta',
      titulo: 'Una carta, de arriba abajo',
      pasos: [
        { pieza: 'llamada', texto: 'Se quiere enviar una carta de 3 páginas.' },
        {
          pieza: 'candidatas/numero',
          texto: 'La llamada está en el espacio global, y allí hay una para números.',
        },
        { pieza: 'candidatas/texto', texto: 'A su lado hay otra para textos.' },
        {
          pieza: 'candidatas/carta',
          texto: 'Como `Carta` es de `correo`, también se mira allí, y hay una para cartas.',
        },
        { pieza: 'candidatas/copias', texto: 'Y otra que pide además cuántas copias. Ya están las cuatro.' },
        {
          pieza: 'viables/numero',
          texto: 'La de números puede, porque la clase `Carta` dice cómo se convierte en un `int`.',
        },
        {
          pieza: 'viables/texto',
          texto: 'La de textos no, porque de una carta no se saca un `std::string`.',
        },
        {
          pieza: 'viables/carta',
          texto: 'La de cartas puede sin hacer nada, y por eso queda más alta.',
        },
        { pieza: 'viables/copias', texto: 'A la última le falta un argumento.' },
        { pieza: 'mejor', texto: 'Quedan dos, y gana la que no convierte.' },
        { pieza: 'despues', texto: 'Con ella ya elegida, se mira si se puede usar. Se puede.' },
      ],
    },
    {
      id: 'con-copias',
      titulo: 'La carta y un 3',
      pasos: [
        { pieza: 'llamada', texto: 'Se dice además cuántas copias, `enviar(carta, 3)`.' },
        {
          pieza: 'candidatas/copias',
          texto: 'La lista es la misma de antes, porque se hace con el nombre y el nombre no ha cambiado.',
        },
        { pieza: 'viables/carta', texto: 'A las tres que piden una sola cosa les sobra un argumento.' },
        { pieza: 'viables/copias', texto: 'La cuarta recibe los dos, y ninguno se convierte.' },
        { pieza: 'mejor', texto: 'Solo queda una, y no hay nada que comparar.' },
      ],
    },
    {
      id: 'con-un-siete',
      titulo: 'Un 7',
      pasos: [
        { pieza: 'llamada', texto: 'Se envía un 7.' },
        { pieza: 'candidatas/numero', texto: 'En el espacio global están las dos de siempre.' },
        {
          pieza: 'candidatas/carta',
          texto: 'Un `int` no es de `correo`, así que allí no se mira y esas dos no entran en la lista.',
        },
        { pieza: 'viables/numero', texto: 'La de números lo recibe tal cual, y la de textos no puede.' },
        { pieza: 'mejor', texto: 'Gana la de números, que es la única que puede.' },
      ],
    },
    {
      id: 'con-un-texto',
      titulo: 'Un texto entre comillas',
      pasos: [
        { pieza: 'llamada', texto: 'Se envía `"hola"`, que para el lenguaje es un array de cinco `char`.' },
        { pieza: 'viables/numero', texto: 'De ahí no sale ningún `int`, y la de números no puede.' },
        {
          pieza: 'viables/texto',
          texto: 'La de textos sí, porque `std::string` dice cómo se hace uno a partir de esas letras.',
        },
        { pieza: 'mejor', texto: 'Es la única, y se la llama.' },
      ],
    },
    {
      id: 'con-un-bool',
      titulo: 'Un texto, con una para `bool`',
      pasos: [
        {
          pieza: 'candidatas/numero',
          texto: 'La de números pide ahora un `bool`, y se envía otra vez `"hola"`.',
        },
        {
          pieza: 'viables/numero',
          texto:
            'El array se convierte en puntero, y todo puntero se convierte en `bool`. Son conversiones del lenguaje.',
        },
        {
          pieza: 'viables/texto',
          texto: 'Hacer un `std::string` es una conversión escrita por alguien, y queda más abajo.',
        },
        { pieza: 'mejor', texto: 'Gana la del `bool`, se envía un «sí» y ningún compilador avisa.' },
      ],
    },
    {
      id: 'la-de-fuera',
      titulo: 'Con `::` delante',
      pasos: [
        { pieza: 'llamada', texto: 'Se escribe `::enviar(carta)`, que quiere decir la del espacio global.' },
        {
          pieza: 'candidatas/carta',
          texto: 'En `correo` ya no se mira, y la que está hecha para cartas no entra en la lista.',
        },
        { pieza: 'viables/numero', texto: 'De las dos que quedan, la de números puede.' },
        { pieza: 'mejor', texto: 'Se llama a esa, y se envía un 3, que son las páginas de la carta.' },
      ],
    },
    {
      id: 'con-explicit',
      titulo: 'Si la conversión hay que pedirla',
      pasos: [
        {
          pieza: 'llamada',
          texto: 'Otra vez `::enviar(carta)`, después de escribir `explicit` delante de `operator int`.',
        },
        {
          pieza: 'viables/numero',
          texto: 'La carta ya no se convierte sola en un número, y la de números no puede.',
        },
        {
          pieza: 'mejor',
          texto: 'No queda ninguna. El programa no compila, y ya nadie envía un 3 sin querer.',
        },
      ],
    },
    {
      id: 'un-valor-por-defecto',
      titulo: 'Un valor por defecto',
      pasos: [
        {
          pieza: 'candidatas/copias',
          texto: 'La de las copias trae ahora un 1 puesto, por si nadie dice cuántas.',
        },
        {
          pieza: 'viables/copias',
          texto: 'Ya no le falta nada, y la carta le llega tal cual, igual que a su vecina.',
        },
        { pieza: 'empate', texto: 'Se hacen las tres preguntas y ninguna las distingue.' },
        { pieza: 'mejor', texto: 'Hay empate. `enviar(carta)` compilaba ayer, y hoy no.' },
      ],
    },
    {
      id: 'cada-una-gana-en-uno',
      titulo: 'Cada una gana en uno',
      pasos: [
        { pieza: 'llamada', texto: 'Se envía la carta con un 2.5 detrás.' },
        { pieza: 'candidatas/numero', texto: 'La de números pide ahora un `int` y un `double`.' },
        { pieza: 'viables/numero', texto: 'Tiene que convertir la carta, y el 2.5 le llega tal cual.' },
        {
          pieza: 'viables/copias',
          texto: 'A la de las copias le pasa al revés, y el 2.5 se convierte en un 2.',
        },
        {
          pieza: 'mejor',
          texto:
            'Cada una gana en un argumento y pierde en el otro. La llamada es ambigua, aunque GCC la deja pasar con un aviso.',
        },
      ],
    },
    {
      id: 'nadie-puede',
      titulo: 'Más de lo que pide ninguna',
      pasos: [
        { pieza: 'llamada', texto: 'Se envía la carta con un 2 y un 5.' },
        { pieza: 'candidatas/copias', texto: 'Las cuatro se llaman igual, y entran en la lista.' },
        {
          pieza: 'viables/carta',
          texto: 'A la de cartas le sobran dos, y a las del espacio global también.',
        },
        { pieza: 'viables/copias', texto: 'A la que más pide le sobra una.' },
        { pieza: 'mejor', texto: 'No compila. El error enumera las cuatro y dice por qué no vale cada una.' },
      ],
    },
    {
      id: 'la-mejor-borrada',
      titulo: 'La mejor está borrada',
      pasos: [
        {
          pieza: 'candidatas/carta',
          texto: 'La de cartas lleva escrito `= delete`, y entra en la lista como las demás.',
        },
        { pieza: 'viables/carta', texto: 'Es la que mejor recibe la carta.' },
        { pieza: 'mejor', texto: 'Gana, porque al elegir nadie ha mirado si está borrada.' },
        { pieza: 'despues', texto: 'Ahora sí. No compila, y no se vuelve atrás a por la de números.' },
      ],
    },
    {
      id: 'una-plantilla-que-empata',
      titulo: 'Una plantilla que empata',
      pasos: [
        {
          pieza: 'candidatas/texto',
          texto:
            'En lugar de la de textos hay una plantilla para cualquier cosa. Con la carta, `T` es `Carta`.',
        },
        { pieza: 'viables/texto', texto: 'Recibe la carta tal cual, igual que la de `correo`.' },
        {
          pieza: 'empate/corriente',
          texto:
            'Con los argumentos no se decide, pero la de `correo` es una función corriente y la otra sale de una plantilla.',
        },
        { pieza: 'mejor', texto: 'Gana la corriente, y las otras dos preguntas no se hacen.' },
      ],
    },
    {
      id: 'una-plantilla-que-gana',
      titulo: 'Una plantilla que gana',
      pasos: [
        { pieza: 'candidatas/texto', texto: 'La plantilla pide ahora un `T&`, sin `const`.' },
        { pieza: 'viables/texto', texto: 'La carta le llega tal cual.' },
        {
          pieza: 'viables/carta',
          texto: 'La de `correo` le añade un `const`, que es muy poco, y queda media placa más abajo.',
        },
        { pieza: 'mejor', texto: 'Gana la plantilla. Como no hay empate, nadie pregunta cuál es corriente.' },
      ],
    },
    {
      id: 'una-postal',
      titulo: 'Una postal, que es una carta',
      pasos: [
        { pieza: 'llamada', texto: 'Se envía una `Postal`, una clase que hereda de `Carta`.' },
        {
          pieza: 'candidatas/texto',
          texto: 'Está la plantilla para cualquier cosa, y aquí `T` es `Postal`.',
        },
        { pieza: 'viables/texto', texto: 'Recibe la postal tal cual.' },
        {
          pieza: 'viables/carta',
          texto:
            'La de cartas puede, pero tiene que tratar la postal como una carta, y eso cuenta como conversión.',
        },
        { pieza: 'mejor', texto: 'Gana la plantilla, y la postal no se envía como las cartas.' },
      ],
    },
    {
      id: 'dos-plantillas',
      titulo: 'Dos plantillas y un puntero',
      pasos: [
        { pieza: 'llamada', texto: 'Se da la dirección de la carta, que es un `Carta*`.' },
        {
          pieza: 'candidatas/numero',
          texto: 'En el espacio global hay dos plantillas, una para punteros y otra para cualquier cosa.',
        },
        { pieza: 'viables/numero', texto: 'La de los punteros lo recibe tal cual, con `T` igual a `Carta`.' },
        {
          pieza: 'viables/texto',
          texto: 'La otra también, con `T` igual a `Carta*`. Las de `correo` no pueden.',
        },
        {
          pieza: 'empate/corriente',
          texto: 'Las dos salen de una plantilla, así que la primera pregunta no decide.',
        },
        {
          pieza: 'empate/particular',
          texto: 'La de `T*` vale para menos cosas, y la segunda pregunta sí decide.',
        },
        { pieza: 'mejor', texto: 'Gana la de los punteros, y la otra se queda con todo lo demás.' },
      ],
    },
    {
      id: 'la-que-exige-mas',
      titulo: 'La que exige más',
      pasos: [
        {
          pieza: 'candidatas/numero',
          texto: 'Dos plantillas con el mismo parámetro, y una exige que `T` sea un entero.',
        },
        { pieza: 'viables/numero', texto: 'Con un 7, `T` es `int`, que cumple, y lo recibe tal cual.' },
        { pieza: 'viables/texto', texto: 'La otra lo recibe igual de bien.' },
        {
          pieza: 'empate/particular',
          texto: 'Las dos salen de una plantilla, y ninguna es más particular que la otra.',
        },
        {
          pieza: 'empate/exigente',
          texto: 'Una pide que `T` sea un entero y la otra no pide nada, así que la tercera pregunta decide.',
        },
        { pieza: 'mejor', texto: 'Gana la de los enteros, que se escribió para números como el 7.' },
      ],
    },
    {
      id: 'la-que-no-cumple',
      titulo: 'La que no cumple la condición',
      pasos: [
        { pieza: 'llamada', texto: 'Las mismas dos plantillas, y ahora se envía un 2.5.' },
        {
          pieza: 'candidatas/numero',
          texto: '`T` sería `double`, que no es un entero, así que no entra en la lista.',
        },
        { pieza: 'viables/texto', texto: 'La otra no pide nada, y recibe el 2.5 tal cual.' },
        { pieza: 'mejor', texto: 'Se llama a la que queda, y del 2.5 no se pierde nada.' },
      ],
    },
    {
      id: 'una-plantilla-que-no-entra',
      titulo: 'Una plantilla que no entra',
      pasos: [
        { pieza: 'candidatas/numero', texto: 'La de números sigue donde estaba.' },
        {
          pieza: 'candidatas/texto',
          texto:
            'A su lado hay una plantilla para vectores. De una carta no sale ninguna `T`, y no entra en la lista.',
        },
        { pieza: 'viables/carta', texto: 'Con las otras tres se hace lo de siempre.' },
        { pieza: 'mejor', texto: 'Gana la de cartas, y de la plantilla nadie ha dicho nada.' },
      ],
    },
    {
      id: 'una-letra',
      titulo: 'Una letra',
      pasos: [
        {
          pieza: 'llamada',
          texto: "Se envía `'a'`, que es un `char`. Hay una para `int` y otra para `double`.",
        },
        { pieza: 'viables/numero', texto: 'De `char` a `int` se pasa con una promoción.' },
        {
          pieza: 'viables/texto',
          texto: 'A `double` se pasa con una conversión corriente, que queda una placa más abajo.',
        },
        {
          pieza: 'mejor',
          texto: 'Gana la del `int`, porque una promoción queda por encima de cualquier conversión.',
        },
      ],
    },
    {
      id: 'un-long',
      titulo: 'Un número largo',
      pasos: [
        { pieza: 'llamada', texto: 'Con las mismas dos, se envía `7L`, que es un `long`.' },
        { pieza: 'viables/numero', texto: 'Pasar a `int` es una conversión.' },
        { pieza: 'viables/texto', texto: 'Pasar a `double` es otra, y quedan las dos a la misma altura.' },
        { pieza: 'empate', texto: 'Las tres preguntas tampoco las distinguen.' },
        { pieza: 'mejor', texto: 'Hay empate, y no compila.' },
      ],
    },
    {
      id: 'con-puntos-suspensivos',
      titulo: 'La que acepta lo que sea',
      pasos: [
        { pieza: 'candidatas/texto', texto: 'En lugar de la de textos está `enviar(...)`, con tres puntos.' },
        {
          pieza: 'viables/texto',
          texto: 'Puede, porque los tres puntos aceptan cualquier cosa sin mirar de qué tipo es.',
        },
        {
          pieza: 'viables/numero',
          texto:
            'Con una sola placa queda por debajo de todas, también de la que convierte la carta en un número.',
        },
        {
          pieza: 'mejor',
          texto: 'Gana la de cartas. La de los tres puntos solo ganaría si no pudiera ninguna otra.',
        },
      ],
    },
  ],
};

export default lamina;
