import type { Lamina } from '#dominio/anatomia/lamina.ts';

const goldberg = (lugar: string) => ({ recurso: 'goldberg-1991-floating-point', lugar });
const kahan = (lugar: string) => ({ recurso: 'kahan-1997-ieee754-status', lugar });

const lamina: Lamina = {
  id: 'lam-anatomia-de-un-double',
  titulo: 'Los 64 bits de un `double`',
  pregunta: '¿Cómo se convierten 64 ceros y unos en un número?',
  omite: [
    'Los 64 bits van seguidos. Aquí están partidos en cuatro renglones de dieciséis para que se puedan leer.',
    'Los bits van en el orden en que se escriben, con el signo delante. En la memoria son ocho bytes, y su orden depende del procesador.',
    'La regla enseña solo la ventana del número. Un `double` tiene otras 2045, y no caben en una mesa.',
    'Un número negativo se dibuja en la misma ventana que el positivo. El signo se ve en su placa y en el valor.',
  ],
  fuentes: [goldberg('p. 191 a 203 y tabla D-1'), kahan('p. 3 a 8')],
  piezas: [
    {
      id: 'palabra',
      padre: null,
      nombre: 'Los 64 bits',
      categoria: 'norma',
      queEs: 'Lo que ocupa un `double`. Debajo de cada cuatro bits va su cifra hexadecimal.',
      porQue:
        'Todos los `double` miden lo mismo y tienen los campos en el mismo sitio. Así el procesador los separa sin preguntar nada.',
      sinElla: 'No hay número que leer.',
      cabida: [{ cuantos: 64, de: 'bits' }],
      cita: kahan('«Encodings», p. 3'),
    },
    {
      id: 'signo',
      padre: 'palabra',
      nombre: 'Signo',
      ingles: 'sign bit',
      categoria: 'norma',
      queEs: 'Un bit. Con 0 el número es positivo y con 1, negativo.',
      porQue: 'Va aparte, así que cambiar de signo es cambiar un bit y dejar los otros 63 como están.',
      detalle: ['El cero también tiene signo. Hay un 0 y un −0, y `==` dice que son iguales.'],
      ocupa: { regla: 'bits del número', desde: 63, hasta: 63 },
      cita: kahan('p. 10'),
    },
    {
      id: 'exponente',
      padre: 'palabra',
      nombre: 'Exponente',
      ingles: 'biased exponent',
      categoria: 'norma',
      queEs: 'Once bits que dicen en qué ventana está el número. Se leen como un entero, de 0 a 2047.',
      porQue:
        'Con unos pocos bits que digan dónde va la coma, el mismo formato sirve para la masa de un electrón y para la de una galaxia.',
      sinElla: 'Todos los números estarían entre 1 y 2.',
      detalle: [
        'Del 1 al 2046 son números normales. El 0 se reserva para el cero y los subnormales, y el 2047, para los infinitos y los `NaN`.',
      ],
      cifras: [
        {
          nombre: 'Normales',
          valor: 'del 1 al 2046',
          categoria: 'norma',
          cita: goldberg('tabla D-1, p. 191 y 192'),
        },
        { nombre: 'Reservados', valor: '0 y 2047', categoria: 'norma', cita: kahan('p. 3') },
      ],
      ocupa: { regla: 'bits del número', desde: 52, hasta: 62 },
      termino: 'exponente-sesgado',
      cita: goldberg('«Exponent», p. 194'),
    },
    {
      id: 'fraccion',
      padre: 'palabra',
      nombre: 'Fracción',
      ingles: 'fraction',
      categoria: 'norma',
      queEs: 'Las 52 cifras binarias que van detrás de la coma.',
      porQue:
        'Dicen en qué punto de la ventana está el número. El primer bit vale medio, el segundo un cuarto, y así.',
      sinElla: 'Solo habría potencias de dos.',
      cifras: [
        { nombre: 'Puntos en cada ventana', valor: '2⁵²', categoria: 'norma', cita: goldberg('p. 191') },
      ],
      ocupa: { regla: 'bits del número', desde: 0, hasta: 51 },
      termino: 'significando',
    },
    {
      id: 'ultimo-bit',
      padre: 'fraccion',
      nombre: 'Último bit',
      ingles: 'least significant bit',
      categoria: 'norma',
      queEs: 'El que menos pesa. Encenderlo o apagarlo lleva al número de al lado.',
      porQue: 'Es la separación entre un `double` y el siguiente. Más fino no se puede guardar.',
      detalle: ['Cuánto pesa depende de la ventana. Entre 1 y 2 son 2,2 · 10⁻¹⁶, y entre 2⁵³ y 2⁵⁴, 2.'],
      ocupa: { regla: 'bits del número', desde: 0, hasta: 0 },
      termino: 'ulp',
    },
    {
      id: 'sesgo',
      padre: null,
      nombre: 'Sesgo',
      ingles: 'bias',
      categoria: 'norma',
      queEs: '1023, la cantidad que se sumó al exponente al guardarlo y que hay que quitar al leerlo.',
      porQue:
        'Los exponentes negativos se guardan así como enteros positivos, y los números mayores que 0 quedan ordenados por sus bits.',
      sinElla: 'El 1,5 se leería como 1,5 · 2¹⁰²³.',
      detalle: ['Con el campo todo a ceros o todo a unos no se resta.'],
      cifras: [
        { nombre: 'En binary64', valor: '1023', categoria: 'norma', cita: goldberg('p. 194') },
        { nombre: 'En binary32', valor: '127', categoria: 'norma', cita: goldberg('p. 194') },
      ],
      termino: 'exponente-sesgado',
      cita: goldberg('«Exponent», p. 194'),
    },
    {
      id: 'oculto',
      padre: null,
      nombre: 'Bit oculto',
      ingles: 'hidden bit',
      categoria: 'norma',
      queEs: 'La cifra que va delante de la coma. No está en los 64 bits.',
      porQue:
        'En un número normal siempre es un 1. Guardar algo que ya se sabe sería tirar un bit, y así caben 53 cifras en 52.',
      sinElla: 'El 1,5 se leería como 0,5.',
      detalle: ['Cuando el exponente está todo a ceros, vale 0. Son el cero y los subnormales.'],
      termino: 'significando',
      cita: goldberg('p. 191'),
    },
    {
      id: 'ventana',
      padre: null,
      nombre: 'Ventana',
      ingles: 'binade',
      categoria: 'ilustracion',
      queEs: 'El trozo de recta en el que está el número, de una potencia de dos a la siguiente.',
      porQue: 'Es lo que elige el exponente. La fracción solo se mueve de un extremo al otro.',
      sinElla: 'La fracción no sabría de qué es una fracción.',
      detalle: [
        'Entre los números normales, cada ventana mide el doble que la anterior y tiene la misma cantidad de números, 2⁵².',
      ],
    },
    {
      id: 'valor',
      padre: null,
      nombre: 'Valor',
      categoria: 'norma',
      queEs: 'El número que quieren decir esos bits.',
      porQue: 'Es lo que usa el procesador al operar. Los bits son solo su manera de guardarlo.',
      detalle: ['Está escrito en decimal. Si hay puntos suspensivos, sigue teniendo cifras.'],
      termino: 'coma-flotante',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'signo',
      hacia: 'valor',
      explicacion: 'Pone el signo menos, o no lo pone. No toca nada más.',
    },
    {
      tipo: 'controla',
      desde: 'exponente',
      hacia: 'ventana',
      explicacion:
        'En los números normales, sumarle 1 lleva a la ventana siguiente, que es el doble de larga.',
    },
    {
      tipo: 'controla',
      desde: 'exponente',
      hacia: 'oculto',
      explicacion:
        'Con el campo todo a ceros, delante de la coma va un 0. Con cualquier número normal, un 1.',
    },
    {
      tipo: 'necesita',
      desde: 'ventana',
      hacia: 'sesgo',
      explicacion:
        'Lo guardado es 1023 más de la cuenta. Sin quitarlo, la ventana saldría 1023 puestos más allá.',
    },
    {
      tipo: 'alimenta',
      desde: 'fraccion',
      hacia: 'valor',
      explicacion: 'Dice qué parte de la ventana hay que andar desde el principio.',
    },
    {
      tipo: 'alimenta',
      desde: 'oculto',
      hacia: 'valor',
      explicacion: 'Pone el principio de la ventana. Lo que añade la fracción se cuenta desde ahí.',
    },
    {
      tipo: 'necesita',
      desde: 'valor',
      hacia: 'ventana',
      explicacion: 'La misma fracción es 1,5, 3 o 6 según la ventana en la que esté.',
    },
    {
      tipo: 'alimenta',
      desde: 'ultimo-bit',
      hacia: 'valor',
      explicacion: 'Lo mueve un solo paso, el más corto que se puede dar en esa ventana.',
    },
  ],
  recorridos: [
    {
      id: 'uno-y-medio',
      titulo: 'Leer un 1,5',
      pasos: [
        {
          pieza: 'palabra',
          texto: 'Los 64 bits son `3ff8000000000000`. Hay once encendidos.',
        },
        { pieza: 'signo', texto: 'El primero es un 0, así que el número es positivo.' },
        { pieza: 'exponente', texto: 'Los once siguientes son `01111111111`. Como entero, 1023.' },
        { pieza: 'sesgo', texto: 'Se quitan los 1023 que se sumaron al guardarlo y queda 0.' },
        { pieza: 'ventana', texto: 'Con exponente 0, la ventana va de 2⁰ a 2¹, o sea, de 1 a 2.' },
        { pieza: 'oculto', texto: 'Delante de la coma va un 1 que no estaba guardado.' },
        { pieza: 'fraccion', texto: 'De la fracción solo está encendido el primer bit, que vale medio.' },
        { pieza: 'valor', texto: 'Uno y medio. Está en el centro de su ventana.' },
      ],
    },
    {
      id: 'un-decimo',
      titulo: 'Leer un 0,1',
      pasos: [
        { pieza: 'palabra', texto: 'Al escribir `0.1` en un programa se guarda `3fb999999999999a`.' },
        { pieza: 'exponente', texto: 'El campo es `01111111011`, 1019.' },
        { pieza: 'sesgo', texto: '1019 menos 1023 son −4.' },
        { pieza: 'ventana', texto: 'De 2⁻⁴ a 2⁻³. En decimal, de 0,0625 a 0,125.' },
        {
          pieza: 'fraccion',
          texto:
            'Se repite `1001` una y otra vez, porque un décimo no acaba nunca en binario. En algún sitio hay que cortar.',
        },
        {
          pieza: 'ultimo-bit',
          texto:
            'La última cifra hexadecimal es una `a` y no un `9`. Al cortar se ha redondeado hacia arriba.',
        },
        {
          pieza: 'valor',
          texto: 'Queda un poco más de un décimo. La primera cifra que sobra está en el decimal dieciocho.',
        },
      ],
    },
    {
      id: 'el-menor',
      titulo: 'Leer el más pequeño de todos',
      pasos: [
        { pieza: 'palabra', texto: 'Hay 63 ceros y un 1 al final.' },
        { pieza: 'exponente', texto: 'El campo está todo a ceros. Es uno de los dos valores reservados.' },
        {
          pieza: 'ventana',
          texto:
            'Con el campo a ceros no se quita el sesgo. El exponente es −1022, el mismo que con el campo a 1, y el trozo de recta va del 0 a 2⁻¹⁰²².',
        },
        { pieza: 'oculto', texto: 'Delante de la coma va un 0, y no el 1 de los números normales.' },
        { pieza: 'ultimo-bit', texto: 'El único 1 está en el bit que menos pesa. Vale 2⁻¹⁰⁷⁴.' },
        { pieza: 'valor', texto: 'Es el menor `double` mayor que 0. Su mitad ya no se puede guardar.' },
      ],
    },
    {
      id: 'los-reservados',
      titulo: 'Infinito, `NaN` y el otro cero',
      pasos: [
        { pieza: 'exponente', texto: 'Con el exponente todo a unos, estos bits ya no son un número.' },
        { pieza: 'valor', texto: 'Si la fracción está a ceros, es el infinito. Sale al pasarse del mayor.' },
        {
          pieza: 'fraccion',
          texto:
            'Con un solo bit encendido en la fracción pasa a ser un `NaN`, lo que da una cuenta sin resultado.',
        },
        {
          pieza: 'signo',
          texto:
            'Todo a ceros y el signo a 1. Es el −0. `==` dice que es igual que el otro, pero al dividir 1 entre él sale −∞.',
        },
      ],
    },
  ],
};

export default lamina;
