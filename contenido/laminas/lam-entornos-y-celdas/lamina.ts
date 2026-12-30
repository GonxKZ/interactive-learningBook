import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const SICP: Cita = { recurso: '06-1996-abelson-sussman-sicp-2ed', lugar: '§4.1, pág. 492 y 493' };
const STRACHEY: Cita = {
  recurso: '05-1967-strachey-fundamental-concepts-in-programming-languages',
  lugar: '§3.3.2',
};

const nombres: readonly Pieza[] = [
  {
    id: 'cadena',
    padre: null,
    nombre: 'El entorno de `principal`',
    ingles: 'environment',
    categoria: 'implementacion',
    termino: 'entorno',
    queEs: 'La cadena que hay que recorrer para encontrar un nombre desde el bloque de `principal`.',
    porQue: 'El mismo nombre puede estar declarado en varios sitios. La cadena dice en qué orden se mira.',
    sinElla: 'El nodo `a` del árbol sería una palabra sin nada detrás.',
    detalle: [
      'Se empieza por el último eslabón que se ha puesto y se va hacia fuera. El primero que tenga el nombre gana.',
      'Ninguno de los eslabones se modifica después de hacerlo.',
    ],
    cita: SICP,
  },
  {
    id: 'eslabon-de-b',
    padre: 'cadena',
    nombre: 'El eslabón `b`',
    categoria: 'implementacion',
    queEs: 'El último que se ha puesto, al ejecutar `sea b = contador();`.',
    porQue: 'Declarar un nombre es añadir un eslabón a lo que ya había.',
    sinElla: 'Desde `principal` no habría manera de llamar al segundo contador.',
    detalle: ['Lleva tres cosas: el nombre, un hilo hasta su celda y otro hasta el eslabón anterior.'],
  },
  {
    id: 'eslabon-de-a',
    padre: 'cadena',
    nombre: 'El eslabón `a`',
    categoria: 'implementacion',
    queEs: 'El que se puso al ejecutar `sea a = contador();`, una línea antes.',
    porQue: 'Las líneas que hay entre las dos declaraciones ven `a` y no ven `b`.',
    sinElla: 'Se perdería el primer contador, con lo que lleve contado.',
  },
  {
    id: 'eslabones-de-fuera',
    padre: 'cadena',
    nombre: 'Los eslabones de fuera',
    categoria: 'implementacion',
    queEs: 'La función `contador`, las dos constantes de la caja y las nueve funciones de la biblioteca.',
    porQue:
      'Se declaran al cargar el programa, antes de llamar a `principal`, y las ve todo lo que viene detrás.',
    sinElla: '`escribe` no querría decir nada.',
    familia: { cuantas: 12, seDistinguenPor: 'su nombre' },
    detalle: [
      '`principal` no está. Una función de L no se ve a sí misma, y por eso no puede llamarse.',
      '`escribe` es la última de la cadena, la más lejana de todas.',
    ],
  },
];

const celdas: readonly Pieza[] = [
  {
    id: 'almacen',
    padre: null,
    nombre: 'El almacén',
    ingles: 'store',
    categoria: 'implementacion',
    termino: 'almacen',
    queEs: 'Todas las celdas que hay en este momento, cada una con su valor.',
    porQue:
      'Dos sitios del programa pueden usar la misma variable. Para que uno vea lo que escribe el otro, el valor tiene que estar en un solo lugar.',
    sinElla: 'Los nombres llevarían a ninguna parte.',
    detalle: ['En el intérprete no hay nada que se llame así. Las celdas son objetos en la memoria de Node.'],
    cita: STRACHEY,
  },
  {
    id: 'celda-de-a',
    padre: 'almacen',
    nombre: 'La celda de `a`',
    categoria: 'implementacion',
    queEs: 'Guarda la primera clausura que ha devuelto `contador`.',
    porQue:
      'Un `sea` también tiene celda, aunque su valor no vaya a cambiar. Así solo hay una manera de leer un nombre.',
    sinElla: 'El eslabón `a` no llevaría a ningún valor.',
  },
  {
    id: 'celda-de-b',
    padre: 'almacen',
    nombre: 'La celda de `b`',
    categoria: 'implementacion',
    queEs: 'Guarda la segunda clausura.',
    porQue: 'Cada llamada a `contador` devuelve una clausura distinta, y hay que guardar las dos.',
    sinElla: 'El eslabón `b` no llevaría a ningún valor.',
  },
  {
    id: 'celda-de-n-1',
    padre: 'almacen',
    nombre: 'La primera celda de `n`',
    categoria: 'implementacion',
    queEs: 'La cuenta de `a`. Vale 0 hasta que alguien llame a `a`.',
    porQue: 'La hizo `var n = 0;` en la primera llamada a `contador`.',
    sinElla: '`a` no tendría dónde llevar la cuenta de una llamada a la siguiente.',
    detalle: [
      'La llamada que la creó ya ha terminado. La celda sigue porque la clausura llega hasta ella.',
      'Desde `principal` no se puede escribir `n`. Solo la cambian las llamadas a `a`.',
    ],
  },
  {
    id: 'celda-de-n-2',
    padre: 'almacen',
    nombre: 'La segunda celda de `n`',
    categoria: 'implementacion',
    queEs: 'La cuenta de `b`. También vale 0, y no tiene que ver con la otra.',
    porQue: 'La hizo la misma línea, `var n = 0;`, en la segunda llamada.',
    sinElla: '`b` no tendría dónde llevar la cuenta.',
  },
];

