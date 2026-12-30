import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const marcos = (lugar: string): Cita => ({ recurso: '09-2026-cpython-frames', lugar });
const interprete = (lugar: string): Cita => ({ recurso: '09-2026-cpython-interpreter', lugar });
const referencias = (lugar: string): Cita => ({ recurso: '09-2026-cpython-stackrefs', lugar });

const pilaDeC: readonly Pieza[] = [
  {
    id: 'pila-de-c',
    padre: null,
    nombre: 'La pila de C',
    categoria: 'implementacion',
    queEs: 'La pila que da el sistema operativo al hilo, con los marcos de las funciones de C.',
    porQue: 'CPython es un programa en C, y sus funciones se llaman como las de cualquier otro.',
    sinElla: 'El intérprete no podría ejecutarse.',
    detalle: ['En Linux suele tener un tope de 8 MiB.'],
  },
  {
    id: 'bucle-del-interprete',
    padre: 'pila-de-c',
    nombre: 'El bucle',
    ingles: '_PyEval_EvalFrameDefault',
    categoria: 'implementacion',
    queEs: 'Una sola función de C que ejecuta todas las llamadas de Python que hay arriba.',
    porQue:
      'Desde la 3.11, cuando una función de Python llama a otra, el bucle cambia de marco y sigue. No se llama a sí mismo.',
    sinElla: 'Nadie leería las instrucciones.',
    cita: interprete('«Python-to-Python calls»'),
  },
];

const pilaDelHilo: readonly Pieza[] = [
  {
    id: 'pila-del-hilo',
    padre: null,
    nombre: 'La pila de Python de este hilo',
    ingles: 'per-thread stack',
    categoria: 'implementacion',
    queEs: 'Un trozo de memoria del montón donde los marcos van uno detrás de otro.',
    porQue: 'Poner un marco es avanzar un puntero, sin pedir memoria. Y los que se usan juntos están juntos.',
    sinElla: 'Cada llamada tendría que pedir memoria para su marco, como hasta la 3.10.',
    cita: marcos('«Allocation»'),
  },
  {
    id: 'marco-del-archivo',
    padre: 'pila-del-hilo',
    nombre: 'Marco del archivo',
    categoria: 'implementacion',
    queEs: 'El del código que está fuera de cualquier función.',
    porQue: 'Un archivo se compila a un objeto de código, y ejecutarlo necesita un marco como los demás.',
    sinElla: 'El de `total` no tendría a dónde volver.',
  },
  {
    id: 'marco-de-total',
    padre: 'pila-del-hilo',
    nombre: 'Marco de `total`',
    categoria: 'implementacion',
    queEs: 'Una llamada a `total(contar(3))`, que está pidiendo el siguiente valor.',
    porQue: 'Cada llamada tiene sus variables y va por su propia instrucción.',
    sinElla: 'La suma que se lleva hecha no estaría en ninguna parte.',
    termino: 'marco-de-llamada',
    cita: marcos('«Layout»'),
  },
  {
    id: 'fijos',
    padre: 'marco-de-total',
    nombre: 'Los datos fijos',
    ingles: 'specials',
    categoria: 'implementacion',
    queEs: 'Ochenta bytes con lo mismo en todos los marcos.',
    porQue: 'Van primero, y como miden siempre igual, se sabe dónde empieza lo que sigue.',
    sinElla: 'El intérprete no sabría qué código ejecutar ni por dónde iba.',
    cifras: [
      {
        nombre: 'Lo que miden',
        valor: '80 bytes',
        categoria: 'implementacion',
        matiz: 'en CPython 3.14 con GIL, en 64 bits',
      },
    ],
    cita: marcos('«Specials»'),
  },
  {
    id: 'puntero-al-codigo',
    padre: 'fijos',
    nombre: 'Código',
    categoria: 'implementacion',
    queEs: 'El puntero al objeto de código de `total`.',
    porQue: 'De ahí salen las instrucciones, las constantes y cuánta pila hay que apartar.',
    termino: 'objeto-de-codigo',
  },
  {
    id: 'instruccion',
    padre: 'fijos',
    nombre: 'Por dónde va',
    ingles: 'instr_ptr',
    categoria: 'implementacion',
    queEs: 'El puntero a la instrucción que se está ejecutando, un `FOR_ITER`.',
    porQue: 'Cuando la llamada a otra función termina, hay que seguir por donde se dejó.',
    sinElla: 'Al volver no se sabría por dónde seguir.',
  },
  {
    id: 'marco-anterior',
    padre: 'fijos',
    nombre: 'Marco anterior',
    ingles: 'previous',
    categoria: 'implementacion',
    queEs: 'El puntero al marco de quien llamó.',
    porQue:
      'Aunque los marcos estén seguidos, los de los generadores no lo están, y hay que poder saltar de unos a otros.',
    sinElla: 'Un error no podría enseñar por dónde se ha pasado.',
  },
  {
    id: 'variables',
    padre: 'marco-de-total',
    nombre: 'Las variables',
    ingles: 'locals',
    categoria: 'implementacion',
    queEs: 'Tres casillas de ocho bytes, para `pasos`, `suma` y `x`.',
    porQue:
      'El compilador las numera, y leer una es sumar su número a una dirección. No se busca ningún nombre.',
    sinElla: 'Habría que buscar cada variable en un diccionario, como las del archivo.',
    cita: marcos('«Layout»'),
  },
  {
    id: 'pila-de-valores',
    padre: 'marco-de-total',
    nombre: 'La pila de valores',
    ingles: 'evaluation stack',
    categoria: 'implementacion',
    queEs: 'Sitio para los valores con los que trabajan las instrucciones. Ahora tiene el recorrido.',
    porQue: 'El compilador ha calculado cuántos caben a la vez, y se aparta todo de golpe.',
    sinElla: 'Las instrucciones no tendrían de dónde sacar los valores.',
    cita: interprete('«The evaluation stack»'),
  },
  {
    id: 'referencia',
    padre: 'pila-de-valores',
    nombre: 'Una referencia con marca',
    ingles: '_PyStackRef',
    categoria: 'implementacion',
    queEs: 'La dirección de un objeto, con una marca en los bits más bajos.',
    porQue:
      'La marca dice si al quitar el valor de la pila hay que restar uno en el contador. Si la referencia es prestada, no.',
    sinElla: 'Poner una variable en la pila sería siempre una suma y una resta en su contador.',
    detalle: ['Con los dos bits a uno, lo que hay ahí es un entero pequeño, sin ningún objeto.'],
    cita: referencias('«Shape and tagging»'),
  },
];

