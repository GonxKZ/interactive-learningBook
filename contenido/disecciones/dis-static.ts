import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `static int intentos = 3;

int azar(void) {
    static unsigned x = 1;
    x = (x * 1103515245u + 12345u) % 2147483648u;
    return (int)(x / 65536u);
}

struct Faro {
    static int encendidos;
};

void dibujar(int lados[static 3]);
`;

const diseccion: Diseccion = {
  id: 'dis-static',
  titulo: 'Cuatro veces la misma palabra',
  pregunta: '¿Qué dice `static` en cada una de estas cuatro posiciones?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una variable del archivo que los demás archivos no pueden nombrar. Una variable de la función que conserva su valor entre llamadas. Un dato que hay una sola vez para todos los faros. Y un parámetro que apunta a tres elementos como mínimo.',
  tramos: {
    'fuera-de-las-funciones': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 25 }],
    'fuera-de-las-funciones/static': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
    'fuera-de-las-funciones/intentos': [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 20 }],
    'dentro-de-una-funcion': [{ linea: 3, columna: 1, lineaFinal: 7, columnaFinal: 2 }],
    'dentro-de-una-funcion/static': [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 11 }],
    'dentro-de-una-funcion/x': [
      { linea: 4, columna: 21, lineaFinal: 4, columnaFinal: 22 },
      { linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 6 },
      { linea: 5, columna: 10, lineaFinal: 5, columnaFinal: 11 },
      { linea: 6, columna: 18, lineaFinal: 6, columnaFinal: 19 },
    ],
    'dentro-de-una-funcion/uno': [{ linea: 4, columna: 25, lineaFinal: 4, columnaFinal: 26 }],
    'dentro-de-una-clase': [{ linea: 9, columna: 1, lineaFinal: 11, columnaFinal: 3 }],
    'dentro-de-una-clase/static': [{ linea: 10, columna: 5, lineaFinal: 10, columnaFinal: 11 }],
    'dentro-de-una-clase/encendidos': [{ linea: 10, columna: 16, lineaFinal: 10, columnaFinal: 26 }],
    'en-un-parametro': [{ linea: 13, columna: 14, lineaFinal: 13, columnaFinal: 33 }],
    'en-un-parametro/lados': [{ linea: 13, columna: 18, lineaFinal: 13, columnaFinal: 23 }],
    'en-un-parametro/static': [{ linea: 13, columna: 24, lineaFinal: 13, columnaFinal: 30 }],
    'en-un-parametro/tres': [{ linea: 13, columna: 31, lineaFinal: 13, columnaFinal: 32 }],
  },
  piezas: [
    {
      id: 'fuera-de-las-funciones',
      padre: null,
      nombre: 'Fuera de las funciones',
      categoria: 'norma',
      queEs: 'Una variable que pueden usar todas las funciones de este archivo.',
      porQue:
        'Varias funciones llevan la misma cuenta y ningún otro archivo tiene que saberlo. Vale en C y en C++.',
    },
    {
      id: 'fuera-de-las-funciones/static',
      padre: 'fuera-de-las-funciones',
      nombre: '`static`, en una variable del archivo',
      categoria: 'norma',
      queEs:
        'Le da al nombre [[enlace|enlace interno]], así que el enlazador no se lo ofrece a los demás archivos.',
      porQue:
        'Sin ella, dos archivos con una variable `intentos` cada uno no se pueden unir porque el enlazador encuentra dos definiciones del mismo nombre.',
      detalle: [
        'No cambia cuánto dura la variable. Lo declarado fuera de las funciones dura ya lo que el programa, con la palabra y sin ella, salvo lo que lleve `thread_local`.',
        'Delante de una función hace el mismo trabajo y le da enlace interno, así que solo se puede llamar desde este archivo.',
        'En C++ se consigue lo mismo metiéndola en un `namespace` sin nombre, que además sirve para los tipos.',
      ],
      termino: 'enlace',
      cita: { recurso: C23, lugar: '§6.2.2, párr. 3' },
    },
    {
      id: 'fuera-de-las-funciones/intentos',
      padre: 'fuera-de-las-funciones',
      nombre: '`intentos`',
      categoria: 'norma',
      queEs: 'Un entero que existe desde antes de `main` hasta el final y que solo se puede nombrar aquí.',
      porQue:
        'El banco tiene que contar los intentos que quedan, y ningún otro archivo debe poder cambiar esa cuenta.',
      detalle: [
        'En la lista de `nm` sale con una `d` minúscula, que marca datos con valor inicial sin ofrecer a nadie.',
      ],
      termino: 'duracion-de-almacenamiento',
      cita: { recurso: C23, lugar: '§6.2.4, párr. 3' },
    },
    {
      id: 'dentro-de-una-funcion',
      padre: null,
      nombre: 'Dentro de una función',
      categoria: 'norma',
      queEs: 'La función que da números al azar, con el último resultado guardado dentro.',
      porQue:
        'Necesita recordar algo de una llamada a la siguiente sin dejarlo a la vista de todos. Vale en C y en C++.',
    },
    {
      id: 'dentro-de-una-funcion/static',
      padre: 'dentro-de-una-funcion',
      nombre: '`static`, en una variable local',
      categoria: 'norma',
      queEs:
        'Le da a la variable [[duracion-de-almacenamiento|duración estática]], así que tiene un solo sitio para todas las llamadas.',
      porQue: 'Una variable local corriente nace en cada llamada y no recuerda nada de la anterior.',
      detalle: [
        'El nombre sigue valiendo solo entre las llaves de `azar`. Cuando la función vuelve, el valor se queda ahí sin que nadie pueda escribir `x` para verlo.',
        'Si la función se llama a sí misma, todas las llamadas comparten esta variable. Y si la llaman dos hilos a la vez, también.',
      ],
      termino: 'duracion-de-almacenamiento',
      cita: { recurso: C23, lugar: '§6.2.4, párr. 3' },
    },
    {
      id: 'dentro-de-una-funcion/x',
      padre: 'dentro-de-una-funcion',
      nombre: '`x`',
      categoria: 'norma',
      queEs: 'El resto entero que salió la última vez. La llamada siguiente lo toma de aquí.',
      porQue: 'La receta del generador empieza por «toma el resultado de la última vez».',
      termino: 'ambito',
    },
    {
      id: 'dentro-de-una-funcion/uno',
      padre: 'dentro-de-una-funcion',
      nombre: 'El valor inicial',
      categoria: 'norma',
      queEs: 'Lo que vale `x` la primera vez que se llama a la función. Solo se usa esa vez.',
      porQue:
        'Parece que `= 1` se ejecuta en cada llamada, porque está escrito dentro. En realidad se pone una sola vez, antes de que empiece el programa.',
      detalle: [
        'En C el valor inicial de una variable estática tiene que ser una constante, porque se calcula antes de arrancar (C23 §6.7.11, párr. 5).',
        'En C++, si el valor inicial es constante se pone también antes de arrancar (C++23 §6.9.3.2). Si no lo es, se evalúa la primera vez que la ejecución pasa por la declaración, y si llegan dos hilos a la vez uno espera al otro (C++23 §8.8, párr. 3).',
      ],
      cita: { recurso: C23, lugar: '§6.2.4, párr. 3 y §6.7.11, párr. 5' },
    },
    {
      id: 'dentro-de-una-clase',
      padre: null,
      nombre: 'Dentro de una clase',
      categoria: 'norma',
      queEs: 'Un tipo de C++, `Faro`, con un dato común a todos los faros.',
      porQue:
        'Saber cuántos faros hay encendidos no es asunto de ningún faro en concreto. Solo existe en C++.',
    },
    {
      id: 'dentro-de-una-clase/static',
      padre: 'dentro-de-una-clase',
      nombre: '`static`, en un miembro',
      categoria: 'norma',
      queEs: 'Hace que el miembro sea uno solo con duración estática, fuera de cualquier objeto de la clase.',
      porQue: 'Sin ella, cada `Faro` llevaría su propio `encendidos` y todos dirían algo distinto.',
      detalle: [
        'Aunque crees mil faros, `encendidos` existe una sola vez (salvo que lleve además `thread_local`, en cuyo caso hay uno por hilo), y `sizeof(Faro)` no lo cuenta porque no forma parte de ninguno.',
        'Delante de una función miembro quiere decir que se puede llamar sin tener ningún objeto y que, por tanto, dentro no hay `this`.',
      ],
      cita: { recurso: CPP23, lugar: '§11.4.9.3, párr. 1' },
    },
    {
      id: 'dentro-de-una-clase/encendidos',
      padre: 'dentro-de-una-clase',
      nombre: '`encendidos`',
      categoria: 'norma',
      queEs: 'La cuenta de faros encendidos. Se escribe `Faro::encendidos`, sin nombrar ningún faro.',
      porQue:
        'Esta línea solo la declara. Si el programa necesita su sitio en ejecución, hace falta definirla en un único archivo con `int Faro::encendidos = 0;`, o marcarla como `inline` para definirla aquí mismo.',
      cita: { recurso: CPP23, lugar: '§11.4.9.3, párr. 3' },
    },
    {
      id: 'en-un-parametro',
      padre: null,
      nombre: 'En un parámetro',
      categoria: 'norma',
      queEs: 'Un parámetro que se escribe como un array y que en realidad recibe un puntero.',
      porQue:
        'El compilador no sabe cuántos elementos hay al otro lado del puntero, y así se le puede decir. Solo existe en C.',
      capitulo: 'punteros-y-arrays',
      cita: { recurso: C23, lugar: '§6.7.7.4, párr. 6' },
    },
    {
      id: 'en-un-parametro/static',
      padre: 'en-un-parametro',
      nombre: '`static`, entre los corchetes',
      categoria: 'norma',
      queEs:
        'Una garantía de quien llama, según la cual el array que pasa tiene al menos tantos elementos como dice el número.',
      porQue:
        'Con esa garantía, el compilador puede leer los tres primeros sin preguntarse si existen, y avisar a quien pase un puntero nulo.',
      detalle: [
        'Con los otros tres usos solo comparte la palabra, porque no cambia el enlace de `lados` ni cuánto dura.',
        'Pasar un puntero nulo o un array con menos elementos es comportamiento indefinido.',
      ],
      cita: { recurso: C23, lugar: '§6.7.7.4, párr. 6' },
    },
    {
      id: 'en-un-parametro/lados',
      padre: 'en-un-parametro',
      nombre: '`lados`',
      categoria: 'norma',
      queEs:
        'Un puntero al primero de los lados. Dentro de la función, `sizeof(lados)` da lo que mide un puntero.',
      porQue:
        'Un array no se copia al pasarlo a una función, sino que viaja la dirección de su primer elemento.',
      capitulo: 'punteros-y-arrays',
    },
    {
      id: 'en-un-parametro/tres',
      padre: 'en-un-parametro',
      nombre: 'El mínimo',
      categoria: 'norma',
      queEs: 'Cuántos elementos hay como mínimo. Puede haber más.',
      porQue: 'Sin `static` delante, este 3 se puede escribir y no obliga a nadie a nada.',
      sinElla: '`static` entre los corchetes necesita un tamaño detrás. Sin él, la declaración no compila.',
    },
  ],
  matices: [
    {
      id: 'dura-lo-mismo',
      verbo: 'equivale',
      directa: 'dura lo mismo que',
      inversa: 'dura lo mismo que',
      queSignifica:
        'Los dos tienen la misma duración de almacenamiento, aunque se vean desde lugares distintos.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'fuera-de-las-funciones/static',
      hacia: 'fuera-de-las-funciones/intentos',
      explicacion: 'Decide que solo este archivo puede nombrarla, que es la pregunta del enlace.',
    },
    {
      tipo: 'controla',
      desde: 'dentro-de-una-funcion/static',
      hacia: 'dentro-de-una-funcion/x',
      explicacion: 'Alarga el sitio a todo el programa, que es la pregunta de la duración.',
    },
    {
      tipo: 'controla',
      desde: 'dentro-de-una-funcion/static',
      hacia: 'dentro-de-una-funcion/uno',
      explicacion:
        'Por ella, el valor inicial se pone una sola vez. Sin `static` se pondría en cada llamada.',
    },
    {
      tipo: 'alimenta',
      desde: 'dentro-de-una-funcion/uno',
      hacia: 'dentro-de-una-funcion/x',
      explicacion: 'Es el valor que encuentra la primera llamada.',
    },
    {
      tipo: 'controla',
      desde: 'dentro-de-una-clase/static',
      hacia: 'dentro-de-una-clase/encendidos',
      explicacion: 'Lo saca de los objetos y deja uno con duración estática para toda la clase.',
    },
    {
      tipo: 'necesita',
      desde: 'en-un-parametro/static',
      hacia: 'en-un-parametro/tres',
      explicacion: 'Sin un número detrás no hay mínimo que exigir.',
    },
    {
      tipo: 'describe',
      desde: 'en-un-parametro/static',
      hacia: 'en-un-parametro/lados',
      explicacion: 'Dice cuántos elementos hay, al menos, a partir de la dirección que llega.',
    },
    {
      tipo: 'equivale',
      matiz: 'dura-lo-mismo',
      desde: 'fuera-de-las-funciones/intentos',
      hacia: 'dentro-de-una-funcion/x',
      explicacion:
        'Las dos existen durante todo el programa. A una la ve el archivo entero y a la otra, una función.',
    },
    {
      tipo: 'equivale',
      matiz: 'dura-lo-mismo',
      desde: 'dentro-de-una-funcion/x',
      hacia: 'dentro-de-una-clase/encendidos',
      explicacion: 'También `encendidos` está en un sitio fijo mientras dura el programa, haya faros o no.',
    },
  ],
  recorridos: [
    {
      id: 'que-pregunta-contesta',
      titulo: 'A qué pregunta contesta cada una',
      pasos: [
        {
          pieza: 'fuera-de-las-funciones/static',
          texto:
            'Fuera de las funciones, `static` contesta a la segunda pregunta, la del enlace. Nadie fuera de este archivo puede nombrar la variable.',
        },
        {
          pieza: 'dentro-de-una-funcion/static',
          texto:
            'Dentro de `azar`, `static` contesta a la tercera pregunta, la de la duración, y hace que el sitio dure todo el programa.',
        },
        {
          pieza: 'dentro-de-una-clase/static',
          texto:
            'En la clase, `static` contesta también a la tercera pregunta y deja un solo `encendidos` para todos los faros, en vez de uno dentro de cada objeto.',
        },
        {
          pieza: 'en-un-parametro/static',
          texto:
            'Entre los corchetes, `static` no contesta a ninguna de las cuatro preguntas, porque solo indica a la función que al otro lado de la dirección hay al menos tres enteros.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: C23, lugar: '§6.2.2, §6.2.4, §6.7.7.4 y §6.7.11' },
    { recurso: CPP23, lugar: '§6.9.3.2, §8.8 y §11.4.9' },
  ],
};

export default diseccion;
