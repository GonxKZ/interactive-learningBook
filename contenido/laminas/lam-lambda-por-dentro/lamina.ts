import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const HOPL4 = '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020';

const lamina: Lamina = {
  id: 'lam-lambda-por-dentro',
  titulo: 'Una lambda por dentro',
  pregunta: '¿Qué escribe el compilador cuando escribes una lambda?',
  omite: [
    'Las lambdas con `auto` en los parámetros, que dan un `operator()` que es plantilla.',
    'Las capturas de `this` y `*this`.',
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§7.5.5.1' },
    { recurso: CPP23, lugar: '§7.5.5.2' },
    { recurso: CPP23, lugar: '§7.5.5.3' },
    { recurso: HOPL4, lugar: '§4.3.1' },
  ],
  piezas: [
    {
      id: 'lambda',
      padre: null,
      nombre: 'La lambda',
      categoria: 'norma',
      queEs: 'Una función escrita en el sitio en que hace falta. Esta suma lo que pasa de un tope.',
      porQue:
        'Así se lee lo que hace sin ir a buscarlo a otra parte, y puede usar las variables de alrededor.',
      termino: 'expresion-lambda',
      cita: { recurso: CPP23, lugar: '§7.5.5.1, párr. 1' },
    },
    {
      id: 'lambda/copia',
      padre: 'lambda',
      nombre: 'El `tope` de los corchetes',
      categoria: 'norma',
      queEs: 'Una captura por copia.',
      porQue: 'El tope lo elige quien crea la lambda, y quien la llama no tiene que saberlo.',
      termino: 'captura',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 10' },
    },
    {
      id: 'lambda/referencia',
      padre: 'lambda',
      nombre: 'El `&total`',
      categoria: 'norma',
      queEs: 'Una captura por referencia.',
      porQue: 'Las sumas tienen que verse fuera, y para eso hay que hacerlas en la variable de fuera.',
      termino: 'captura',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 12' },
    },
    {
      id: 'lambda/parametros',
      padre: 'lambda',
      nombre: 'Los parámetros',
      categoria: 'norma',
      queEs: '`(double x)`, lo que se le da en cada llamada.',
      porQue: 'Con ellos, la misma lambda sirve para muchos números.',
      cita: { recurso: CPP23, lugar: '§7.5.5.1, párr. 5' },
    },
    {
      id: 'lambda/cuerpo',
      padre: 'lambda',
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'Lo que se hace cada vez que se la llama.',
      porQue: 'Suele ser corto, y así se lee en el mismo sitio en que se usa.',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 11' },
    },
    {
      id: 'clase',
      padre: null,
      nombre: 'La clase',
      categoria: 'norma',
      queEs: 'Lo que escribe el compilador, una distinta para cada lambda.',
      porQue: 'Con ella, una función que se lleva variables es un objeto como cualquier otro.',
      termino: 'tipo-de-clausura',
      cita: { recurso: CPP23, lugar: '§7.5.5.2, párr. 1' },
    },
    {
      id: 'clase/miembro-copia',
      padre: 'clase',
      nombre: '`double tope;`',
      categoria: 'norma',
      queEs: 'Un miembro del mismo tipo que la variable.',
      porQue: 'Cada captura por copia necesita un sitio en el que guardar lo copiado.',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 10' },
    },
    {
      id: 'clase/miembro-referencia',
      padre: 'clase',
      nombre: '`double& total;`',
      categoria: 'implementacion',
      queEs: 'Un miembro que dice dónde está la variable.',
      porQue: 'Con él, la función sabe a qué variable tiene que ir.',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 12' },
    },
    {
      id: 'clase/operador',
      padre: 'clase',
      nombre: '`operator()(double x) const`',
      categoria: 'norma',
      queEs: 'La función que se ejecuta al llamar a la lambda.',
      porQue:
        'Gracias a ella, `sumar(12)` se escribe como una llamada corriente aunque `sumar` sea un objeto.',
      termino: 'objeto-funcion',
      cita: { recurso: CPP23, lugar: '§7.5.5.2, párrs. 3 y 5' },
    },
    {
      id: 'objeto',
      padre: null,
      nombre: 'El objeto',
      categoria: 'observacion',
      queEs: 'Lo que ocupa `sumar` en la memoria, que son 16 bytes.',
      porQue: 'Es lo que se guarda en una variable, se copia y se le pasa a otra función.',
      cita: { recurso: CPP23, lugar: '§7.5.5.1, párr. 2' },
    },
    {
      id: 'objeto/copia',
      padre: 'objeto',
      nombre: 'El tope del objeto',
      categoria: 'observacion',
      queEs: 'Ocho bytes con el número que tenía `tope` al crear la lambda.',
      porQue: 'Así la lambda no depende de lo que le pase después a la variable.',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 15' },
    },
    {
      id: 'objeto/direccion',
      padre: 'objeto',
      nombre: 'La dirección de `total`',
      categoria: 'observacion',
      queEs: 'Otros ocho bytes, con la dirección de la variable.',
      porQue: 'Con ella, lo que se suma dentro se ve fuera.',
    },
    {
      id: 'llamada',
      padre: null,
      nombre: 'El programa',
      categoria: 'ilustracion',
      queEs: 'Las líneas que se van ejecutando, con lo que devuelve cada llamada.',
      porQue: 'Entre crear la lambda y llamarla pueden pasar cosas, y ahí se ve qué parte de ellas le llega.',
    },
    {
      id: 'tope',
      padre: null,
      nombre: 'El `tope` de fuera',
      categoria: 'ilustracion',
      queEs: 'Una variable de la función que crea la lambda. Empieza valiendo 10.',
      porQue: 'Se cambia a mitad del programa, y así se ve si a la lambda le llega el cambio.',
    },
    {
      id: 'total',
      padre: null,
      nombre: 'El `total` de fuera',
      categoria: 'ilustracion',
      queEs: 'La otra variable, en la que se va sumando.',
      porQue: 'Está fuera para que la cuenta se pueda leer sin preguntarle a la lambda.',
      termino: 'referencia-colgante',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 16' },
    },
  ],
  relaciones: [
    { tipo: 'traduce', desde: 'lambda', hacia: 'clase', explicacion: 'De una expresión sale una clase.' },
    { tipo: 'traduce', desde: 'lambda/copia', hacia: 'clase/miembro-copia', explicacion: 'Da un miembro.' },
    {
      tipo: 'traduce',
      desde: 'lambda/referencia',
      hacia: 'clase/miembro-referencia',
      explicacion: 'Da una referencia.',
    },
    {
      tipo: 'traduce',
      desde: 'lambda/parametros',
      hacia: 'clase/operador',
      explicacion: 'Son los de la función.',
    },
    { tipo: 'traduce', desde: 'lambda/cuerpo', hacia: 'clase/operador', explicacion: 'Es su cuerpo.' },
    { tipo: 'describe', desde: 'clase', hacia: 'objeto', explicacion: 'Dice qué lleva dentro.' },
    {
      tipo: 'describe',
      desde: 'clase/miembro-copia',
      hacia: 'objeto/copia',
      explicacion: 'Aquí se guarda.',
    },
    {
      tipo: 'describe',
      desde: 'clase/miembro-referencia',
      hacia: 'objeto/direccion',
      explicacion: 'Y aquí, la dirección.',
    },
    { tipo: 'copia', desde: 'tope', hacia: 'objeto/copia', explicacion: 'Se copia al crear la lambda.' },
    { tipo: 'apunta', desde: 'objeto/direccion', hacia: 'total', explicacion: 'Dice dónde está.' },
    { tipo: 'alimenta', desde: 'llamada', hacia: 'clase/operador', explicacion: 'Le da el número.' },
    { tipo: 'alimenta', desde: 'objeto/copia', hacia: 'clase/operador', explicacion: 'Con él se compara.' },
    { tipo: 'alimenta', desde: 'clase/operador', hacia: 'total', explicacion: 'Ahí suma.' },
  ],
  recorridos: [
    {
      id: 'compilarla',
      titulo: 'Al compilar, una clase',
      pasos: [
        { pieza: 'lambda', texto: 'El compilador llega a esta lambda y escribe una clase para ella.' },
        {
          pieza: 'clase/miembro-copia',
          texto: 'De `tope` sale un miembro de su mismo tipo, `double`, en el que se guardará el número.',
        },
        {
          pieza: 'clase/miembro-referencia',
          texto:
            'De `&total` sale una referencia. Así lo hacen GCC y Clang, y la norma deja que otro compilador lo haga de otra manera.',
        },
        {
          pieza: 'clase/operador',
          texto:
            'Los parámetros y el cuerpo van a una función que se llama `operator()`. Acaba en `const` porque nadie ha escrito `mutable`.',
        },
      ],
    },
    {
      id: 'crearla',
      titulo: 'Al ejecutar esa línea, un objeto',
      pasos: [
        {
          pieza: 'lambda',
          texto:
            'El programa llega a esa línea y hay que hacer un objeto de la clase. Lo que va entre las llaves no se ejecuta todavía.',
        },
        {
          pieza: 'objeto/copia',
          texto:
            'Como `tope` va a secas, se copia lo que vale en ese momento, y desde entonces ese 10 es del objeto.',
        },
        {
          pieza: 'objeto/direccion',
          texto: '`total` lleva un `&`, así que en vez de copiar el 0 se guarda dónde está la variable.',
        },
        {
          pieza: 'objeto',
          texto:
            '`sumar` ocupa 16 bytes, ocho por cada captura. De la función no lleva nada, porque con saber de qué clase es ya se sabe a cuál hay que llamar.',
        },
      ],
    },
    {
      id: 'llamarla',
      titulo: 'Llamarla con un 12 y con un 3',
      pasos: [
        { pieza: 'llamada', texto: 'El programa llega a `sumar(12)`, y el 12 sale hacia la función.' },
        {
          pieza: 'clase/operador',
          texto:
            'Allí dentro el 12 se llama `x`. Con él llega algo que no se ve en la llamada, dónde está el objeto, porque sin eso no habría manera de encontrar el tope.',
        },
        { pieza: 'objeto/copia', texto: 'El tope se lee del objeto. Como 12 pasa de 10, hay que sumar.' },
        {
          pieza: 'total',
          texto:
            'La función sigue la dirección y suma en la variable de fuera, que pasa de 0 a 12. Eso es también lo que devuelve.',
        },
        { pieza: 'clase/operador', texto: 'Con un 3 se mira el mismo tope, y esta vez no pasa.' },
        { pieza: 'llamada', texto: 'Como no se ha sumado nada, la llamada devuelve el 12 que ya había.' },
      ],
    },
    {
      id: 'tope-nuevo',
      titulo: 'Cambiar `tope` después de crearla',
      pasos: [
        {
          pieza: 'tope',
          texto:
            'Se pone un 20 en la variable. En el objeto sigue el 10, porque lo que se copió fue el número.',
        },
        {
          pieza: 'clase/operador',
          texto:
            'Se llama con 15, y la función lo compara con el tope que lleva el objeto, que sigue siendo 10.',
        },
        {
          pieza: 'total',
          texto:
            'Se suman los 15 y sale 27. Con el 20 no se habría sumado nada, pero la lambda no ha vuelto a mirar esa variable.',
        },
      ],
    },
    {
      id: 'por-referencia',
      titulo: 'Con `&tope`',
      pasos: [
        {
          pieza: 'lambda/copia',
          texto: 'Con un `&` delante, de `tope` se guarda también dónde está, y del objeto salen dos cables.',
        },
        { pieza: 'tope', texto: 'Se pone el 20, y en el objeto no hay ningún 10 que se quede atrás.' },
        {
          pieza: 'clase/operador',
          texto: 'Para comparar el 15, la función va a buscar el tope a la variable, y allí hay un 20.',
        },
        {
          pieza: 'llamada',
          texto: 'Como 15 no pasa de 20, no se suma nada. Con la copia salía 27, y ahora sale 12.',
        },
      ],
    },
    {
      id: 'por-copia',
      titulo: 'Con `total` sin el `&`',
      pasos: [
        {
          pieza: 'lambda/referencia',
          texto:
            'Sin el `&`, el compilador escribe para `total` un miembro como el de `tope`, con su número.',
        },
        {
          pieza: 'clase/operador',
          texto:
            'La función quiere sumar ahí y no puede, porque acaba en `const` y no le está permitido cambiar su objeto.',
        },
        {
          pieza: 'llamada',
          texto:
            'El programa no compila, y menos mal. La suma se habría quedado en una copia, y la variable de fuera no se habría enterado.',
        },
      ],
    },
    {
      id: 'olvidada',
      titulo: 'Olvidarse de `tope`',
      pasos: [
        {
          pieza: 'lambda/copia',
          texto:
            'Entre los corchetes solo se ha puesto `&total`. En el cuerpo se usan las dos variables, así que falta una.',
        },
        {
          pieza: 'clase/miembro-copia',
          texto:
            'El compilador hace un miembro por cada captura, y para el tope no hay ninguna. Si lo añadiera por su cuenta tendría que elegir entre una copia y la variable de fuera, y eso le toca a quien escribe la lambda.',
        },
        {
          pieza: 'clase/operador',
          texto:
            'En `x > tope`, la `x` es el parámetro. `tope` no es un parámetro ni un miembro, y la función no sabe a qué se refiere.',
        },
        {
          pieza: 'llamada',
          texto:
            'El programa no compila, y GCC dice el nombre de la que falta. Se arregla poniendo entre los corchetes `tope` o `&tope`, según se quiera la copia o la de fuera.',
        },
      ],
    },
    {
      id: 'con-mutable',
      titulo: 'Con `total` sin el `&` y con `mutable`',
      pasos: [
        {
          pieza: 'lambda/parametros',
          texto:
            'Detrás de los parámetros se escribe `mutable`, y a la función de la clase se le va el `const`.',
        },
        {
          pieza: 'clase/operador',
          texto: 'Ya puede cambiar lo que hay en su objeto. Llega un 12, y pasa de 10.',
        },
        { pieza: 'objeto/direccion', texto: 'Los 12 se suman en el `total` que va dentro del objeto.' },
        {
          pieza: 'total',
          texto:
            'Tras llamarla con 15 devuelve 27, y fuera sigue habiendo un 0, porque a esa variable no la ha tocado nadie.',
        },
      ],
    },
    {
      id: 'un-valor-nuevo',
      titulo: 'Con un tope que no sale de ninguna variable',
      pasos: [
        {
          pieza: 'lambda/copia',
          texto:
            'Entre los corchetes se puede inventar un miembro y decir cuánto vale. Este también se llama `tope`, y vale 20.',
        },
        {
          pieza: 'clase/operador',
          texto:
            'El 12 se compara con ese 20. En el cuerpo, `tope` es el del objeto, aunque fuera haya otro.',
        },
        { pieza: 'llamada', texto: 'Como 12 no pasa de 20, no se suma nada y la llamada devuelve 0.' },
      ],
    },
    {
      id: 'copiarla',
      titulo: 'Copiarla en otra variable',
      pasos: [
        {
          pieza: 'objeto',
          texto: 'Se copian los 16 bytes, y en `otra` hay también un 10 y la dirección de `total`.',
        },
        { pieza: 'total', texto: 'Se llama a `sumar` con un 12, y suma en la variable de fuera.' },
        {
          pieza: 'clase/operador',
          texto:
            'Al llamar a `otra` se ejecuta la misma función. Lo que cambia es a qué objeto le pide el tope.',
        },
        {
          pieza: 'llamada',
          texto:
            'Sale 27, porque los dos objetos tienen la misma dirección y las dos llamadas han sumado en la misma variable.',
        },
      ],
    },
    {
      id: 'copiar-la-mutable',
      titulo: 'Copiar la que lleva la cuenta dentro',
      pasos: [
        { pieza: 'objeto', texto: 'Se copian también 16 bytes, pero esta vez son un 10 y un 0.' },
        { pieza: 'objeto/direccion', texto: '`sumar(12)` suma en su `total`. El de la copia sigue a 0.' },
        {
          pieza: 'llamada',
          texto:
            '`otra(15)` suma en el suyo y devuelve 15. Hay dos cuentas distintas, y en la variable de fuera sigue el 0.',
        },
      ],
    },
    {
      id: 'sin-capturas',
      titulo: 'Sin nada entre los corchetes',
      pasos: [
        {
          pieza: 'lambda',
          texto:
            'Esta solo dice si un número pasa de 10. El 10 está escrito en el cuerpo, y de fuera no usa nada.',
        },
        {
          pieza: 'objeto',
          texto:
            'La clase no tiene miembros. El objeto ocupa un byte de todas formas, para que el que vaya detrás no empiece en la misma dirección.',
        },
        {
          pieza: 'clase/operador',
          texto:
            'Como no hay nada que buscar en el objeto, para llamarla basta con saber dónde está el código, y se puede guardar en un puntero a función.',
        },
      ],
    },
    {
      id: 'demasiado-tarde',
      titulo: 'Llamarla cuando `total` ya no existe',
      pasos: [
        {
          pieza: 'total',
          texto:
            'La lambda se ha guardado fuera del bloque, y el bloque ha acabado. El 10 lo lleva dentro, pero el cable llega a un sitio en el que ya no hay ningún `total`.',
        },
        {
          pieza: 'llamada',
          texto: 'Se llama con 15, y como ese sitio está libre, el compilador lo aprovecha para dejar el 15.',
        },
        {
          pieza: 'clase/operador',
          texto:
            'El 15 pasa de 10. La función sigue la dirección y suma en lo que haya, sin saber que es otra cosa.',
        },
        {
          pieza: 'total',
          texto:
            'Había un 15, y sale 30. Es lo que da GCC 15 con `-O2`. Sin optimizar nadie ha usado el sitio, sale 27 y parece que todo va bien.',
        },
      ],
    },
  ],
};

export default lamina;
