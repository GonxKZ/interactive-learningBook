import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-sfinae-poda-candidatas',
  titulo: 'Un fallo que se perdona y otro que no',
  pregunta: '¿Por qué una plantilla que falla a veces se retira y a veces para la compilación?',
  omite: [
    'La palabra `typename`, que en el programa va delante de `T::value_type` y aquí no cabe.',
    'El `= nullptr` del último parámetro de `medir`, con el que se la puede llamar dándole una sola cosa.',
    'Cómo se elige entre las que quedan, que se ve en la lámina «De cuatro funciones a una».',
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§13.10.3.1' },
    { recurso: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020', lugar: '§4.5.1' },
    { recurso: '07-book-2016-wikibooks-more-cpp-idioms', lugar: 'págs. 215 y 216' },
  ],
  piezas: [
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'ilustracion',
      queEs: 'Lo que se ha escrito en el programa. En el papel, `medir(7)` atrás y `envolver(7)` delante.',
      porQue: 'De lo que va entre paréntesis sale el tipo.',
      sinElla: 'No habría nada que deducir.',
    },
    {
      id: 'deduce',
      padre: null,
      nombre: 'El tipo que se deduce',
      categoria: 'norma',
      queEs: 'Un taco con el tipo que le toca a `T`, y debajo uno igual para cada hueco.',
      porQue: 'La plantilla está escrita para un tipo cualquiera, y aquí se sabe cuál.',
      termino: 'deduccion-de-argumentos-de-plantilla',
      cita: { recurso: CPP23, lugar: '§13.10.3.6, párr. 2' },
    },
    {
      id: 'sustituye',
      padre: null,
      nombre: 'La declaración, con huecos',
      categoria: 'norma',
      queEs: 'Lo que la plantilla dice de sí misma antes de la llave, con un hueco en cada `T`.',
      porQue: 'Hay que rellenarla para saber si a la función se la puede llamar.',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 7' },
    },
    {
      id: 'sustituye/plantilla',
      padre: 'sustituye',
      nombre: 'La lista de la plantilla',
      categoria: 'norma',
      queEs: 'Lo que va entre `<` y `>`, y la condición, si la lleva.',
      porQue: 'Es lo primero que se rellena.',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 5' },
    },
    {
      id: 'sustituye/fuera',
      padre: 'sustituye',
      nombre: 'Lo que devuelve',
      categoria: 'norma',
      queEs: 'El tipo que va delante del nombre.',
      porQue: 'Está antes que los parámetros, y se rellena antes.',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 7' },
    },
    {
      id: 'sustituye/parametros',
      padre: 'sustituye',
      nombre: 'Los parámetros',
      categoria: 'norma',
      queEs: 'Lo que recibe, uno por renglón.',
      porQue: 'De ellos sale `T`, y después hay que rellenarlos con ella.',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 7' },
    },
    {
      id: 'vista',
      padre: null,
      nombre: 'Lo que no encaja',
      categoria: 'norma',
      queEs: 'El renglón que no significa nada con ese tipo, y el motivo.',
      porQue: 'Un `int` no tiene dentro ningún `value_type`.',
      termino: 'sfinae',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 8' },
    },
    {
      id: 'retirada',
      padre: null,
      nombre: 'Se retira',
      categoria: 'norma',
      queEs: 'La plantilla deja de contar para esta llamada, y no se avisa.',
      porQue: 'Puede haber otra que sirva.',
      cita: { recurso: CPP23, lugar: '§13.10.4, párr. 1' },
    },
    {
      id: 'otra',
      padre: null,
      nombre: 'La otra función',
      categoria: 'ilustracion',
      queEs: 'Se llama igual y acepta lo que sea, porque lleva puntos suspensivos.',
      porQue: 'Es la peor manera de recibir algo, y solo gana si no hay nadie más.',
      cita: { recurso: CPP23, lugar: '§12.2.4.3, párr. 2' },
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo, en su cajón',
      categoria: 'norma',
      queEs: 'Lo que hace la función, lo que va entre las llaves.',
      porQue: 'No se abre hasta que la plantilla ha ganado.',
      cita: { recurso: CPP23, lugar: '§13.9.2, párr. 5' },
    },
    {
      id: 'dentro',
      padre: null,
      nombre: 'Otra plantilla que hay que rellenar',
      categoria: 'norma',
      queEs: '`Envoltorio<int>`, una clase que no estaba hecha.',
      porQue: 'Hasta que no se rellena no se sabe qué es su `tipo`.',
      sinElla: 'No se sabría qué devuelve `envolver`.',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, nota 6' },
    },
    {
      id: 'dentro/pide',
      padre: 'dentro',
      nombre: 'Lo que pide',
      categoria: 'ilustracion',
      queEs: 'Que el tipo ocupe 8 bytes o más.',
      porQue: 'Si no los ocupa, su `static_assert` para la compilación.',
    },
    {
      id: 'error',
      padre: null,
      nombre: 'No compila',
      categoria: 'norma',
      queEs: 'Se acaba aquí, y no hay programa.',
      porQue: 'El fallo no está en la declaración, o no queda a quién llamar.',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 8' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'llamada', hacia: 'deduce', explicacion: 'De lo que se da sale el tipo.' },
    { tipo: 'alimenta', desde: 'deduce', hacia: 'sustituye', explicacion: 'Un taco para cada hueco.' },
    {
      tipo: 'precede',
      desde: 'sustituye/plantilla',
      hacia: 'sustituye/fuera',
      explicacion: 'Se rellena en el orden en que está escrito.',
    },
    {
      tipo: 'precede',
      desde: 'sustituye/fuera',
      hacia: 'sustituye/parametros',
      explicacion: 'Si falla lo de delante, a los parámetros no se llega.',
    },
    {
      tipo: 'alimenta',
      desde: 'sustituye/parametros',
      hacia: 'vista',
      explicacion: 'En `medir(7)`, lo que no encaja es el segundo parámetro.',
    },
    { tipo: 'controla', desde: 'vista', hacia: 'retirada', explicacion: 'Retira a la plantilla.' },
    {
      tipo: 'precede',
      desde: 'retirada',
      hacia: 'otra',
      explicacion: 'Se sigue con las demás que se llaman igual.',
    },
    {
      tipo: 'compite',
      desde: 'sustituye',
      hacia: 'otra',
      explicacion: 'Si la plantilla no falla, gana, porque recibe mejor lo que se le da.',
    },
    {
      tipo: 'precede',
      desde: 'sustituye',
      hacia: 'cuerpo',
      explicacion: 'Primero se elige con la declaración, y después se rellena el cuerpo.',
    },
    {
      tipo: 'necesita',
      desde: 'sustituye/fuera',
      hacia: 'dentro',
      explicacion: 'En `envolver`, lo que devuelve está dentro de otra plantilla.',
    },
    {
      tipo: 'controla',
      desde: 'dentro/pide',
      hacia: 'error',
      explicacion: 'Si no se cumple, para la compilación.',
    },
    {
      tipo: 'controla',
      desde: 'cuerpo',
      hacia: 'error',
      explicacion: 'Un fallo en el cuerpo llega tarde para retirar a nadie.',
    },
  ],
  recorridos: [
    {
      id: 'un-siete',
      titulo: '`medir(7)` se retira',
      pasos: [
        {
          pieza: 'llamada',
          texto: 'Se mide un 7. Hay una plantilla que se llama `medir` y otra función que acepta lo que sea.',
        },
        { pieza: 'deduce', texto: 'Un 7 es un `int`, y eso es `T`. Sale un taco para cada hueco.' },
        {
          pieza: 'sustituye/parametros',
          texto: 'Los huecos se rellenan de arriba abajo, y en el último queda `int::value_type`.',
        },
        {
          pieza: 'vista',
          texto:
            'Un `int` no es una clase y no lleva ningún nombre dentro, así que ese renglón no dice nada.',
        },
        {
          pieza: 'retirada',
          texto: 'Como el fallo está en la declaración, la plantilla se retira y nadie avisa.',
        },
        { pieza: 'otra', texto: 'Queda la de los puntos suspensivos, que con un 7 puede, y se llama a esa.' },
      ],
    },
    {
      id: 'un-vector',
      titulo: 'Con un vector, la plantilla encaja',
      pasos: [
        { pieza: 'llamada', texto: 'Se miden unas notas, que están en un vector de `int`.' },
        { pieza: 'deduce', texto: '`T` es `std::vector<int>`, que aquí se escribe sin el `std::`.' },
        {
          pieza: 'sustituye/parametros',
          texto:
            'Un vector sí lleva dentro un `value_type`. Es `int`, y el renglón se queda en `int const*`.',
        },
        {
          pieza: 'otra',
          texto: 'Las dos pueden, y se descarta esta, porque unos puntos suspensivos son lo último.',
        },
        {
          pieza: 'cuerpo',
          texto: 'Ahora que ya se sabe que se va a usar, se abre el cuerpo de la plantilla y se compila.',
        },
      ],
    },
    {
      id: 'dos-tipos',
      titulo: 'Dos tipos para una sola `T`',
      pasos: [
        {
          pieza: 'llamada',
          texto: 'La plantilla pide ahora dos cosas del mismo tipo, y se le dan un 7 y un 2.5.',
        },
        {
          pieza: 'deduce',
          texto: 'Por el 7, `T` tendría que ser `int`, y por el 2.5, `double`. No puede ser las dos cosas.',
        },
        {
          pieza: 'retirada',
          texto: 'Se retira antes de rellenar nada, porque no hay tipo con el que hacerlo.',
        },
        {
          pieza: 'otra',
          texto: 'La que queda no pregunta de qué tipo es cada cosa, y por eso se la puede llamar.',
        },
      ],
    },
    {
      id: 'en-la-lista',
      titulo: 'El fallo, en la lista de la plantilla',
      pasos: [
        {
          pieza: 'deduce',
          texto:
            'Otra vez un 7, y el `value_type` cambiado de sitio. Ahora está en la lista de la plantilla.',
        },
        {
          pieza: 'sustituye/plantilla',
          texto: 'La lista se rellena lo primero, y queda `int::value_type = 0`.',
        },
        { pieza: 'vista', texto: 'Falla ahí, y a los dos renglones de debajo ya no se llega.' },
        {
          pieza: 'retirada',
          texto: 'La lista es parte de la declaración, así que se retira y se llama a la otra.',
        },
      ],
    },
    {
      id: 'en-lo-que-devuelve',
      titulo: 'El fallo, en lo que devuelve',
      pasos: [
        { pieza: 'deduce', texto: 'Ahora lo que depende de `value_type` es lo que devuelve la función.' },
        { pieza: 'sustituye/fuera', texto: 'Se pone el `int` y queda `int::value_type`.' },
        {
          pieza: 'vista',
          texto: 'No existe. El parámetro no tenía nada malo, pero ya no se mira y se queda con su `T`.',
        },
        {
          pieza: 'retirada',
          texto:
            'Lo que devuelve también es parte de la declaración, así que se retira y se llama a la otra.',
        },
      ],
    },
    {
      id: 'una-expresion',
      titulo: 'Pedirle el `size()` a un número',
      pasos: [
        {
          pieza: 'deduce',
          texto: 'Esta devuelve lo mismo que devuelva el `size()` de un `T`, y se le da un 7.',
        },
        { pieza: 'sustituye/fuera', texto: 'Hay que averiguar de qué tipo sería `int().size()`.' },
        { pieza: 'vista', texto: 'Un `int` no tiene métodos, y se sabe sin ejecutar nada.' },
        {
          pieza: 'retirada',
          texto: 'Las expresiones de la declaración cuentan igual que los tipos. Se retira, y va la otra.',
        },
      ],
    },
    {
      id: 'privado',
      titulo: 'Lo tiene, pero es privado',
      pasos: [
        { pieza: 'llamada', texto: 'Se mide una `Hucha`, una clase que tiene un `value_type` privado.' },
        { pieza: 'deduce', texto: '`T` es `Hucha`.' },
        { pieza: 'sustituye/parametros', texto: 'Queda `Hucha::value_type`, y ese nombre existe.' },
        {
          pieza: 'vista',
          texto: 'Desde fuera de la clase no se puede usar, y eso se mira aquí, al poner el tipo.',
        },
        {
          pieza: 'retirada',
          texto:
            'Cuenta como un fallo cualquiera, así que se retira, se llama a la otra y nadie dice por qué.',
        },
      ],
    },
    {
      id: 'sin-otra',
      titulo: 'Si no hay otra, el error lo cuenta todo',
      pasos: [
        { pieza: 'llamada', texto: 'El mismo 7, después de borrar la de los puntos suspensivos.' },
        { pieza: 'vista', texto: 'La plantilla falla donde fallaba.' },
        { pieza: 'retirada', texto: 'Se retira igual, y esta vez no queda ninguna.' },
        {
          pieza: 'error',
          texto:
            'No compila, porque no hay a quién llamar, y ahora sí se cuenta qué le faltaba a la plantilla.',
        },
      ],
    },
    {
      id: 'en-el-cuerpo',
      titulo: 'El fallo, en el cuerpo',
      pasos: [
        { pieza: 'deduce', texto: 'El `value_type` está ahora en el cuerpo, y el cajón sigue cerrado.' },
        { pieza: 'sustituye/parametros', texto: 'En la declaración todo encaja con un `int`.' },
        { pieza: 'otra', texto: 'La plantilla puede y recibe mejor el 7, así que esta se descarta.' },
        { pieza: 'cuerpo', texto: 'Al abrir el cajón para compilarlo aparece `int::value_type`.' },
        {
          pieza: 'error',
          texto: 'No compila, porque ya se había elegido y no se vuelve atrás a por la otra.',
        },
      ],
    },
    {
      id: 'en-el-valor-por-defecto',
      titulo: 'El fallo, en un valor por defecto',
      pasos: [
        { pieza: 'deduce', texto: 'Hay un segundo parámetro que, si no se da, vale `T::cuantos`.' },
        {
          pieza: 'sustituye/parametros',
          texto: 'Se rellena el primero. Al valor por defecto no se le pone el tipo hasta que hace falta.',
        },
        { pieza: 'otra', texto: 'Nada ha fallado, la plantilla gana y esta se descarta.' },
        {
          pieza: 'sustituye/parametros',
          texto: 'Para llamarla falta el segundo argumento, se va a por él y sale `int::cuantos`.',
        },
        {
          pieza: 'error',
          texto: 'No compila, porque cuando se ha visto el fallo la plantilla ya estaba elegida.',
        },
      ],
    },
    {
      id: 'con-el-segundo',
      titulo: 'Con `medir(7, 3)`, el valor por defecto no se mira',
      pasos: [
        { pieza: 'llamada', texto: 'La plantilla es la misma, y ahora se le dan las dos cosas que pide.' },
        {
          pieza: 'sustituye/parametros',
          texto:
            'Se rellena el primer parámetro. Lo que vale el segundo ya se sabe, y no hay que ir a buscarlo.',
        },
        { pieza: 'otra', texto: 'La plantilla puede con las dos y gana, así que esta se descarta.' },
        {
          pieza: 'cuerpo',
          texto:
            'Se compila el cuerpo y hay programa. El hueco de `T::cuantos` sigue vacío, porque nadie lo ha necesitado.',
        },
      ],
    },
    {
      id: 'uno-de-mas-adentro',
      titulo: '`envolver(7)` no compila',
      pasos: [
        {
          pieza: 'llamada',
          texto: 'Se envuelve un 7. También aquí hay una plantilla y otra función que acepta lo que sea.',
        },
        { pieza: 'deduce', texto: '`T` es `int`, que ocupa 4 bytes.' },
        {
          pieza: 'sustituye/fuera',
          texto: 'Queda `Envoltorio<int>::tipo`, y para saber qué es hay que ir a otra plantilla.',
        },
        { pieza: 'dentro', texto: 'Esa clase no estaba hecha, así que se rellena entera con el `int`.' },
        { pieza: 'dentro/pide', texto: 'Pide tipos de 8 bytes o más, y 4 no llega.' },
        {
          pieza: 'error',
          texto:
            'No compila, aunque la otra servía, porque el fallo está dentro de una clase que se estaba haciendo.',
        },
      ],
    },
    {
      id: 'de-ocho-bytes',
      titulo: 'Con un 7.0, la otra plantilla se rellena bien',
      pasos: [
        { pieza: 'llamada', texto: 'Se envuelve un 7.0, que es un `double` y ocupa 8 bytes.' },
        { pieza: 'sustituye/fuera', texto: 'Queda `Envoltorio<double>::tipo`, y hay que abrir la caja.' },
        { pieza: 'dentro/pide', texto: '8 llega a 8. La clase se hace, y su `tipo` es `double`.' },
        {
          pieza: 'sustituye/parametros',
          texto: 'Con eso ya se sabe qué devuelve, y se rellena el parámetro.',
        },
        { pieza: 'otra', texto: 'La plantilla no ha fallado y gana, así que esta se descarta.' },
        { pieza: 'cuerpo', texto: 'Se abre el cuerpo, que devuelve lo que le han dado.' },
      ],
    },
    {
      id: 'la-caja-vacia',
      titulo: 'Si la caja sale vacía, se perdona',
      pasos: [
        {
          pieza: 'sustituye/fuera',
          texto: '`Envoltorio` se ha escrito de otra manera, y con un tipo pequeño no lleva nada dentro.',
        },
        { pieza: 'dentro', texto: 'Se rellena con el `int` sin ningún problema, y sale una clase vacía.' },
        {
          pieza: 'vista',
          texto: 'Se le pide su `tipo` y no lo tiene. El fallo está ahora en este renglón.',
        },
        { pieza: 'retirada', texto: 'Este sí es de la declaración, y la plantilla se retira.' },
        {
          pieza: 'otra',
          texto:
            'Se llama a la otra, porque la clase no ha protestado y lo que ha fallado ha sido pedirle algo.',
        },
      ],
    },
    {
      id: 'la-condicion-antes',
      titulo: 'La condición, antes de abrir la caja',
      pasos: [
        {
          pieza: 'deduce',
          texto: 'La plantilla lleva ahora escrito qué tipos quiere, los de 8 bytes o más.',
        },
        {
          pieza: 'sustituye/plantilla',
          texto: 'Se comprueba en cuanto se sabe `T`, antes que lo que devuelve. 4 no llega a 8.',
        },
        {
          pieza: 'dentro',
          texto: 'La plantilla se retira con la caja todavía cerrada, y nadie ha hecho `Envoltorio<int>`.',
        },
        {
          pieza: 'otra',
          texto: 'Se llama a la otra, y compila porque la clase que no se podía hacer no ha hecho falta.',
        },
      ],
    },
  ],
};

export default lamina;
