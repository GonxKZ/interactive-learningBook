import type { Lamina } from '#dominio/anatomia/lamina.ts';

const goldberg = (lugar: string) => ({ recurso: 'goldberg-1991-floating-point', lugar });
const kahan = (lugar: string) => ({ recurso: 'kahan-1997-ieee754-status', lugar });

const lamina: Lamina = {
  id: 'lam-recta-de-los-flotantes',
  titulo: 'Todos los números de un formato diminuto',
  pregunta: '¿Qué números existen cuando solo hay tres cifras binarias y cuatro ventanas?',
  omite: [
    'Es un formato de juguete, el de la primera figura de Goldberg con los subnormales añadidos. Un `float` tiene 254 ventanas y ocho millones de números en cada una.',
    'Solo está la mitad positiva. La negativa es igual, del otro lado del cero.',
    'Los `NaN` no salen, porque no están en ningún punto de la recta.',
  ],
  fuentes: [goldberg('p. 175 y 176, figura D-1, y p. 202 a 205, figura D-2'), kahan('p. 15')],
  piezas: [
    {
      id: 'recta',
      padre: null,
      nombre: 'La recta',
      categoria: 'ilustracion',
      queEs: 'Los números de verdad, sin huecos. Va del 0 al 8 y está hecha a escala.',
      porQue: 'Sobre ella se ve qué puntos tienen un número del formato y qué trozos se quedan sin ninguno.',
      sinElla: 'No habría dónde medir lo que falta.',
    },
    {
      id: 'ventana',
      padre: null,
      nombre: 'Una ventana',
      ingles: 'binade',
      categoria: 'norma',
      queEs:
        'La bandeja que va de una potencia de dos a la siguiente. Dentro hay cuatro números a la misma distancia.',
      porQue:
        'Con dos cifras detrás de la coma se pueden escribir cuatro fracciones, y son las mismas en todas las ventanas.',
      sinElla: 'Los números irían a la misma distancia en toda la recta, como en coma fija.',
      familia: { cuantas: 4, seDistinguenPor: 'su exponente, de −1 a 2' },
      cifras: [
        { nombre: 'La más corta', valor: 'de 0,5 a 1', categoria: 'norma', matiz: 'en este formato' },
        { nombre: 'La más larga', valor: 'de 4 a 8', categoria: 'norma', matiz: 'en este formato' },
      ],
      cita: goldberg('p. 175 y 176, figura D-1'),
    },
    {
      id: 'numero',
      padre: 'ventana',
      nombre: 'Un número',
      categoria: 'norma',
      queEs: 'Un punto de la recta que el formato sabe guardar.',
      porQue: 'Tiene tres cifras y la primera es un 1, que se da por sabido.',
      sinElla: 'Quedaría un hueco, y lo que cayera en él iría al vecino más cercano.',
      familia: { cuantas: 16, seDistinguenPor: 'su ventana y su fracción' },
      cabida: [
        { cuantos: 4, de: 'ventanas' },
        { cuantos: 4, de: 'números en cada una' },
      ],
      termino: 'coma-flotante',
      cita: goldberg('p. 175 y 176, figura D-1'),
    },
    {
      id: 'separacion',
      padre: 'ventana',
      nombre: 'La separación',
      ingles: 'ulp',
      categoria: 'norma',
      queEs: 'Lo que hay entre un número y el siguiente. Dentro de una ventana es siempre la misma.',
      porQue: 'La ventana mide el doble que la anterior y se reparte entre los mismos cuatro números.',
      detalle: ['Al redondear, el error no pasa de la mitad de esta distancia.'],
      cifras: [
        { nombre: 'De 0,5 a 1', valor: '0,125', categoria: 'norma', matiz: 'en este formato' },
        { nombre: 'De 4 a 8', valor: '1', categoria: 'norma', matiz: 'en este formato' },
      ],
      termino: 'ulp',
    },
    {
      id: 'dato',
      padre: null,
      nombre: 'Lo que se quiere guardar',
      categoria: 'ilustracion',
      queEs: 'Una bola en el punto exacto de la recta. Casi nunca cae encima de un número.',
      porQue: 'Los resultados de las cuentas no eligen dónde caer. Hay que llevarlos al número más cercano.',
      termino: 'redondeo',
    },
    {
      id: 'hueco',
      padre: null,
      nombre: 'El hueco del cero',
      categoria: 'norma',
      queEs: 'El trozo entre el 0 y el menor número que empieza por 1. Mide 0,5.',
      porQue: 'El exponente más pequeño es −1. Con él, un significando que empieza por 1 no baja de 0,5.',
      detalle: ['Es cuatro veces la distancia que separa al 0,5 del siguiente.'],
      cita: goldberg('p. 204, figura D-2'),
    },
    {
      id: 'subnormales',
      padre: 'hueco',
      nombre: 'Los subnormales',
      ingles: 'subnormals',
      categoria: 'norma',
      queEs: 'Tres números más, 0,125, 0,25 y 0,375, a la misma distancia que los de la primera ventana.',
      porQue:
        'Con el campo del exponente a cero, el significando empieza por 0. Así se puede escribir algo menor que 0,5.',
      sinElla: 'Dos números distintos podrían dar 0 al restarlos.',
      familia: { cuantas: 3, seDistinguenPor: 'su fracción' },
      detalle: [
        'Tienen menos cifras que los demás. El 0,125 es `0,01` en binario por 0,5, con una sola cifra que cuente.',
      ],
      termino: 'subnormal',
      cita: goldberg('p. 203 y 204, figura D-2'),
    },
    {
      id: 'cero',
      padre: 'hueco',
      nombre: 'El cero',
      categoria: 'norma',
      queEs: 'Todos los campos a cero.',
      porQue: 'Ningún número que empiece por 1 vale 0, así que hacía falta escribirlo de otra manera.',
      detalle: [
        'Está haya o no subnormales. Sin ellos se escribe igual, y es el único que usa ese exponente.',
      ],
    },
    {
      id: 'resta',
      padre: null,
      nombre: '0,625 − 0,5',
      categoria: 'ilustracion',
      queEs: 'Dos números vecinos y la distancia que hay entre ellos, 0,125.',
      porQue:
        'Es la comprobación `if (x != y)` antes de dividir entre `x − y`. Vale de algo solo si esa resta no da 0.',
      cita: kahan('p. 15'),
    },
    {
      id: 'infinito',
      padre: null,
      nombre: 'Más allá del mayor',
      ingles: 'overflow',
      categoria: 'norma',
      queEs: 'Donde acaba lo que no cabe. El mayor es 7, y a partir de 7,5 se guarda un infinito.',
      porQue:
        'Se redondea como si detrás del 7 viniera un 8. Si gana el 8, que no existe, el resultado es infinito.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'ventana',
      hacia: 'recta',
      explicacion: 'Cada bandeja ocupa en la recta lo que mide de verdad.',
    },
    {
      tipo: 'precede',
      desde: 'hueco',
      hacia: 'ventana',
      explicacion: 'Está justo antes de la primera ventana y mide lo mismo que ella.',
    },
    {
      tipo: 'controla',
      desde: 'ventana',
      hacia: 'separacion',
      explicacion: 'Una ventana más allá, la distancia entre vecinos es el doble.',
    },
    {
      tipo: 'necesita',
      desde: 'resta',
      hacia: 'subnormales',
      explicacion:
        'Su resultado es el primer subnormal. Si no está, se guarda un 0 y la división siguiente es entre cero.',
    },
    {
      tipo: 'transforma',
      desde: 'dato',
      hacia: 'numero',
      explicacion: 'Al guardarlo va al más cercano. Si hay empate, al que acaba en 0 en binario.',
    },
    {
      tipo: 'transforma',
      desde: 'dato',
      hacia: 'infinito',
      explicacion: 'Desde 7,5 ya está más cerca del 8 que del 7, o a la misma distancia, y el 8 es par.',
    },
    {
      tipo: 'necesita',
      desde: 'numero',
      hacia: 'recta',
      explicacion: 'Cada número es un punto de ella.',
    },
    {
      tipo: 'precede',
      desde: 'cero',
      hacia: 'subnormales',
      explicacion: 'Del 0 al primero hay la misma distancia que entre dos de ellos.',
    },
  ],
  recorridos: [
    {
      id: 'llenar-el-hueco',
      titulo: 'El hueco del cero y cómo se llena',
      pasos: [
        {
          pieza: 'numero',
          texto: 'Dieciséis números, del 0,5 al 7. Todos los que tienen tres cifras y empiezan por 1.',
        },
        {
          pieza: 'ventana',
          texto:
            'Van en cuatro bandejas, con cuatro en cada una. La última es ocho veces más larga que la primera.',
        },
        { pieza: 'hueco', texto: 'Entre el 0 y el 0,5 no hay nada, y del 0,5 al siguiente hay 0,125.' },
        {
          pieza: 'resta',
          texto:
            '0,625 menos 0,5 son 0,125. Cae en el hueco y se guarda como 0, aunque los dos números sean distintos.',
        },
        {
          pieza: 'subnormales',
          texto:
            'Se permite que el significando empiece por 0 cuando el exponente es el más pequeño. Salen tres números.',
        },
        { pieza: 'cero', texto: 'Con la fracción también a cero sale el 0, sin inventar nada más.' },
        {
          pieza: 'resta',
          texto: 'El 0,125 ya existe. La resta es exacta y no vuelve a dar 0 con dos números distintos.',
        },
      ],
    },
    {
      id: 'guardar-tres-coma-dos',
      titulo: 'Guardar un 3,2 y un 6,5',
      pasos: [
        { pieza: 'dato', texto: 'El 3,2 cae entre el 3 y el 3,5.' },
        { pieza: 'numero', texto: 'El 3 está más cerca, así que se guarda un 3. El error es 0,2.' },
        { pieza: 'dato', texto: 'El 6,5 cae en la ventana siguiente, justo en medio del 6 y del 7.' },
        {
          pieza: 'separacion',
          texto: 'Hay empate. Se queda con el 6, que en binario es `110` y acaba en 0. El 7 es `111`.',
        },
      ],
    },
    {
      id: 'doblar',
      titulo: 'Doblar un número hasta que no quepa',
      pasos: [
        { pieza: 'dato', texto: 'Empieza en 0,625, el segundo de la primera ventana.' },
        { pieza: 'dato', texto: 'El doble es 1,25, que también es el segundo de la suya.' },
        { pieza: 'dato', texto: 'Otra vez, y 2,5. La fracción no cambia, solo sube el exponente.' },
        { pieza: 'dato', texto: '5 está en la última ventana y sigue siendo el segundo.' },
        { pieza: 'infinito', texto: '10 pasa del mayor. No hay más exponentes y el resultado es infinito.' },
      ],
    },
  ],
};

export default lamina;