const clausuras: readonly Pieza[] = [
  {
    id: 'clausura-1',
    padre: null,
    nombre: 'La clausura de `a`',
    ingles: 'closure',
    categoria: 'implementacion',
    termino: 'clausura',
    queEs: 'Un valor con dos hilos, uno hasta el código y otro hasta el entorno en el que se creó.',
    porQue: 'El código dice `n = n + 1` y no dice qué `n`. El entorno, sí.',
    sinElla: 'La celda de `a` estaría vacía.',
    cita: SICP,
  },
  {
    id: 'clausura-2',
    padre: null,
    nombre: 'La clausura de `b`',
    categoria: 'implementacion',
    termino: 'clausura',
    queEs: 'Otro valor, con el mismo código y otro entorno.',
    porQue: 'La función se ha creado dos veces, una por llamada a `contador`.',
    sinElla: 'La celda de `b` estaría vacía.',
  },
  {
    id: 'eslabon-de-n-1',
    padre: null,
    nombre: 'El eslabón `n` de la primera llamada',
    categoria: 'implementacion',
    queEs: 'El principio del entorno que guarda la clausura de `a`.',
    porQue: 'Lo puso `var n = 0;` y era el último cuando se creó la función.',
    sinElla: 'La función buscaría `n` en los eslabones de fuera y no la encontraría.',
    detalle: ['Detrás de él están los eslabones de fuera, los mismos que ve `principal` menos `contador`.'],
  },
  {
    id: 'eslabon-de-n-2',
    padre: null,
    nombre: 'El eslabón `n` de la segunda llamada',
    categoria: 'implementacion',
    queEs: 'El principio del entorno que guarda la clausura de `b`.',
    porQue: 'La segunda llamada a `contador` ejecutó otra vez la declaración.',
    sinElla: 'La función no encontraría su `n`.',
  },
  {
    id: 'codigo',
    padre: null,
    nombre: 'El código de la función',
    categoria: 'implementacion',
    queEs: 'El nodo del árbol que empieza en la línea 3, con `n = n + 1;` y `devuelve n;` dentro.',
    porQue: 'Es lo que hay que hacer cada vez que se llame a cualquiera de los dos contadores.',
    sinElla: 'Las dos clausuras serían un entorno sin nada que hacer con él.',
    detalle: ['Hay uno solo. El texto del programa no se repite por ejecutarlo dos veces.'],
  },
];

