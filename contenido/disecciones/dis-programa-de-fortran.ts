import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cita = (lugar: string) => ({ recurso: '05-1957-backus-fortran-automatic-coding-system', lugar });

const texto = `      DIMENSION A(5)
      SUM = 0.0
      DO 3 I = 1, 5
    3 SUM = SUM + A(I)
      STOP
`;

const diseccion: Diseccion = {
  id: 'dis-programa-de-fortran',
  titulo: 'Sumar una lista en FORTRAN I',
  pregunta: '¿Dónde han ido a parar las dieciséis celdas?',
  gramatica: 'txt',
  texto,
  seLee:
    'Reserva sitio para los cinco números de `A`. Pon la suma a cero. Con `I` desde 1 hasta 5, haz hasta la línea 3, que suma el elemento `I` a lo que se lleva. Para.',
  tramos: {
    reservar: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 21 }],
    'reservar/cuantos': [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 20 }],
    cero: [{ linea: 2, columna: 7, lineaFinal: 2, columnaFinal: 16 }],
    'cero/constante': [{ linea: 2, columna: 13, lineaFinal: 2, columnaFinal: 16 }],
    bucle: [{ linea: 3, columna: 7, lineaFinal: 3, columnaFinal: 20 }],
    'bucle/hasta-donde': [{ linea: 3, columna: 10, lineaFinal: 3, columnaFinal: 11 }],
    'bucle/indice': [{ linea: 3, columna: 12, lineaFinal: 3, columnaFinal: 13 }],
    'bucle/margenes': [{ linea: 3, columna: 16, lineaFinal: 3, columnaFinal: 20 }],
    numero: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 6 }],
    suma: [{ linea: 4, columna: 7, lineaFinal: 4, columnaFinal: 23 }],
    'suma/igual': [{ linea: 4, columna: 11, lineaFinal: 4, columnaFinal: 12 }],
    'suma/elemento': [{ linea: 4, columna: 19, lineaFinal: 4, columnaFinal: 23 }],
    parar: [{ linea: 5, columna: 7, lineaFinal: 5, columnaFinal: 11 }],
  },
  piezas: [
    {
      id: 'reservar',
      padre: null,
      nombre: 'La lista, con su sitio',
      categoria: 'implementacion',
      queEs: 'Avisa de que `A` es una lista de cinco números y de que hay que guardarle cinco sitios.',
      porQue:
        'No calcula nada. Es un recado para el traductor, que de otro modo no sabría cuánta memoria apartar.',
      sinElla: 'El traductor no sabría que `A` es una lista ni cuánto ocupa.',
      detalle: ['El artículo la separa de las demás precisamente por eso. No se ejecuta, solo informa.'],
      cita: cita('p. 189'),
    },
    {
      id: 'reservar/cuantos',
      padre: 'reservar',
      nombre: 'El tamaño',
      categoria: 'implementacion',
      queEs: 'Cuántos elementos tiene la lista.',
      porQue: 'Se cuentan desde 1. El primero es `A(1)` y el último, `A(5)`.',
      cita: cita('p. 189'),
    },
    {
      id: 'cero',
      padre: null,
      nombre: 'La suma, a cero',
      categoria: 'implementacion',
      queEs: 'Guarda un cero en `SUM`.',
      porQue: 'Es la orden que le faltaba al programa del principio del capítulo.',
      sinElla: 'La suma empezaría con lo que hubiera en esa celda.',
      detalle: [
        '`SUM` no está declarada en ningún sitio. Por la primera letra se sabe de qué clase es. Los nombres que empiezan por I, J, K, L, M o N son enteros, y los demás llevan coma.',
      ],
      cita: cita('p. 189'),
    },
    {
      id: 'cero/constante',
      padre: 'cero',
      nombre: 'El cero con coma',
      categoria: 'implementacion',
      queEs: 'Un cero de coma flotante. Sin el punto, `0` sería un entero.',
      porQue: 'El punto dice cómo hay que guardarlo.',
      detalle: [
        'En FORTRAN las dos clases de número no se mezclan en una fórmula, salvo en sitios como un subíndice o un exponente.',
      ],
      cita: cita('p. 189'),
    },
    {
      id: 'bucle',
      padre: null,
      nombre: 'El bucle',
      categoria: 'implementacion',
      queEs:
        'Repite lo que hay desde la línea de debajo hasta la que lleva el número 3, con `I` valiendo 1, 2, 3, 4 y 5.',
      porQue:
        'En la máquina de dieciséis celdas hacían falta ocho órdenes por vuelta, y tres eran para cambiar la dirección.',
      sinElla: 'Habría que escribir cinco sumas.',
      detalle: [
        'Un `DO` puede estar dentro de otro, y entonces el de dentro da todas sus vueltas por cada una del de fuera.',
      ],
      cita: cita('p. 189 y 190'),
    },
    {
      id: 'bucle/hasta-donde',
      padre: 'bucle',
      nombre: 'El número de la última línea',
      categoria: 'implementacion',
      queEs: 'Dice dónde acaba lo que se repite.',
      porQue: 'No hay llaves ni nada parecido que lo cierre.',
      sinElla: 'No se sabría qué líneas se repiten.',
      detalle: ['Es un nombre de línea, no una cuenta. Cambiar los dos 3 por un 7 deja el mismo programa.'],
      cita: cita('p. 189'),
    },
    {
      id: 'bucle/indice',
      padre: 'bucle',
      nombre: 'El índice',
      categoria: 'implementacion',
      queEs: 'Una variable que lleva la cuenta de las vueltas.',
      porQue: 'Con ella se dice qué elemento toca.',
      sinElla: 'El bucle repetiría cinco veces lo mismo.',
      detalle: [
        'De esta letra sale todo el trabajo de la sección 2 del traductor, y casi siempre acaba en un registro índice.',
      ],
      cita: cita('p. 189 y 193'),
    },
    {
      id: 'bucle/margenes',
      padre: 'bucle',
      nombre: 'Desde dónde y hasta dónde',
      categoria: 'implementacion',
      queEs: 'El primer valor de `I` y el último.',
      porQue:
        'Se puede añadir un tercer número con lo que avanza en cada vuelta. Si no está, avanza de uno en uno.',
      cita: cita('p. 189 y 194'),
    },
    {
      id: 'numero',
      padre: null,
      nombre: 'El número de la línea',
      categoria: 'implementacion',
      queEs: 'El nombre que tiene esta línea para las demás.',
      porQue: 'Es una etiqueta, como las del ensamblador, y aquí solo pueden ser números.',
      sinElla: 'El `DO` de arriba no sabría dónde acabar.',
      detalle: ['En la tarjeta perforada va en las cinco primeras columnas, que están reservadas para eso.'],
      cita: cita('p. 191'),
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'La fórmula',
      categoria: 'implementacion',
      queEs: 'Calcula lo de la derecha y lo guarda en la variable de la izquierda.',
      porQue: 'Es lo que se quería decir desde el principio.',
      sinElla: 'El programa daría cinco vueltas sin hacer nada.',
      cita: cita('p. 189'),
    },
    {
      id: 'suma/igual',
      padre: 'suma',
      nombre: 'El signo igual',
      categoria: 'implementacion',
      queEs: 'Quiere decir «que pase a valer». No afirma que los dos lados sean iguales.',
      porQue: '`SUM = SUM + A(I)` no tiene solución como ecuación, y como orden se entiende.',
      detalle: ['En C se escribe igual.'],
      cita: cita('p. 189'),
    },
    {
      id: 'suma/elemento',
      padre: 'suma',
      nombre: 'El elemento que toca',
      categoria: 'implementacion',
      queEs: 'El elemento de la lista cuyo número está en `I`.',
      porQue:
        'En las fórmulas de los libros se escribe con un número pequeño abajo, y en una tarjeta no se puede escribir más abajo.',
      sinElla: 'Solo se podría sumar siempre el mismo.',
      cita: cita('p. 189'),
    },
    {
      id: 'parar',
      padre: null,
      nombre: 'El final',
      categoria: 'implementacion',
      queEs: 'Para la máquina.',
      porQue: 'Es el HALT de siempre.',
      sinElla: 'La máquina seguiría con lo que hubiera en la memoria detrás del programa.',
      cita: cita('p. 190'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'reservar/cuantos',
      hacia: 'suma/elemento',
      explicacion: 'Dice hasta qué número puede llegar el subíndice.',
    },
    {
      tipo: 'alimenta',
      desde: 'cero/constante',
      hacia: 'suma',
      explicacion: 'Es lo que hay en `SUM` antes de la primera vuelta.',
    },
    {
      tipo: 'controla',
      desde: 'bucle/margenes',
      hacia: 'bucle/indice',
      explicacion: 'Dan su primer valor y el último.',
    },
    {
      tipo: 'alimenta',
      desde: 'suma/elemento',
      hacia: 'suma/igual',
      explicacion: 'Forma parte de lo que se calcula a la derecha antes de guardar nada.',
    },
    {
      tipo: 'apunta',
      desde: 'bucle/hasta-donde',
      hacia: 'numero',
      explicacion: 'Es el mismo 3. Uno nombra la línea y el otro la busca.',
    },
    {
      tipo: 'controla',
      desde: 'bucle/indice',
      hacia: 'suma/elemento',
      explicacion: 'Al subir uno, se pasa al elemento siguiente.',
    },
    {
      tipo: 'controla',
      desde: 'bucle',
      hacia: 'suma',
      explicacion: 'La fórmula se calcula una vez en cada vuelta.',
    },
    { tipo: 'necesita', desde: 'suma', hacia: 'cero', explicacion: 'La primera vuelta suma sobre ese cero.' },
    {
      tipo: 'necesita',
      desde: 'suma/elemento',
      hacia: 'reservar',
      explicacion: 'Con el sitio de la lista y con el índice se calcula una dirección.',
    },
    {
      tipo: 'necesita',
      desde: 'bucle',
      hacia: 'bucle/hasta-donde',
      explicacion: 'Sin él no se sabe qué se repite.',
    },
    {
      tipo: 'necesita',
      desde: 'bucle/hasta-donde',
      hacia: 'numero',
      explicacion: 'Tiene que haber una línea con ese número.',
    },
    {
      tipo: 'necesita',
      desde: 'suma/elemento',
      hacia: 'bucle/indice',
      explicacion: 'De ahí sale cuál toca.',
    },
    {
      tipo: 'precede',
      desde: 'suma',
      hacia: 'parar',
      explicacion: 'Después de la quinta vuelta se sigue por debajo.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'La primera vuelta',
      pasos: [
        { pieza: 'cero', texto: '`SUM` vale 0.' },
        { pieza: 'bucle', texto: '`I` empieza valiendo 1.' },
        { pieza: 'suma/elemento', texto: '`A(I)` es ahora `A(1)`, el primer número.' },
        { pieza: 'suma', texto: 'Se le suma a `SUM`, y el resultado vuelve a `SUM`.' },
        {
          pieza: 'numero',
          texto: 'Esta línea es la 3, la última del bucle. `I` pasa a 2 y se vuelve a la fórmula.',
        },
      ],
    },
  ],
  fuentes: [cita('p. 189 a 191')],
};

export default diseccion;
