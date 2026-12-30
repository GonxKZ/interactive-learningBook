import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const BUENOS = '08-paper-2017-stroustrup-p0557r1-good-concepts';

const lamina: Lamina = {
  id: 'lam-forma-normal',
  titulo: 'Lo que pide cada función, desmontado y comparado',
  pregunta: '¿Por qué `Corto` no pide más que `Entero`, si está hecho con él?',
  omite: [
    'El tipo por el que pregunta cada ficha, que también tiene que coincidir.',
    'Lo que se compara antes de llegar aquí, que en estas dos funciones es igual.',
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§13.5.2' },
    { recurso: CPP23, lugar: '§13.5.4' },
    { recurso: CPP23, lugar: '§13.5.5' },
    { recurso: BUENOS, lugar: '§6' },
  ],
  piezas: [
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'ilustracion',
      queEs: '`ver(7)`, y lo que se sabe del tipo de ese 7.',
      porQue: 'Con él se averigua qué funciones sirven. Para comparar lo que piden ya no hace falta.',
      cita: { recurso: CPP23, lugar: '§12.2.1, párr. 2' },
    },
    {
      id: 'funciones',
      padre: null,
      nombre: 'Las dos funciones',
      categoria: 'norma',
      queEs: 'Dos `ver` que reciben lo mismo y no piden lo mismo.',
      porQue: 'Como por lo demás son iguales, solo las pueden distinguir sus condiciones.',
      cita: { recurso: CPP23, lugar: '§13.7.7.3, párr. 6' },
    },
    {
      id: 'corto',
      padre: null,
      nombre: '`Corto`',
      categoria: 'norma',
      queEs: 'Un nombre para la condición que pide la primera función.',
      porQue: 'Quien lo escribe pregunta siempre lo mismo y en la misma línea.',
      sinElla: 'Cada función llevaría su copia de la condición, y dos copias no se pueden comparar.',
      termino: 'concepto',
      cita: { recurso: CPP23, lugar: '§13.5.4, párr. 1' },
    },
    {
      id: 'y',
      padre: null,
      nombre: 'El `&&`',
      categoria: 'norma',
      queEs: 'La unión de dos partes que tienen que cumplirse a la vez.',
      porQue: 'El compilador lo entiende, y mira cada parte por separado.',
      cita: { recurso: CPP23, lugar: '§13.5.2.2, párr. 1' },
    },
    {
      id: 'numero',
      padre: null,
      nombre: '`Numero`',
      categoria: 'norma',
      queEs: 'Un concepto hecho con otros dos.',
      porQue: 'También es una tapa, y debajo están las preguntas que cuentan.',
      termino: 'concepto',
      cita: { recurso: CPP23, lugar: '§13.5.4, párr. 1' },
    },
    {
      id: 'o',
      padre: null,
      nombre: 'El `||`',
      categoria: 'norma',
      queEs: 'La unión de dos partes de las que basta con una.',
      porQue: 'Por él hay más de una manera de cumplir la condición, y se miran todas.',
      cita: { recurso: CPP23, lugar: '§13.5.2.2, párr. 1' },
    },
    {
      id: 'entero',
      padre: null,
      nombre: 'La ficha de los enteros',
      categoria: 'norma',
      queEs: '`std::is_integral_v<T>`, escrita en la línea 5.',
      porQue:
        'Es la única pregunta que tienen en común `Corto` y `Entero`, porque las dos salen de esa línea.',
      termino: 'restriccion-atomica',
      cita: { recurso: CPP23, lugar: '§13.5.2.3, párr. 2' },
    },
    {
      id: 'coma',
      padre: null,
      nombre: 'La de los números con coma',
      categoria: 'norma',
      queEs: '`std::is_floating_point_v<T>`, escrita en la línea 7.',
      porQue: 'Con ella se puede ser un `Corto` sin ser un entero.',
      termino: 'restriccion-atomica',
      cita: { recurso: CPP23, lugar: '§13.5.2.3, párr. 1' },
    },
    {
      id: 'tamano',
      padre: null,
      nombre: 'La del tamaño',
      categoria: 'norma',
      queEs: '`sizeof(T) <= 4`, escrita en la línea 11.',
      porQue: 'Es lo que `Corto` pide de más.',
      termino: 'restriccion-atomica',
      cita: { recurso: CPP23, lugar: '§13.5.4, párr. 1' },
    },
    {
      id: 'primera',
      padre: null,
      nombre: 'Un entero de cuatro bytes como mucho',
      categoria: 'ilustracion',
      queEs: 'La primera manera de cumplir `Corto`, con las fichas de las líneas 5 y 11.',
      porQue: 'En ella está lo que pide `Entero`.',
      cita: { recurso: CPP23, lugar: '§13.5.5, párr. 1' },
    },
    {
      id: 'segunda',
      padre: null,
      nombre: 'Un número con coma de cuatro bytes como mucho',
      categoria: 'ilustracion',
      queEs: 'La segunda, con las de las líneas 7 y 11.',
      porQue: 'No tiene la ficha que pide `Entero`, y basta un renglón así para que `Corto` no gane.',
      cita: { recurso: CPP23, lugar: '§13.5.5, párr. 1' },
    },
    {
      id: 'rival',
      padre: null,
      nombre: 'Lo que pide la otra',
      categoria: 'ilustracion',
      queEs: '`Entero`, que se queda en una sola ficha.',
      porQue: 'Cada cosa que pide es un hueco en los renglones de `Corto`.',
      termino: 'subsuncion',
      cita: { recurso: CPP23, lugar: '§13.5.5, párr. 1' },
    },
    {
      id: 'resultado',
      padre: null,
      nombre: 'Lo que sale',
      categoria: 'ilustracion',
      queEs: 'El error de Clang, o lo que escribe la función que se ha llamado.',
      porQue: 'Gana la que lo pide todo si a la otra le falta algo. En los demás casos no gana ninguna.',
      cita: { recurso: CPP23, lugar: '§13.5.5, párr. 4' },
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'llamada', hacia: 'funciones', explicacion: 'Se quedan las que la admiten.' },
    { tipo: 'apunta', desde: 'funciones', hacia: 'corto', explicacion: 'La primera pide `Corto`.' },
    { tipo: 'apunta', desde: 'funciones', hacia: 'rival', explicacion: 'Y la otra, esto.' },
    { tipo: 'alimenta', desde: 'corto', hacia: 'y', explicacion: 'Se cambia por su definición.' },
    { tipo: 'alimenta', desde: 'y', hacia: 'numero', explicacion: 'Es la parte de la izquierda.' },
    { tipo: 'alimenta', desde: 'y', hacia: 'tamano', explicacion: 'Es la de la derecha.' },
    { tipo: 'alimenta', desde: 'numero', hacia: 'o', explicacion: 'Se cambia por la suya.' },
    { tipo: 'alimenta', desde: 'o', hacia: 'entero', explicacion: 'Es una de las dos.' },
    { tipo: 'alimenta', desde: 'o', hacia: 'coma', explicacion: 'Es la otra.' },
    { tipo: 'alimenta', desde: 'entero', hacia: 'primera', explicacion: 'Va en este renglón.' },
    { tipo: 'alimenta', desde: 'tamano', hacia: 'primera', explicacion: 'Va en los dos.' },
    { tipo: 'alimenta', desde: 'coma', hacia: 'segunda', explicacion: 'Va en este.' },
    { tipo: 'alimenta', desde: 'tamano', hacia: 'segunda', explicacion: 'Va en los dos.' },
    { tipo: 'controla', desde: 'rival', hacia: 'primera', explicacion: 'Pone el hueco que hay que llenar.' },
    { tipo: 'controla', desde: 'rival', hacia: 'segunda', explicacion: 'Pone el mismo hueco.' },
    { tipo: 'controla', desde: 'primera', hacia: 'resultado', explicacion: 'Su hueco está lleno.' },
    {
      tipo: 'controla',
      desde: 'segunda',
      hacia: 'resultado',
      explicacion: 'El suyo no, y por eso no gana `Corto`.',
    },
  ],
  recorridos: [
    {
      id: 'desmontar-corto',
      titulo: 'Quitarle los nombres a `Corto`',
      pasos: [
        {
          pieza: 'corto',
          texto:
            'De `Corto` solo se ve el nombre, y con un nombre no se puede comparar nada, así que se busca su definición.',
        },
        { pieza: 'y', texto: 'Debajo hay un `&&` que une dos partes.' },
        {
          pieza: 'tamano',
          texto:
            'La de la derecha es una comparación. Dentro ya no quedan nombres ni uniones, y se apunta de qué línea sale.',
        },
        {
          pieza: 'numero',
          texto: 'La de la izquierda es otro concepto, y al quitarle la tapa salen dos nombres más.',
        },
        { pieza: 'entero', texto: '`Entero` es una sola pregunta, la de la línea 5.' },
        { pieza: 'coma', texto: '`ConComa` es la de la línea 7, y con ella se acaban los nombres.' },
        {
          pieza: 'o',
          texto:
            'El `||` separa dos maneras de ser un `Corto`. La ficha del tamaño va en las dos, porque la pide el `&&` de fuera.',
        },
      ],
    },
    {
      id: 'contra-entero',
      titulo: 'Contra una que pide `Entero`',
      pasos: [
        {
          pieza: 'llamada',
          texto:
            'Un 7 es un entero de cuatro bytes. Como las dos funciones lo admiten, hay que comparar lo que piden.',
        },
        {
          pieza: 'rival',
          texto:
            'Se empieza por `Entero`, que solo tiene una ficha. `Corto` pide además la del tamaño, y ese hueco se queda vacío.',
        },
        {
          pieza: 'corto',
          texto:
            'Ahora, al revés. `Corto` se puede cumplir de dos maneras, y cada una va en un renglón con sus fichas.',
        },
        {
          pieza: 'primera',
          texto: 'La primera lleva la ficha de la línea 5, que es justo lo que pide `Entero`.',
        },
        {
          pieza: 'segunda',
          texto:
            'La segunda no la lleva, porque un número con coma de cuatro bytes es un `Corto` y no es un entero.',
        },
        {
          pieza: 'resultado',
          texto: 'A cada una le falta algo de la otra. Ninguna pide más, y la llamada es ambigua.',
        },
      ],
    },
    {
      id: 'contra-numero',
      titulo: 'Contra una que pide `Numero`',
      pasos: [
        {
          pieza: 'rival',
          texto: 'Ahora la otra función pide `Numero`, y le vale la ficha de la línea 5 o la de la 7.',
        },
        {
          pieza: 'rival',
          texto: '`Numero` no pregunta nada del tamaño, así que en sus dos renglones queda un hueco vacío.',
        },
        {
          pieza: 'primera',
          texto: 'En la primera manera de ser un `Corto` está la ficha de la línea 5, que llena el hueco.',
        },
        { pieza: 'segunda', texto: 'En la segunda está la de la 7, que también vale.' },
        {
          pieza: 'funciones',
          texto:
            '`Corto` pide todo lo que pide `Numero`, y a `Numero` le falta lo del tamaño, así que la llamada se va con `Corto`.',
        },
      ],
    },
    {
      id: 'solo-enteros',
      titulo: 'Con un `Corto` que solo admite enteros',
      pasos: [
        {
          pieza: 'corto',
          texto: 'Donde ponía `Numero` pone `Entero`, y ya solo hay una manera de ser un `Corto`.',
        },
        { pieza: 'rival', texto: 'A `Entero` le sigue faltando la ficha del tamaño.' },
        {
          pieza: 'primera',
          texto: 'El único renglón de `Corto` lleva la de la línea 5, y no queda ningún hueco vacío.',
        },
        {
          pieza: 'funciones',
          texto:
            'Gana `Corto`, porque ya no hay ninguna manera de cumplirlo en la que falte la ficha de los enteros.',
        },
      ],
    },
    {
      id: 'con-un-double',
      titulo: 'Con un 1.5',
      pasos: [
        {
          pieza: 'llamada',
          texto: 'Un 1.5 es un número con coma de ocho bytes, y cada ficha dice si lo cumple.',
        },
        {
          pieza: 'y',
          texto: 'En `Corto` tienen que cumplirse los dos lados del `&&`, y el del tamaño dice que no.',
        },
        {
          pieza: 'funciones',
          texto: 'Su función se retira, y la llamada se va con la única que queda sin comparar nada.',
        },
      ],
    },
    {
      id: 'con-un-texto',
      titulo: 'Con un texto',
      pasos: [
        {
          pieza: 'llamada',
          texto:
            'A la función le llega la dirección del texto, que ocupa ocho bytes, y ninguna ficha contesta que sí.',
        },
        { pieza: 'funciones', texto: 'Las dos funciones se retiran.' },
        {
          pieza: 'resultado',
          texto: 'El error ya no habla de empates. Dice que no hay ninguna función para esa llamada.',
        },
      ],
    },
    {
      id: 'sin-condicion',
      titulo: 'Contra una que no pide nada',
      pasos: [
        { pieza: 'rival', texto: 'A la otra función le vale cualquier tipo, y su caja está vacía.' },
        { pieza: 'rival', texto: 'Sin fichas no puede llenar ninguno de los huecos de `Corto`.' },
        {
          pieza: 'primera',
          texto:
            'Al revés no hay ni huecos. `Corto` pide todo lo que pide la otra, porque la otra no pide nada.',
        },
        {
          pieza: 'funciones',
          texto: 'Gana `Corto`, y ganaría con cualquier otra condición que cumpliera el 7.',
        },
      ],
    },
    {
      id: 'piden-lo-mismo',
      titulo: 'Con un `Corto` que pide lo mismo que `Numero`',
      pasos: [
        {
          pieza: 'corto',
          texto: '`Corto` es ahora otro nombre de `Numero`, y dentro lleva las mismas dos fichas.',
        },
        { pieza: 'rival', texto: 'Los renglones de `Numero` llenan todos los huecos de `Corto`.' },
        { pieza: 'primera', texto: 'Y los de `Corto`, todos los de `Numero`.' },
        {
          pieza: 'resultado',
          texto: 'Las dos lo piden todo, y eso también es un empate. Que se llamen de otra manera no cuenta.',
        },
      ],
    },
    {
      id: 'escrito-a-mano',
      titulo: 'Contra la pregunta de `Entero`, copiada en otra línea',
      pasos: [
        { pieza: 'rival', texto: 'La otra función no usa `Entero`. Ha copiado su pregunta en la línea 16.' },
        {
          pieza: 'rival',
          texto:
            'Su ficha pone lo mismo que la de `Corto`, pero el hueco es para la de la línea 5 y no entra.',
        },
        {
          pieza: 'primera',
          texto: 'Con las de `Corto` pasa igual, porque la que hace falta es la de la línea 16.',
        },
        {
          pieza: 'resultado',
          texto:
            'Es la misma pregunta escrita en dos sitios. Para el compilador son dos, y la llamada es ambigua.',
        },
      ],
    },
    {
      id: 'encerrado',
      titulo: 'Con la condición dentro de un `bool(…)`',
      pasos: [
        {
          pieza: 'y',
          texto:
            'La definición de `Corto` va entera dentro de un `bool(…)`. El compilador no lo abre, y se queda con una sola ficha.',
        },
        {
          pieza: 'rival',
          texto: 'Esa ficha no la tiene `Numero`, y sus dos renglones se quedan con el hueco vacío.',
        },
        {
          pieza: 'primera',
          texto:
            'A `Corto` le pasa lo mismo, porque nadie mira si dentro de la suya está lo que pide `Numero`.',
        },
        {
          pieza: 'resultado',
          texto: '`Corto` admite los mismos tipos que antes, y aun así la llamada es ambigua.',
        },
      ],
    },
    {
      id: 'ocho-bytes',
      titulo: 'Contra una que pide ocho bytes o menos',
      pasos: [
        { pieza: 'rival', texto: 'Ahora la otra pide ocho bytes o menos, y lo pregunta en la línea 3.' },
        { pieza: 'rival', texto: 'Con esa ficha no se llena ningún hueco de `Corto`.' },
        {
          pieza: 'primera',
          texto:
            'Lo que cabe en cuatro bytes cabe en ocho, pero el compilador no echa esa cuenta. Busca la ficha de la línea 3, y `Corto` no la tiene.',
        },
        {
          pieza: 'resultado',
          texto:
            'Son dos preguntas distintas, así que ninguna función pide lo de la otra y la llamada es ambigua.',
        },
      ],
    },
    {
      id: 'mediano-dentro',
      titulo: 'Con `Mediano` dentro de `Corto`',
      pasos: [
        {
          pieza: 'tamano',
          texto:
            '`Corto` lleva ahora dentro la condición de la otra, aunque para saber qué tipos entran no haría falta.',
        },
        {
          pieza: 'rival',
          texto: '`Mediano` no pregunta si cabe en cuatro bytes, y ese hueco se queda vacío.',
        },
        {
          pieza: 'primera',
          texto: 'La ficha de `Mediano` es la de la línea 3 en las dos funciones, y entra en su hueco.',
        },
        {
          pieza: 'funciones',
          texto:
            'Gana `Corto`, y eso que el compilador sigue sin saber que lo que cabe en cuatro cabe en ocho.',
        },
      ],
    },
    {
      id: 'sin-coma',
      titulo: 'Con un `Corto` que pide que no haya coma',
      pasos: [
        {
          pieza: 'coma',
          texto:
            'La línea 11 ya no pregunta por el tamaño. Pone `!ConComa<T>`, y como un `!` no se desmonta, sale una ficha nueva.',
        },
        { pieza: 'rival', texto: '`Entero` no la tiene, y le queda un hueco vacío.' },
        { pieza: 'primera', texto: 'El primer renglón de `Corto` lleva la ficha de los enteros.' },
        {
          pieza: 'segunda',
          texto:
            'En el segundo hay que tener coma y no tenerla. No hay tipo que lo cumpla, pero el compilador no se da cuenta y lo prueba como cualquier otro.',
        },
        {
          pieza: 'resultado',
          texto:
            'Por culpa de ese renglón a `Corto` le falta algo. La llamada es ambigua, y lo sería también si se pidiera además el tamaño.',
        },
      ],
    },
    {
      id: 'al-reves',
      titulo: 'Con el tamaño delante',
      pasos: [
        { pieza: 'y', texto: 'Las dos partes del `&&` han cambiado de sitio, y el tamaño va delante.' },
        { pieza: 'rival', texto: 'A `Numero` le falta la misma ficha que antes.' },
        {
          pieza: 'primera',
          texto: 'Los renglones de `Corto` llevan las de siempre en otro orden, y llenan los mismos huecos.',
        },
        {
          pieza: 'funciones',
          texto: 'Gana `Corto`, porque al comparar da igual en qué orden estén escritas.',
        },
      ],
    },
  ],
};

export default lamina;
