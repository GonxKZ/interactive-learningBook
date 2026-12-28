import type { Lamina } from '#dominio/anatomia/lamina.ts';

const NORVIG = '16_pap_1996_norvig_design_patterns_in_dynamic_programming';
const ABI = '06-2026-itanium-cxx-abi';
const CPP = '07-spec-2023-wg21-cpp23-n4950';
const GAMMA = '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop';

const lamina: Lamina = {
  id: 'lam-strategy-en-cinco-formas',
  titulo: 'La misma mezcla, guardada de cinco maneras',
  pregunta: '¿Qué hay en la memoria en cada caso, y cuántas veces hay que ir a mirar antes de mezclar?',
  omite: [
    'Los bytes son los de GCC 15 y su biblioteca en x86-64. Otra biblioteca puede dar a `std::function` otro tamaño y otro sitio para lo pequeño.',
    'Cada petición ocupa en el montículo algo más de lo que se pide, porque `malloc` añade su propia cabecera.',
    'Cada tabla de un camino es una instrucción por color, y van contadas también las de mezclar. Son las de multiplicar una fila de un millón con `-O3`. Con la opacidad o con otro compilador salen otras.',
    'En las cuentas no se escribe la división entre 255, que la llevan todas menos la curva y la suma.',
  ],
  fuentes: [
    { recurso: NORVIG, lugar: 'pp. 15 y 16' },
    { recurso: ABI, lugar: '§2.5.2' },
    { recurso: CPP, lugar: '§22.10.17.3.2, párr. 15' },
    { recurso: CPP, lugar: '§22.10.17.3.5, párr. 2' },
    { recurso: CPP, lugar: '§9.7.1, párr. 8' },
    { recurso: GAMMA, lugar: '§3.2, pp. 6 y 7' },
  ],
  piezas: [
    {
      id: 'fila',
      padre: null,
      nombre: 'La fila de colores',
      categoria: 'ilustracion',
      queEs: 'Quien usa la mezcla. Tiene un bucle con una vuelta por color.',
      porQue: 'Es la misma en los cinco casos. Lo que cambia es qué recibe y cómo pregunta.',
      sinElla: 'No habría a quién comparar.',
    },
    {
      id: 'virtual',
      padre: null,
      nombre: 'Un objeto con funciones virtuales',
      categoria: 'implementacion',
      queEs:
        'Un puntero a un objeto, que lleva dentro la dirección de una tabla, que lleva la de la función.',
      porQue: 'Se puede cambiar mientras el programa funciona, y cada mezcla lleva los datos que quiera.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '1', categoria: 'implementacion' },
        { nombre: 'Lecturas antes de saltar', valor: '2', categoria: 'implementacion' },
        { nombre: 'Instrucciones por color', valor: '19', categoria: 'implementacion' },
      ],
      termino: 'strategy',
    },
    {
      id: 'virtual/puntero',
      padre: 'virtual',
      nombre: 'El puntero de la capa',
      categoria: 'implementacion',
      queEs: '8 bytes con la dirección del objeto.',
      porQue: 'Todas las mezclas caben en el mismo hueco, porque lo que se guarda es dónde están.',
      sinElla: 'La capa tendría que guardar la mezcla entera, y no todas ocupan lo mismo.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'virtual/objeto',
      padre: 'virtual',
      nombre: 'El objeto',
      categoria: 'implementacion',
      queEs: '16 bytes pedidos al crear la mezcla.',
      porQue: 'Tiene que durar más que la función que lo crea.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'virtual/objeto/tabla',
      padre: 'virtual/objeto',
      nombre: 'La dirección de la tabla',
      categoria: 'implementacion',
      queEs: 'Los primeros 8 bytes.',
      porQue: 'Es lo que hace que una `Opacidad` se comporte como tal, aunque quien la use no lo sepa.',
      sinElla: 'El objeto sería un número suelto.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
      cita: { recurso: ABI, lugar: '§2.5.2' },
    },
    {
      id: 'virtual/objeto/dato',
      padre: 'virtual/objeto',
      nombre: 'La opacidad',
      categoria: 'implementacion',
      queEs: '4 bytes con el dato y otros 4 de relleno.',
      porQue:
        'El relleno está para que el tamaño sea múltiplo de 8, que es como se alinea la dirección de delante.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'virtual/tabla',
      padre: 'virtual',
      nombre: 'La tabla de `Opacidad`',
      ingles: 'virtual table',
      categoria: 'implementacion',
      queEs: 'Una por clase, escrita por el compilador en una zona de solo lectura.',
      porQue: 'Mil objetos de la misma clase la comparten.',
      sinElla: 'Cada objeto tendría que llevar la dirección de todas sus funciones.',
      cita: { recurso: ABI, lugar: '§2.5.2' },
    },
    {
      id: 'virtual/tabla/con',
      padre: 'virtual/tabla',
      nombre: 'La casilla de `con`',
      categoria: 'implementacion',
      queEs: 'La tercera. Las dos primeras son del destructor.',
      porQue: 'Está en el mismo sitio en todas las tablas de las clases que heredan de `Mezcla`.',
      sinElla: 'No se sabría adónde saltar.',
    },
    {
      id: 'puntero',
      padre: null,
      nombre: 'Un puntero a función',
      categoria: 'implementacion',
      queEs: '8 bytes con la dirección del código.',
      porQue: 'No hay objeto ni tabla. Tampoco hay sitio para la opacidad, que habría que pasar aparte.',
      sinElla:
        'La función estaría escrita dentro del bucle y no se podría cambiar con el programa en marcha.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '0', categoria: 'implementacion' },
        { nombre: 'Instrucciones por color', valor: '17', categoria: 'implementacion' },
      ],
      cabida: [{ cuantos: 8, de: 'bytes' }],
      termino: 'puntero-a-funcion',
    },
    {
      id: 'function',
      padre: null,
      nombre: 'Un `std::function`',
      categoria: 'implementacion',
      queEs: '32 bytes en los que cabe cualquier cosa que se pueda llamar con esa firma.',
      porQue:
        'Admite un puntero a función, una lambda con datos o un objeto, y quien lo guarda no se entera.',
      cifras: [
        { nombre: 'Peticiones, si caben 16 bytes', valor: '0', categoria: 'implementacion' },
        { nombre: 'Peticiones, con una curva de 256', valor: '1', categoria: 'implementacion' },
        { nombre: 'Instrucciones por color', valor: '23', categoria: 'implementacion' },
      ],
    },
    {
      id: 'function/bufer',
      padre: 'function',
      nombre: 'El hueco para lo pequeño',
      categoria: 'implementacion',
      queEs: '16 bytes. Si lo que se guarda cabe y se puede copiar byte a byte, va aquí.',
      porQue: 'Evita pedir memoria en el caso más corriente. La norma lo recomienda y no lo exige.',
      sinElla: 'Hasta la lambda más pequeña pediría memoria.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
      cita: { recurso: CPP, lugar: '§22.10.17.3.2, párr. 15' },
    },
    {
      id: 'function/gestor',
      padre: 'function',
      nombre: 'Quien sabe copiarlo y destruirlo',
      categoria: 'implementacion',
      queEs: '8 bytes con la dirección de una función.',
      porQue:
        'El `std::function` ya no recuerda de qué tipo era lo que lleva dentro, y hay que copiarlo y destruirlo bien.',
      sinElla: 'No se podría copiar ni liberar.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'function/invocador',
      padre: 'function',
      nombre: 'Quien sabe llamarlo',
      categoria: 'implementacion',
      queEs: '8 bytes con la dirección de otra función, la que hace la llamada de verdad.',
      porQue: 'Hace de tabla de una sola casilla.',
      sinElla: 'Se tendrían los datos y no el código.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'function/fuera',
      padre: 'function',
      nombre: 'Lo que no cabe',
      categoria: 'implementacion',
      queEs: 'Una curva de tonos de 256 bytes, en memoria pedida aparte.',
      porQue: 'En el hueco queda solo su dirección.',
      sinElla: 'El tamaño de un `std::function` dependería de lo que llevase dentro.',
      cabida: [{ cuantos: 256, de: 'bytes' }],
    },
    {
      id: 'plantilla',
      padre: null,
      nombre: 'Una lambda y una plantilla',
      categoria: 'implementacion',
      queEs: 'La función `fila` se compila otra vez para cada mezcla, con la mezcla metida dentro del bucle.',
      porQue: 'El compilador lo ve todo y puede mezclar dieciséis colores a la vez.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '0', categoria: 'implementacion' },
        { nombre: 'Instrucciones por color', valor: '1,3', categoria: 'implementacion' },
      ],
      cita: { recurso: NORVIG, lugar: 'p. 14' },
    },
    {
      id: 'plantilla/dato',
      padre: 'plantilla',
      nombre: 'Lo que ha capturado',
      categoria: 'implementacion',
      queEs: '4 bytes con la opacidad, y nada más.',
      porQue: 'Qué función es lo dice el tipo, que no ocupa memoria.',
      cabida: [{ cuantos: 4, de: 'bytes' }],
    },
    {
      id: 'enum',
      padre: null,
      nombre: 'Un `enum` y un `switch`',
      categoria: 'implementacion',
      queEs: 'Un byte que dice cuál de las mezclas conocidas es.',
      porQue: 'Se puede guardar en un archivo y comparar. Para añadir una mezcla hay que abrir el `switch`.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '0', categoria: 'implementacion' },
        { nombre: 'Instrucciones por color', valor: '1,3', categoria: 'implementacion' },
      ],
      cabida: [{ cuantos: 1, de: 'byte' }],
    },
    {
      id: 'codigo',
      padre: null,
      nombre: 'La cuenta',
      categoria: 'ilustracion',
      queEs: 'El trabajo que había que hacer. Una multiplicación o dos, y una división entre 255.',
      porQue: 'Es lo mismo en las cinco formas.',
      sinElla: 'Solo quedaría el camino para llegar hasta ella.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'virtual/puntero',
      hacia: 'virtual/objeto',
      explicacion: 'Es la primera lectura.',
    },
    {
      tipo: 'apunta',
      desde: 'virtual/objeto/tabla',
      hacia: 'virtual/tabla',
      explicacion: 'Es la segunda. Todos los objetos de la clase apuntan a la misma.',
    },
    {
      tipo: 'apunta',
      desde: 'virtual/tabla/con',
      hacia: 'codigo',
      explicacion: 'Con lo que hay en la casilla se salta.',
    },
    {
      tipo: 'alimenta',
      desde: 'virtual/objeto/dato',
      hacia: 'codigo',
      explicacion: 'La función recibe el objeto y lee de él la opacidad.',
    },
    {
      tipo: 'apunta',
      desde: 'puntero',
      hacia: 'codigo',
      explicacion: 'Se salta directamente, sin leer nada antes.',
    },
    {
      tipo: 'apunta',
      desde: 'function/invocador',
      hacia: 'codigo',
      explicacion: 'Se salta a una función pequeña que saca los datos del hueco y mezcla.',
    },
    {
      tipo: 'alimenta',
      desde: 'function/bufer',
      hacia: 'function/invocador',
      explicacion: 'De aquí saca los datos.',
    },
    {
      tipo: 'apunta',
      desde: 'function/bufer',
      hacia: 'function/fuera',
      explicacion: 'Cuando lo guardado no cabe, en el hueco hay una dirección.',
    },
    {
      tipo: 'controla',
      desde: 'function/gestor',
      hacia: 'function/fuera',
      explicacion: 'Lo libera al destruir el `std::function`.',
    },
    {
      tipo: 'copia',
      desde: 'plantilla',
      hacia: 'codigo',
      explicacion: 'Las instrucciones quedan escritas dentro del bucle. No se salta.',
    },
    {
      tipo: 'alimenta',
      desde: 'plantilla/dato',
      hacia: 'plantilla',
      explicacion: 'Se lee una vez, antes de empezar.',
    },
    {
      tipo: 'controla',
      desde: 'enum',
      hacia: 'codigo',
      explicacion: 'Elige cuál de los bucles se ejecuta, y se pregunta una sola vez por fila.',
    },
    {
      tipo: 'necesita',
      desde: 'fila',
      hacia: 'virtual/puntero',
      explicacion: 'En la primera forma recibe el objeto.',
    },
    { tipo: 'necesita', desde: 'fila', hacia: 'puntero', explicacion: 'En la segunda, una dirección.' },
    {
      tipo: 'equivale',
      desde: 'enum',
      hacia: 'plantilla',
      explicacion:
        'Ejecutan las mismas instrucciones, porque en las dos se ve la multiplicación desde el bucle.',
    },
  ],
  recorridos: [
    {
      id: 'dos-lecturas',
      titulo: 'Se sigue la llamada de objeto en objeto',
      pasos: [
        {
          pieza: 'virtual/puntero',
          texto: 'Le toca a un color. El fondo es 200 y la tinta, 100. La fila recibió dónde está el objeto.',
        },
        {
          pieza: 'virtual/objeto/tabla',
          texto: 'Primera lectura. Los 8 bytes de delante dicen dónde está la tabla de su clase.',
        },
        {
          pieza: 'virtual/tabla/con',
          texto: 'Segunda lectura. En la tercera casilla está la dirección del código, y se salta a ella.',
        },
        {
          pieza: 'codigo',
          texto:
            'La función lee del objeto que la opacidad es 128 y hace la cuenta. Salen 149. La fila pasa al color siguiente y empieza otra vez.',
        },
      ],
    },
    {
      id: 'por-dentro-de-function',
      titulo: 'La misma llamada, por dentro de un `std::function`',
      pasos: [
        {
          pieza: 'function/gestor',
          texto: 'Antes de llamar mira que aquí no haya un 0. Un 0 quiere decir que no se ha guardado nada.',
        },
        {
          pieza: 'function/invocador',
          texto: 'Hay algo. Lee la dirección de quien sabe llamarlo y salta a ella.',
        },
        {
          pieza: 'function/bufer',
          texto:
            'Esa función pequeña sabe que lo guardado es un número de 4 bytes. Va al hueco y lo lee, 128.',
        },
        { pieza: 'codigo', texto: 'Con el 128 hace la cuenta. Salen 149, igual que con el objeto.' },
      ],
    },
    {
      id: 'no-cabe',
      titulo: 'Lo que se guarda no cabe en el hueco',
      pasos: [
        {
          pieza: 'function/fuera',
          texto:
            'La mezcla es ahora una curva de tonos, una tabla de 256 bytes. El hueco es de 16, así que se pide memoria.',
        },
        { pieza: 'function/bufer', texto: 'En el hueco se queda la dirección, que son 8.' },
        {
          pieza: 'codigo',
          texto:
            'Hay un viaje más que antes, del hueco a la curva. Con una tinta de 100 se mira la casilla 100, y ahí pone 39.',
        },
        {
          pieza: 'function/gestor',
          texto: 'Alguien copia el `std::function`. Se piden otros 256 bytes y se copia la curva entera.',
        },
      ],
    },
    {
      id: 'poner-otra',
      titulo: 'Se pone otra mezcla',
      pasos: [
        {
          pieza: 'virtual',
          texto:
            'Se crea un objeto que multiplica y se cambia el puntero. No tiene datos y mide 8 bytes. Con otra tabla se llega a otra cuenta, y la fila no se ha tocado.',
        },
        {
          pieza: 'puntero',
          texto:
            'Se cambian los 8 bytes por la dirección de la función que suma. No hay nada más que cambiar.',
        },
        {
          pieza: 'function',
          texto:
            'Se guarda una lambda que multiplica y no captura nada. El hueco se queda vacío, y las dos direcciones son otras.',
        },
        {
          pieza: 'enum',
          texto:
            'El byte pasa de 0 a 1 y toca el segundo bucle, que ya estaba escrito. Si no lo estuviera, habría que abrir el `switch`.',
        },
        {
          pieza: 'plantilla',
          texto:
            'Aquí no se cambia nada con el programa en marcha. Se usa la fila con otra mezcla en otra línea, y el compilador hace otro bucle.',
        },
      ],
    },
    {
      id: 'sin-mezcla',
      titulo: 'Nadie ha puesto ninguna mezcla',
      pasos: [
        {
          pieza: 'function',
          texto: 'Está vacío. Lo ve antes de llamar y lanza una excepción, `std::bad_function_call`.',
        },
        {
          pieza: 'virtual',
          texto:
            'El puntero es 0. Se intenta leer la tabla en la dirección 0, y el sistema para el programa.',
        },
        {
          pieza: 'puntero',
          texto: 'También es 0. Se salta a la dirección 0, donde no hay código, y se para igual.',
        },
        {
          pieza: 'enum',
          texto:
            'El byte trae un 7, de un archivo estropeado. No es ninguno de los tres, y la fila acaba sin haber cambiado ningún color.',
        },
        {
          pieza: 'plantilla',
          texto:
            'Sin mezcla no se sabe qué bucle hay que escribir. No compila, así que no llega a ejecutarse.',
        },
      ],
    },
    {
      id: 'la-misma-fila',
      titulo: 'Las cinco a la vez, con las mismas instrucciones',
      pasos: [
        {
          pieza: 'fila',
          texto:
            'Con 21 instrucciones cada una, las dos de la derecha han acabado los 16 colores. La virtual y el puntero llevan uno, y el `std::function`, ninguno.',
        },
        { pieza: 'fila', texto: 'Con 152, la virtual y el puntero van por la mitad.' },
        { pieza: 'fila', texto: 'Con 304 acaban. Es catorce veces lo que gastó la plantilla.' },
        { pieza: 'fila', texto: 'El `std::function` necesita 368.' },
      ],
    },
    {
      id: 'por-filas',
      titulo: 'A la mezcla se le pide la fila entera',
      pasos: [
        {
          pieza: 'virtual',
          texto:
            'Sigue siendo un objeto con funciones virtuales, pero el bucle lo lleva él dentro. Las dos lecturas y el salto se hacen una vez.',
        },
        {
          pieza: 'virtual',
          texto:
            'Dentro del bucle el compilador ve la cuenta y mezcla dieciséis colores a la vez. Con filas de mil salen 1,4 instrucciones por color.',
        },
      ],
    },
    {
      id: 'cada-vez-mas-cerca',
      titulo: 'Las cinco formas, de la más lejana a la más próxima',
      pasos: [
        { pieza: 'function', texto: 'Lo más general. 32 bytes, y a veces una petición de memoria.' },
        { pieza: 'virtual', texto: 'Dos lecturas y un salto por color.' },
        { pieza: 'puntero', texto: 'Un salto por color.' },
        { pieza: 'enum', texto: 'Una pregunta por fila.' },
        { pieza: 'plantilla', texto: 'Ninguna pregunta. Se decidió al compilar.' },
      ],
    },
  ],
};

export default lamina;
