import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const BUENOS = '08-paper-2017-stroustrup-p0557r1-good-concepts';

const lamina: Lamina = {
  id: 'lam-anatomia-de-un-concepto',
  titulo: 'Un concepto a la entrada de una plantilla',
  pregunta: '¿En qué momento se sabe que `Compra` no sirve?',
  omite: [
    'Cómo se elige entre dos funciones que se llaman igual, si las dos pueden.',
    'Los conceptos que trae la biblioteca, y los que se hacen juntando otros.',
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§13.5' },
    { recurso: CPP23, lugar: '§7.5.7' },
    { recurso: BUENOS, lugar: '«Abstract» y §8.2' },
  ],
  piezas: [
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'ilustracion',
      queEs: '`total(compras)`, con un vector en el que hay dos compras.',
      porQue: 'Es la línea que ha escrito quien usa la plantilla, y la única que puede corregir.',
    },
    {
      id: 'deduce',
      padre: null,
      nombre: 'El tipo',
      categoria: 'norma',
      queEs: '`T` es `Compra`.',
      porQue: 'Sin saber el tipo no hay nada que preguntar.',
      termino: 'deduccion-de-argumentos-de-plantilla',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 5' },
    },
    {
      id: 'plantilla',
      padre: null,
      nombre: 'La plantilla',
      categoria: 'ilustracion',
      queEs: '`template <Sumable T> T total(std::vector<T> const& v)`.',
      porQue: 'Dice en la primera línea con qué tipos se la puede llamar.',
      cita: { recurso: CPP23, lugar: '§13.2' },
    },
    {
      id: 'plantilla/condicion',
      padre: 'plantilla',
      nombre: 'La condición',
      categoria: 'norma',
      queEs: '`Sumable T`, que quiere decir `Sumable<T>`.',
      porQue: 'Se mira antes que el resto de la función, y de ella depende dónde sale el error.',
      termino: 'restriccion',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 5' },
    },
    {
      id: 'plantilla/cuerpo',
      padre: 'plantilla',
      nombre: 'El cuerpo',
      categoria: 'ilustracion',
      queEs: '`T suma{}` y `suma = suma + uno`.',
      porQue: 'Le pide al tipo cuatro cosas, y el concepto solo ha preguntado por una.',
    },
    {
      id: 'concepto',
      padre: null,
      nombre: 'El concepto',
      categoria: 'norma',
      queEs: '`Sumable`, una pregunta con nombre.',
      porQue: 'La misma pregunta sirve para otras plantillas, y su nombre sale en los errores.',
      sinElla: 'La condición habría que escribirla entera en cada plantilla.',
      termino: 'concepto',
      cita: { recurso: CPP23, lugar: '§13.7.9, párr. 1' },
    },
    {
      id: 'concepto/objetos',
      padre: 'concepto',
      nombre: 'Los objetos imaginarios',
      categoria: 'norma',
      queEs: '`T a, T b`.',
      porQue: 'Permiten escribir la suma sin tener que crear nada.',
      cita: { recurso: CPP23, lugar: '§7.5.7.1, párr. 4' },
    },
    {
      id: 'concepto/suma',
      padre: 'concepto',
      nombre: 'La suma',
      categoria: 'norma',
      queEs: '`a + b` se tiene que poder escribir.',
      porQue: 'Para `Compra` no hay ningún `+`, y aquí se acaba la pregunta.',
      termino: 'requisito-compuesto',
      cita: { recurso: CPP23, lugar: '§7.5.7.4, párr. 1' },
    },
    {
      id: 'concepto/resultado',
      padre: 'concepto',
      nombre: 'El resultado',
      categoria: 'norma',
      queEs: '`std::same_as<T>`.',
      porQue: 'Pide que la suma sea del mismo tipo, y la de dos `short` no lo es.',
      cita: { recurso: CPP23, lugar: '§7.5.7.4, párr. 1' },
    },
    {
      id: 'concepto/crear',
      padre: 'concepto',
      nombre: 'Crear uno vacío',
      categoria: 'norma',
      queEs: '`T{}`, una línea que `Sumable` no tiene y se le puede añadir.',
      porQue: 'El cuerpo empieza creando uno, y sin esta línea nadie ha preguntado si se puede.',
      cita: { recurso: CPP23, lugar: '§7.5.7.2, párr. 1' },
    },
    {
      id: 'si',
      padre: null,
      nombre: 'Se cumple',
      categoria: 'norma',
      queEs: 'El concepto vale `true`, y el tipo sigue hasta el cuerpo.',
      porQue: 'Ya se sabe que la suma existe. De lo demás no se ha preguntado nada.',
      cita: { recurso: CPP23, lugar: '§13.5.2.1, párr. 2' },
    },
    {
      id: 'no',
      padre: null,
      nombre: 'No se cumple',
      categoria: 'norma',
      queEs: 'La función se retira, sin dar un error por ella.',
      porQue: 'Puede haber otra que sirva.',
      cita: { recurso: CPP23, lugar: '§13.10.3.1, párr. 5' },
    },
    {
      id: 'error',
      padre: null,
      nombre: 'El mensaje',
      categoria: 'observacion',
      queEs: "`no matching function for call to 'total'`, en la línea de la llamada.",
      porQue: 'No quedaba ninguna otra función con ese nombre.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'llamada', hacia: 'deduce', explicacion: 'Trae el argumento.' },
    {
      tipo: 'alimenta',
      desde: 'deduce',
      hacia: 'plantilla/condicion',
      explicacion: 'Da el tipo por el que se pregunta.',
    },
    {
      tipo: 'necesita',
      desde: 'plantilla/condicion',
      hacia: 'concepto',
      explicacion: 'Es la pregunta que hace.',
    },
    {
      tipo: 'alimenta',
      desde: 'concepto/objetos',
      hacia: 'concepto/suma',
      explicacion: 'Es lo que se suma.',
    },
    {
      tipo: 'alimenta',
      desde: 'concepto/suma',
      hacia: 'concepto/resultado',
      explicacion: 'Entrega su tipo.',
    },
    { tipo: 'controla', desde: 'concepto/resultado', hacia: 'si', explicacion: 'Si todo vale, se cumple.' },
    {
      tipo: 'controla',
      desde: 'concepto/suma',
      hacia: 'no',
      explicacion: 'Si no se puede escribir, no se cumple.',
    },
    {
      tipo: 'controla',
      desde: 'concepto/resultado',
      hacia: 'no',
      explicacion: 'Si el tipo no es el que se pide, tampoco.',
    },
    {
      tipo: 'controla',
      desde: 'concepto/crear',
      hacia: 'no',
      explicacion: 'Si está en el concepto y no se puede escribir, tampoco.',
    },
    { tipo: 'precede', desde: 'si', hacia: 'plantilla/cuerpo', explicacion: 'El cuerpo se rellena después.' },
    { tipo: 'compite', desde: 'si', hacia: 'no', explicacion: 'Solo sale una de las dos.' },
    { tipo: 'precede', desde: 'no', hacia: 'error', explicacion: 'Si no queda ninguna función, se dice.' },
    {
      tipo: 'precede',
      desde: 'plantilla/cuerpo',
      hacia: 'error',
      explicacion: 'Si usa algo que el concepto no pide, sale aquí.',
    },
  ],
  recorridos: [
    {
      id: 'preguntar-por-compra',
      titulo: 'Con un vector de `Compra`',
      pasos: [
        {
          pieza: 'llamada',
          texto: 'Se quiere sumar un vector en el que hay una compra de 5 euros y otra de 20.',
        },
        { pieza: 'deduce', texto: 'De lo que lleva dentro el vector sale que `T` es `Compra`.' },
        { pieza: 'plantilla/condicion', texto: 'Antes de nada se pregunta `Sumable<Compra>`.' },
        { pieza: 'concepto/objetos', texto: 'Se supone que hay dos compras, `a` y `b`, sin crear ninguna.' },
        {
          pieza: 'concepto/suma',
          texto:
            'Como a las compras nadie les ha puesto un `+`, la barrera no se abre y no se pregunta nada más.',
        },
        { pieza: 'no', texto: 'La plantilla se retira, y del cuerpo no se ha mirado nada.' },
        {
          pieza: 'error',
          texto: 'Como no queda ninguna otra `total`, el error se da en la línea de la llamada.',
        },
      ],
    },
    {
      id: 'preguntar-por-int',
      titulo: 'Con un vector de `int`',
      pasos: [
        { pieza: 'deduce', texto: 'Ahora el vector lleva un 5, un 20 y un 12, y `T` es `int`.' },
        { pieza: 'plantilla/condicion', texto: 'Se pregunta `Sumable<int>`.' },
        { pieza: 'concepto/suma', texto: 'Dos `int` se pueden sumar, y se abre la primera barrera.' },
        {
          pieza: 'concepto/resultado',
          texto: 'Lo que sale es otro `int`, como se pedía, y se abre la segunda.',
        },
        { pieza: 'si', texto: 'Se cumple, y la ficha sigue por la carretera.' },
        {
          pieza: 'plantilla/cuerpo',
          texto: 'Las dos líneas del cuerpo se compilan con un `int` donde ponía `T`.',
        },
        {
          pieza: 'plantilla/cuerpo',
          texto: 'Al ejecutar, `suma` empieza en 0, pasa por 5 y por 25 y acaba en 37.',
        },
      ],
    },
    {
      id: 'dos-nombres',
      titulo: 'Con dos nombres, los pega',
      pasos: [
        { pieza: 'llamada', texto: 'El vector lleva dos textos, «Ana» y «Luis».' },
        {
          pieza: 'concepto/suma',
          texto: 'La biblioteca tiene un `+` para los textos, que los pone uno detrás de otro.',
        },
        { pieza: 'concepto/resultado', texto: 'Sale otro texto, y la segunda barrera también se abre.' },
        {
          pieza: 'plantilla/cuerpo',
          texto: 'Sale `AnaLuis`, porque de lo que hace el `+` no se ha preguntado nada.',
        },
      ],
    },
    {
      id: 'dos-punteros',
      titulo: 'Dos direcciones no se suman',
      pasos: [
        { pieza: 'llamada', texto: 'Este vector lleva las direcciones de dos enteros.' },
        {
          pieza: 'concepto/suma',
          texto: 'Dos direcciones se pueden restar, pero no hay ningún `+` que las sume.',
        },
        { pieza: 'no', texto: 'La plantilla se retira en la primera barrera, igual que con las compras.' },
        {
          pieza: 'error',
          texto: 'El error señala la llamada, que es donde hay que decidir qué se quería sumar.',
        },
      ],
    },
    {
      id: 'un-short',
      titulo: 'Un `short` se suma, y aun así no entra',
      pasos: [
        { pieza: 'llamada', texto: 'Son los mismos 5, 20 y 12, guardados en enteros más pequeños.' },
        { pieza: 'concepto/suma', texto: 'Se pueden sumar, y de sumar dos `short` sale un `int`.' },
        {
          pieza: 'concepto/resultado',
          texto: 'El concepto pide el mismo tipo, y un `int` no es un `short`.',
        },
        { pieza: 'no', texto: 'La segunda barrera no se abre, y la plantilla se retira.' },
        { pieza: 'error', texto: 'El error señala la llamada, aunque el cuerpo habría podido con ellos.' },
      ],
    },
    {
      id: 'con-convertible',
      titulo: 'Pidiendo un poco menos, el `short` entra',
      pasos: [
        {
          pieza: 'concepto/resultado',
          texto: 'Aquí ponía `std::same_as`, y ahora pone `std::convertible_to`.',
        },
        { pieza: 'concepto/resultado', texto: 'Un `int` se puede convertir en `short`, y con eso le basta.' },
        { pieza: 'si', texto: 'El mismo vector que antes se quedaba fuera ahora cumple.' },
        {
          pieza: 'plantilla/cuerpo',
          texto: 'El cuerpo es el de antes y da 37, porque lo único que estorbaba era la pregunta.',
        },
      ],
    },
    {
      id: 'sin-concepto',
      titulo: 'Con `typename` en vez de `Sumable`',
      pasos: [
        {
          pieza: 'plantilla/condicion',
          texto: 'Donde ponía `Sumable` pone `typename`, y por ahí entra cualquier tipo.',
        },
        {
          pieza: 'plantilla/cuerpo',
          texto: 'Nadie ha preguntado nada, y la compra llega hasta la suma, que no se puede hacer.',
        },
        {
          pieza: 'error',
          texto: 'El error señala una línea de `total`, que quien llama a lo mejor no ha visto nunca.',
        },
      ],
    },
    {
      id: 'no-pide-nada',
      titulo: 'Un concepto que siempre dice que sí',
      pasos: [
        { pieza: 'concepto', texto: '`Sumable` sigue en su sitio, pero ahora es `true` con cualquier tipo.' },
        { pieza: 'si', texto: 'Las compras también cumplen.' },
        { pieza: 'plantilla/cuerpo', texto: 'Llegan hasta la suma, igual que si no hubiera concepto.' },
        {
          pieza: 'error',
          texto: 'El error vuelve a salir dentro, porque la condición está escrita y no pregunta nada.',
        },
      ],
    },
    {
      id: 'hay-otra',
      titulo: 'Con otra `total` que no pide nada',
      pasos: [
        { pieza: 'concepto/suma', texto: 'Las compras se quedan en la primera barrera, como antes.' },
        { pieza: 'no', texto: 'La plantilla se retira, pero esta vez hay otra con el mismo nombre.' },
        { pieza: 'no', texto: 'Esa lleva un `typename`, no pide nada, y las compras van a ella.' },
        {
          pieza: 'no',
          texto:
            'El programa compila, porque esa otra se limita a contarlas, y escribe que son 2 cosas que no se suman.',
        },
      ],
    },
    {
      id: 'no-se-puede-crear',
      titulo: 'Se puede sumar, pero no crear',
      pasos: [
        { pieza: 'llamada', texto: 'Son dos medidas, una de 170 centímetros y otra de 15.' },
        { pieza: 'concepto/suma', texto: 'Las medidas tienen su `+`, y se abre la primera barrera.' },
        { pieza: 'concepto/resultado', texto: 'De sumar dos medidas sale otra medida.' },
        { pieza: 'si', texto: 'El concepto no pregunta nada más, así que se cumple.' },
        {
          pieza: 'plantilla/cuerpo',
          texto: 'La primera línea quiere una medida vacía, y para crear una hay que decir sus centímetros.',
        },
        {
          pieza: 'error',
          texto: 'El error sale en esa línea, porque es algo que el concepto no había preguntado.',
        },
      ],
    },
    {
      id: 'pedir-que-se-cree',
      titulo: 'El concepto pregunta también si se puede crear',
      pasos: [
        {
          pieza: 'concepto/crear',
          texto: 'El concepto lleva una línea más, `T{}`, y con ella otra barrera.',
        },
        { pieza: 'concepto/crear', texto: '`Medida{}` no se puede escribir, y la barrera nueva no se abre.' },
        { pieza: 'no', texto: 'La plantilla se retira antes de llegar al cuerpo.' },
        {
          pieza: 'error',
          texto: 'Ahora el error señala la llamada, que es donde se ha dado un tipo que no sirve.',
        },
      ],
    },
    {
      id: 'hay-que-cambiarlos',
      titulo: 'Dos botes que se vacían al sumarlos',
      pasos: [
        {
          pieza: 'llamada',
          texto: 'Son dos botes, de 3 y de 4 litros. Su `+` los echa en uno nuevo y los deja vacíos.',
        },
        {
          pieza: 'concepto/objetos',
          texto: 'El concepto pregunta con una `a` y una `b` que se pueden cambiar.',
        },
        { pieza: 'concepto/suma', texto: 'Con esos dos la suma vale, y sale otro bote.' },
        { pieza: 'si', texto: 'Se cumple todo lo que se ha preguntado.' },
        {
          pieza: 'plantilla/cuerpo',
          texto: 'En el cuerpo, `uno` es un `Bote const&`, y no se le puede vaciar.',
        },
        {
          pieza: 'error',
          texto: 'El error sale dentro, porque se ha preguntado con unos botes y se han usado otros.',
        },
      ],
    },
    {
      id: 'como-el-cuerpo',
      titulo: 'La pregunta, con una `b` que no se puede cambiar',
      pasos: [
        {
          pieza: 'concepto/objetos',
          texto: 'La `a` se puede cambiar, como `suma`, y la `b` lleva un `const&`, como `uno`.',
        },
        {
          pieza: 'concepto/suma',
          texto: 'El `+` de los botes necesita vaciar los dos, y la `b` no se deja.',
        },
        { pieza: 'no', texto: 'La plantilla se retira en la primera barrera.' },
        {
          pieza: 'error',
          texto: 'El error señala la llamada, porque se ha preguntado por la misma suma que hace el cuerpo.',
        },
      ],
    },
    {
      id: 'no-se-puede-guardar',
      titulo: 'Un bono pasa las tres barreras y falla al guardarlo',
      pasos: [
        {
          pieza: 'llamada',
          texto: 'Son dos bonos, de 5 y de 20 euros, y a un bono ya hecho no se le cambia el valor.',
        },
        {
          pieza: 'concepto/crear',
          texto:
            'El concepto lleva ya `const&`, `convertible_to` y `T{}`, y al bono se le abren todas las barreras.',
        },
        { pieza: 'si', texto: 'Se cumple todo lo que se ha preguntado.' },
        {
          pieza: 'plantilla/cuerpo',
          texto: 'De la suma sale otro bono, y el cuerpo quiere guardarlo en `suma`, que ya tiene su valor.',
        },
        {
          pieza: 'error',
          texto: 'El error sale dentro, porque guardar es otra de las cosas que hace el cuerpo.',
        },
      ],
    },
  ],
};

export default lamina;
