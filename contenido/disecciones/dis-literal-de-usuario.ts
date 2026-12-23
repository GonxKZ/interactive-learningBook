import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `constexpr long double operator""_km(long double n) { return n * 1000; }

auto lejos = 1.5_km;
`;

const diseccion: Diseccion = {
  id: 'dis-literal-de-usuario',
  titulo: 'Un sufijo para los kilómetros',
  pregunta: '¿Cómo llega `1.5_km` a ser una llamada a función?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Un número con coma seguido de ka eme vale ese número multiplicado por mil. Lejos es uno y medio ka emes, o sea, mil quinientos.',
  tramos: {
    funcion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 72 }],
    'funcion/constexpr': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 10 }],
    'funcion/nombre': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 36 }],
    'funcion/nombre/comillas': [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 33 }],
    'funcion/nombre/sufijo': [{ linea: 1, columna: 33, lineaFinal: 1, columnaFinal: 36 }],
    'funcion/parametro': [{ linea: 1, columna: 37, lineaFinal: 1, columnaFinal: 50 }],
    uso: [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 20 }],
    'uso/numero': [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 17 }],
    'uso/sufijo': [{ linea: 3, columna: 17, lineaFinal: 3, columnaFinal: 20 }],
  },
  piezas: [
    {
      id: 'funcion',
      padre: null,
      nombre: 'El operador',
      ingles: 'literal operator',
      categoria: 'norma',
      queEs: 'Una función que recibe el número escrito delante del sufijo y devuelve lo que valga.',
      porQue: 'Con ella la unidad se escribe al lado del número, y la multiplicación está en un solo sitio.',
      termino: 'literal-de-usuario',
      cita: cpp23('§12.6, párr. 2'),
    },
    {
      id: 'funcion/constexpr',
      padre: 'funcion',
      nombre: '`constexpr`',
      categoria: 'norma',
      queEs: 'Permite hacer la cuenta mientras se compila.',
      porQue: 'El número ya está escrito, así que `1.5_km` puede servir donde haga falta una constante.',
      sinElla: 'Funcionaría igual, pero no se podría usar en un `static_assert` ni como tamaño.',
    },
    {
      id: 'funcion/nombre',
      padre: 'funcion',
      nombre: '`operator""_km`',
      categoria: 'norma',
      queEs: 'El nombre de la función. También se la puede llamar con él, `operator""_km(1.5L)`.',
      porQue: 'Sigue la costumbre de los demás operadores, la palabra y detrás lo que la llama.',
    },
    {
      id: 'funcion/nombre/comillas',
      padre: 'funcion/nombre',
      nombre: 'Las dos comillas',
      categoria: 'norma',
      queEs: 'Van siempre, y siempre vacías.',
      porQue: 'Ocupan el lugar de lo que se escribirá delante del sufijo, sea un número o un texto.',
      detalle: ['Entre ellas y el sufijo no se deja espacio. Antes se admitía, y está desaconsejado.'],
      cita: cpp23('§12.6, párr. 1'),
    },
    {
      id: 'funcion/nombre/sufijo',
      padre: 'funcion/nombre',
      nombre: '`_km`',
      categoria: 'norma',
      queEs: 'El sufijo, que empieza por guion bajo.',
      porQue: 'Los que no lo llevan, como `s` o `ms`, están reservados para la biblioteca.',
      cita: cpp23('§16.4.5.3.6'),
    },
    {
      id: 'funcion/parametro',
      padre: 'funcion',
      nombre: '`long double n`',
      categoria: 'norma',
      queEs: 'El número escrito, en el tipo con coma más grande que hay.',
      porQue: 'Los tipos que se admiten son unos pocos y están en una lista. `double` no está en ella.',
      detalle: [
        'Para `2_km`, sin punto, hace falta otra función, por ejemplo una que reciba un `unsigned long long`. Aquí un entero no se convierte a `long double`.',
      ],
      cita: cpp23('§12.6, párr. 3'),
    },
    {
      id: 'uso',
      padre: null,
      nombre: '`1.5_km`',
      categoria: 'norma',
      queEs: 'Un solo literal, de la primera cifra a la última letra.',
      porQue: 'El compilador ve el sufijo, busca la función que se llama así y le pasa el número.',
    },
    {
      id: 'uso/numero',
      padre: 'uso',
      nombre: '`1.5`',
      categoria: 'norma',
      queEs: 'Lo que recibe la función en `n`.',
      porQue: 'Como lleva punto, se busca la que recibe un `long double`.',
    },
    {
      id: 'uso/sufijo',
      padre: 'uso',
      nombre: '`_km` pegado al número',
      categoria: 'norma',
      queEs: 'El nombre de la función a la que se llama.',
      porQue: 'Tiene que ir pegado. Con un espacio en medio serían dos cosas, un número y un nombre.',
      sinElla: 'Sería un `double` corriente que vale uno y medio.',
    },
  ],
  relaciones: [
    {
      tipo: 'traduce',
      desde: 'uso',
      hacia: 'funcion',
      explicacion: '`1.5_km` es la llamada `operator""_km(1.5L)`.',
    },
    {
      tipo: 'alimenta',
      desde: 'uso/numero',
      hacia: 'funcion/parametro',
      explicacion: 'El número escrito llega en `n`.',
    },
    {
      tipo: 'equivale',
      desde: 'uso/sufijo',
      hacia: 'funcion/nombre/sufijo',
      explicacion: 'Tienen que ser iguales, letra por letra.',
    },
    {
      tipo: 'apunta',
      desde: 'uso/sufijo',
      hacia: 'funcion/nombre',
      explicacion: 'Lleva a la función que se llama así.',
    },
    {
      tipo: 'precede',
      desde: 'funcion/nombre/comillas',
      hacia: 'funcion/nombre/sufijo',
      explicacion: 'Van delante y pegadas.',
    },
    {
      tipo: 'controla',
      desde: 'funcion/parametro',
      hacia: 'uso/numero',
      explicacion:
        'Decide qué se puede escribir delante. Con `long double`, solo números con punto o con exponente.',
    },
    {
      tipo: 'controla',
      desde: 'funcion/constexpr',
      hacia: 'uso',
      explicacion: 'Deja que el valor se calcule al compilar.',
    },
  ],
  recorridos: [
    {
      id: 'de-literal-a-metros',
      titulo: 'De `1.5_km` a mil quinientos',
      pasos: [
        { pieza: 'uso', texto: 'El compilador lee el literal entero, número y sufijo.' },
        { pieza: 'uso/numero', texto: 'Lleva punto, así que busca una función que reciba un `long double`.' },
        { pieza: 'funcion/nombre', texto: 'La encuentra por el sufijo.' },
        { pieza: 'funcion/parametro', texto: '`n` vale 1,5.' },
        { pieza: 'funcion', texto: 'Devuelve 1500, que es lo que se guarda en `lejos`.' },
      ],
    },
  ],
  fuentes: [cpp23('§5.13.8, §12.6 y §16.4.5.3.6')],
};

export default diseccion;