const generador: readonly Pieza[] = [
  {
    id: 'generador',
    padre: null,
    nombre: 'El generador',
    categoria: 'implementacion',
    queEs: 'El objeto que devolvió `contar(3)`. Está en el montón, como cualquier otro.',
    porQue: 'Alguien puede guardarlo y seguir pidiéndole valores cuando `total` ya no exista.',
    sinElla: '`total` no tendría nada que recorrer.',
    cita: marcos('«Generators and Coroutines»'),
  },
  {
    id: 'cabecera-del-generador',
    padre: 'generador',
    nombre: 'Su cabecera',
    categoria: 'implementacion',
    queEs: 'El contador de referencias y el tipo.',
    porQue: 'Es un objeto de Python, y todos empiezan igual.',
    sinElla: 'No se sabría cuándo se puede liberar.',
    capitulo: 'pyobject',
  },
  {
    id: 'marco-de-contar',
    padre: 'generador',
    nombre: 'Marco de `contar`',
    categoria: 'implementacion',
    queEs: 'Un marco como los otros, metido dentro del objeto.',
    porQue:
      'Cuando `contar` da un valor, su marco tiene que quedarse como está hasta que le pidan el siguiente. En la pila lo pisaría la próxima llamada.',
    sinElla: 'Después del primer valor no se sabría cuánto vale `n`.',
    cita: marcos('«Generators and Coroutines»'),
  },
  {
    id: 'variables-de-contar',
    padre: 'marco-de-contar',
    nombre: '`hasta` y `n`',
    categoria: 'implementacion',
    queEs: 'Las variables de `contar`, que siguen vivas entre un valor y otro.',
    porQue: 'El `while` tiene que seguir por donde iba.',
    sinElla: 'La cuenta empezaría de cero cada vez.',
  },
];

