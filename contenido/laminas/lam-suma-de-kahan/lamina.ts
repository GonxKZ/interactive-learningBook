import type { Lamina } from '#dominio/anatomia/lamina.ts';

const goldberg = (lugar: string) => ({ recurso: 'goldberg-1991-floating-point', lugar });

const lamina: Lamina = {
  id: 'lam-suma-de-kahan',
  titulo: 'La libreta de Kahan',
  pregunta: '¿Cómo se recupera lo que se cae al sumar un número pequeño a uno grande?',
  omite: [
    'Los números llevan tres cifras decimales, para poder seguir la cuenta. La máquina hace lo mismo con 24 cifras binarias.',
    'Los cinco sumandos son iguales. Con números distintos funciona igual mientras ninguno sea mayor que lo que ya hay sumado. Si llega uno mayor, `t − s` puede dejar de ser exacta, y lo que se pierde no se apunta.',
  ],
  fuentes: [goldberg('teorema 8, p. 221')],
  piezas: [
    {
      id: 's',
      padre: null,
      nombre: '`s`, lo que va sumado',
      categoria: 'implementacion',
      queEs: 'El total hasta ahora. Empieza en 100.',
      porQue: 'Es lo que devuelve la función cuando se acaba la lista.',
      sinElla: 'No habría a qué sumar.',
      detalle: ['Con tres cifras, entre 100 y 1000 va de uno en uno. No existe el 100,4.'],
    },
    {
      id: 'sumando',
      padre: null,
      nombre: 'El sumando',
      categoria: 'ilustracion',
      queEs: 'El número que toca de la lista. Aquí siempre es 0,4, cuatro bolas de una décima.',
      porQue: 'Es menos de la mitad de lo que separa a 100 de 101. Solo, no consigue mover el total.',
      sinElla: 'La vuelta no tiene nada que añadir.',
    },
    {
      id: 'c',
      padre: null,
      nombre: '`c`, la libreta',
      ingles: 'compensation',
      categoria: 'implementacion',
      queEs: 'Lo que se sumó de más en la vuelta anterior. Si es negativo, lo que faltó.',
      porQue: 'Es una cantidad pequeña y tiene su propia variable, así que conserva todas sus cifras.',
      sinElla: 'Cada 0,4 se perdería entero, y al final seguiría habiendo 100.',
      detalle: ['Al acabar puede quedar algo apuntado que ya no se devuelve. No pasa de media ulp.'],
      termino: 'suma-compensada',
      cita: goldberg('teorema 8, p. 221'),
    },
    {
      id: 'y',
      padre: null,
      nombre: '`y`, lo que hay que sumar',
      categoria: 'implementacion',
      queEs: 'El sumando con la deuda ya arreglada, `x − c`.',
      porQue: 'Si en la vuelta anterior faltaron cuatro décimas, en esta se piden ocho.',
      sinElla: 'La libreta se llenaría de apuntes que nadie lee.',
    },
    {
      id: 'redondeo',
      padre: null,
      nombre: 'Entre dos vecinos',
      ingles: 'rounding',
      categoria: 'norma',
      queEs: 'La regla que va de un número que existe al siguiente. La bola es la suma exacta.',
      porQue: 'Cuando la suma cae en medio, hay que elegir el más cercano.',
      termino: 'redondeo',
    },
    {
      id: 't',
      padre: null,
      nombre: '`t`, el total nuevo',
      categoria: 'implementacion',
      queEs: '`s + y`, ya redondeado a tres cifras.',
      porQue: 'Hace falta tener a la vez el total de antes y el de ahora, para poder compararlos.',
      sinElla: 'No habría manera de saber cuánto ha llegado.',
    },
    {
      id: 'llegado',
      padre: null,
      nombre: '`t − s`, lo que ha llegado',
      categoria: 'implementacion',
      queEs: 'Cuánto ha crecido el total de verdad. Aquí, nada o una unidad entera.',
      porQue: 'Son dos números cercanos y su resta es exacta. Al quitarle `y` queda el error, con su signo.',
      sinElla: 'La libreta no tendría qué apuntar.',
      detalle: [
        'En el papel, `t − s` es `y` y la resta siguiente da 0. Un compilador con `-ffast-math` lo simplifica así y borra la libreta.',
      ],
      cita: goldberg('p. 221'),
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'sumando', hacia: 'y', explicacion: 'Sus cuatro décimas.' },
    {
      tipo: 'alimenta',
      desde: 'c',
      hacia: 'y',
      explicacion: 'Se resta. Si es negativa, son décimas que se añaden.',
    },
    { tipo: 'alimenta', desde: 's', hacia: 'redondeo', explicacion: 'Dice en qué número empieza la regla.' },
    { tipo: 'alimenta', desde: 'y', hacia: 'redondeo', explicacion: 'Dice cuánto se anda por ella.' },
    {
      tipo: 'transforma',
      desde: 'redondeo',
      hacia: 't',
      explicacion: 'Se queda con el extremo más cercano.',
    },
    { tipo: 'alimenta', desde: 't', hacia: 'llegado', explicacion: 'Es el total de ahora.' },
    { tipo: 'alimenta', desde: 's', hacia: 'llegado', explicacion: 'Es el total de antes, que se le resta.' },
    {
      tipo: 'necesita',
      desde: 'c',
      hacia: 'llegado',
      explicacion: 'El apunte es la diferencia entre lo que ha llegado y lo que se quería sumar.',
    },
    { tipo: 'necesita', desde: 'c', hacia: 'y', explicacion: 'Es la otra mitad de esa diferencia.' },
    {
      tipo: 'transforma',
      desde: 't',
      hacia: 's',
      explicacion: 'En la vuelta siguiente es el total de antes.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'La segunda vuelta, paso a paso',
      pasos: [
        { pieza: 's', texto: 'El total es 100. En la primera vuelta llegó un 0,4 y no se ha notado.' },
        { pieza: 'c', texto: 'La libreta dice −0,4. Son cuatro décimas que faltan.' },
        { pieza: 'y', texto: 'Llega otro 0,4. Quitarle −0,4 es añadirle 0,4, así que `y` vale 0,8.' },
        { pieza: 'redondeo', texto: '100 más 0,8 son 100,8. Está más cerca de 101.' },
        { pieza: 't', texto: 'El total nuevo es 101.' },
        { pieza: 'llegado', texto: '101 menos 100 es 1. Ha llegado una unidad entera.' },
        { pieza: 'c', texto: 'Se querían sumar 0,8 y ha llegado 1. Se apunta 0,2, dos décimas que sobran.' },
        {
          pieza: 's',
          texto: '`t` pasa a ser el total de antes, y la vuelta siguiente quitará esas dos décimas.',
        },
      ],
    },
    {
      id: 'las-cinco',
      titulo: 'Cinco veces 0,4',
      pasos: [
        { pieza: 'c', texto: 'Primera vuelta. El total no se mueve y faltan 0,4.' },
        { pieza: 'c', texto: 'Segunda. El total llega a 101 y sobran 0,2.' },
        { pieza: 'c', texto: 'Tercera. Sigue en 101 y faltan 0,2.' },
        { pieza: 'c', texto: 'Cuarta. Pasa a 102 y sobran 0,4.' },
        {
          pieza: 'c',
          texto: 'Quinta. Hay que sumar 0,4 menos 0,4. No falta ni sobra nada, y 102 es la suma exacta.',
        },
      ],
    },
    {
      id: 'sin-libreta',
      titulo: 'Si el compilador simplifica',
      pasos: [
        {
          pieza: 'llegado',
          texto: 'Con `-ffast-math`, el compilador cambia `t − s` por `y`, porque en el papel son iguales.',
        },
        {
          pieza: 'c',
          texto:
            '`y − y` es 0. La libreta se queda en blanco en todas las vueltas y desaparece del programa.',
        },
        { pieza: 'y', texto: 'Cada vuelta suma 0,4 y nada más.' },
        { pieza: 'redondeo', texto: '100,4 está más cerca de 100.' },
        { pieza: 's', texto: 'Cinco vueltas después, el total sigue en 100. Se han perdido dos unidades.' },
      ],
    },
  ],
};

export default lamina;