const lamina: Lamina = {
  id: 'lam-entornos-y-celdas',
  titulo: 'Dos contadores en la memoria del intérprete',
  pregunta: '¿Por qué dos funciones con el mismo código llevan cuentas distintas?',
  omite: [
    'Las celdas de los eslabones de fuera no están dibujadas. Tienen cada una la suya, con una función o un número.',
    'Es la memoria del intérprete de este capítulo. El del libro no tiene cadenas, porque el resolutor ya ha dicho en qué lugar está cada variable.',
    'El lugar de cada pieza en el dibujo no dice nada de su dirección en la memoria.',
  ],
  fuentes: [SICP, STRACHEY],
  piezas: [...nombres, ...celdas, ...clausuras],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'eslabon-de-b',
      hacia: 'eslabon-de-a',
      explicacion: 'Si el nombre que se busca no es `b`, se sigue por aquí.',
    },
    {
      tipo: 'apunta',
      desde: 'eslabon-de-a',
      hacia: 'eslabones-de-fuera',
      explicacion: 'Se acaba el bloque de `principal` y empieza lo que se declaró fuera.',
    },
    {
      tipo: 'apunta',
      desde: 'eslabon-de-a',
      hacia: 'celda-de-a',
      explicacion: 'Escribir `a` en `principal` lleva a esta celda.',
    },
    {
      tipo: 'apunta',
      desde: 'eslabon-de-b',
      hacia: 'celda-de-b',
      explicacion: 'Escribir `b` en `principal` lleva a esta celda.',
    },
    { tipo: 'apunta', desde: 'celda-de-a', hacia: 'clausura-1', explicacion: 'Es el valor de `a`.' },
    { tipo: 'apunta', desde: 'celda-de-b', hacia: 'clausura-2', explicacion: 'Es el valor de `b`.' },
    {
      tipo: 'apunta',
      desde: 'clausura-1',
      hacia: 'codigo',
      explicacion: 'Lo que hay que ejecutar al llamar a `a`.',
    },
    {
      tipo: 'apunta',
      desde: 'clausura-2',
      hacia: 'codigo',
      explicacion: 'El mismo nodo que la otra. Aquí se juntan dos hilos.',
    },
    {
      tipo: 'apunta',
      desde: 'clausura-1',
      hacia: 'eslabon-de-n-1',
      explicacion: 'Dónde empezar a buscar los nombres libres del código.',
    },
    {
      tipo: 'apunta',
      desde: 'clausura-2',
      hacia: 'eslabon-de-n-2',
      explicacion: 'Dónde empezar a buscar, y es otro sitio que en la otra clausura.',
    },
    {
      tipo: 'apunta',
      desde: 'eslabon-de-n-1',
      hacia: 'celda-de-n-1',
      explicacion: 'La `n` de esta clausura.',
    },
    {
      tipo: 'apunta',
      desde: 'eslabon-de-n-2',
      hacia: 'celda-de-n-2',
      explicacion: 'La `n` de esta otra.',
    },
    {
      tipo: 'apunta',
      desde: 'eslabon-de-n-1',
      hacia: 'eslabones-de-fuera',
      explicacion: 'Aquí se juntan las tres cadenas. Las tres ven la misma biblioteca.',
    },
    {
      tipo: 'apunta',
      desde: 'eslabon-de-n-2',
      hacia: 'eslabones-de-fuera',
      explicacion: 'La segunda llamada partió del mismo sitio que la primera.',
    },
    {
      tipo: 'necesita',
      desde: 'clausura-1',
      hacia: 'eslabon-de-n-1',
      explicacion: 'Sin su entorno, el código no sabría qué `n` cambiar.',
    },
    {
      tipo: 'necesita',
      desde: 'clausura-2',
      hacia: 'eslabon-de-n-2',
      explicacion: 'Sin su entorno, el código no sabría qué `n` cambiar.',
    },
    {
      tipo: 'necesita',
      desde: 'eslabon-de-n-1',
      hacia: 'celda-de-n-1',
      explicacion: 'Mientras exista este hilo, el recolector de basura no se lleva la celda.',
    },
    {
      tipo: 'necesita',
      desde: 'eslabon-de-n-2',
      hacia: 'celda-de-n-2',
      explicacion: 'Mientras exista este hilo, el recolector de basura no se lleva la celda.',
    },
    { tipo: 'necesita', desde: 'clausura-1', hacia: 'codigo', explicacion: 'Un entorno no hace nada solo.' },
    { tipo: 'necesita', desde: 'clausura-2', hacia: 'codigo', explicacion: 'Un entorno no hace nada solo.' },
    {
      tipo: 'necesita',
      desde: 'eslabon-de-a',
      hacia: 'celda-de-a',
      explicacion: 'Un nombre sin celda no vale nada.',
    },
    {
      tipo: 'necesita',
      desde: 'eslabon-de-b',
      hacia: 'celda-de-b',
      explicacion: 'Un nombre sin celda no vale nada.',
    },
    {
      tipo: 'precede',
      desde: 'eslabon-de-a',
      hacia: 'eslabon-de-b',
      explicacion: 'Se declaró una línea antes, y por eso `a` no puede ver a `b`.',
    },
  ],
  recorridos: [
    {
      id: 'llamar-a-a',
      titulo: 'Lo que pasa al escribir a()',
      pasos: [
        { pieza: 'eslabon-de-b', texto: 'Se busca `a`. El primer eslabón se llama `b`, así que se sigue.' },
        { pieza: 'eslabon-de-a', texto: 'Este sí se llama `a`.' },
        { pieza: 'celda-de-a', texto: 'En su celda hay una clausura.' },
        { pieza: 'clausura-1', texto: 'Tiene un código que ejecutar y un entorno con el que ejecutarlo.' },
        { pieza: 'codigo', texto: 'La primera sentencia es `n = n + 1;`, y hace falta saber qué `n` es.' },
        { pieza: 'eslabon-de-n-1', texto: 'Se busca en el entorno de la clausura, y está a la primera.' },
        { pieza: 'celda-de-n-1', texto: 'Aquí había un 0 y ahora hay un 1. Nada más ha cambiado.' },
      ],
    },
    {
      id: 'crear-un-contador',
      titulo: 'Cómo nació el segundo contador',
      pasos: [
        {
          pieza: 'eslabones-de-fuera',
          texto: '`contador` se llama con el entorno que tenía al declararse, el de la biblioteca.',
        },
        { pieza: 'celda-de-n-2', texto: '`var n = 0;` hace una celda nueva con un 0.' },
        { pieza: 'eslabon-de-n-2', texto: 'Y un eslabón nuevo que lleva a ella.' },
        {
          pieza: 'codigo',
          texto: '`devuelve fn() …` no ejecuta el cuerpo de la función. Solo toma nota de dónde está.',
        },
        { pieza: 'clausura-2', texto: 'La clausura guarda ese código y la cadena que hay en ese momento.' },
        { pieza: 'eslabon-de-b', texto: 'De vuelta en `principal`, la clausura recibe el nombre `b`.' },
      ],
    },
  ],
};

export default lamina;