const lamina: Lamina = {
  id: 'lam-marcos-en-la-pila-por-hilo',
  titulo: 'Dónde están los marcos mientras se recorre un generador',
  pregunta: '`total` llama a `contar`. ¿Por qué el marco de uno está en la pila y el del otro, no?',
  omite: [
    'El programa es `total(contar(3))`, parado justo cuando `total` ha pedido un valor y `contar` lo está calculando.',
    'De los datos fijos solo se dibujan tres. También están la función, las variables globales, las que trae Python y el tope de la pila.',
    'Al fondo de la pila de C hay además un marco pequeño que hace de tope, para que volver sea igual en todos los casos.',
    'Es CPython 3.14 con GIL.',
  ],
  fuentes: [
    marcos('«Allocation» y «Layout»'),
    interprete('«The call stack»'),
    referencias('«Shape and tagging»'),
  ],
  piezas: [...pilaDeC, ...pilaDelHilo, ...generador],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'bucle-del-interprete',
      hacia: 'marco-de-total',
      explicacion:
        'Tiene en un registro la dirección del marco que está ejecutando, y para llamar o volver la cambia.',
    },
    {
      tipo: 'apunta',
      desde: 'marco-anterior',
      hacia: 'marco-del-archivo',
      explicacion: 'Es quien llamó a `total`.',
    },
    {
      tipo: 'apunta',
      desde: 'marco-de-contar',
      hacia: 'marco-de-total',
      explicacion:
        'Mientras se ejecuta, su marco anterior es el de quien le pidió el valor. Puede ser otro la próxima vez.',
    },
    {
      tipo: 'apunta',
      desde: 'referencia',
      hacia: 'generador',
      explicacion: 'El `for` guarda en la pila lo que está recorriendo.',
    },
    {
      tipo: 'necesita',
      desde: 'pila-de-valores',
      hacia: 'instruccion',
      explicacion: 'Sabiendo por qué instrucción va, se sabe cuántos valores tiene que haber.',
    },
    {
      tipo: 'describe',
      desde: 'puntero-al-codigo',
      hacia: 'variables',
      explicacion: 'El objeto de código dice cuántas hay y cómo se llaman.',
    },
    {
      tipo: 'equivale',
      desde: 'marco-de-contar',
      hacia: 'fijos',
      explicacion: 'También empieza con los mismos ochenta bytes, y por eso el bucle lo trata igual.',
    },
    {
      tipo: 'posee',
      desde: 'cabecera-del-generador',
      hacia: 'variables-de-contar',
      explicacion: 'Cuando el contador del generador llega a cero, se sueltan las variables de su marco.',
    },
  ],
  recorridos: [
    {
      id: 'pedir-un-valor',
      titulo: 'Pedir el siguiente valor',
      pasos: [
        { pieza: 'instruccion', texto: '`total` está en su `FOR_ITER`.' },
        { pieza: 'referencia', texto: 'En lo alto de su pila está el generador.' },
        { pieza: 'marco-de-contar', texto: 'El bucle pasa al marco que hay dentro de él.' },
        { pieza: 'variables-de-contar', texto: '`n` vale lo que valía cuando dio el valor anterior.' },
        {
          pieza: 'marco-de-total',
          texto: 'Con el `yield` se vuelve aquí, y el marco de `contar` se queda esperando.',
        },
      ],
    },
    {
      id: 'llamar',
      titulo: 'Una llamada corriente',
      pasos: [
        { pieza: 'bucle-del-interprete', texto: 'El bucle encuentra un `CALL` a una función de Python.' },
        { pieza: 'pila-del-hilo', texto: 'Aparta sitio detrás del último marco.' },
        { pieza: 'fijos', texto: 'Escribe los datos fijos, y entre ellos quién llama.' },
        { pieza: 'variables', texto: 'Pone los argumentos en las primeras casillas.' },
        {
          pieza: 'bucle-del-interprete',
          texto: 'Y sigue, en la misma función de C, con las instrucciones de la nueva.',
        },
      ],
    },
  ],
};

export default lamina;
