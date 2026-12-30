import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `constinit int vidas = calcular_vidas();
`;

const diseccion: Diseccion = {
  id: 'dis-constinit',
  titulo: 'Una variable que nace con su valor',
  pregunta: '¿Qué promete `constinit`, y qué no?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Vidas es un entero que se puede cambiar. Su primer valor tiene que estar calculado antes de que el programa empiece.',
  tramos: {
    constinit: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 10 }],
    tipo: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 14 }],
    nombre: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 20 }],
    valor: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 39 }],
  },
  piezas: [
    {
      id: 'constinit',
      padre: null,
      nombre: '`constinit`',
      categoria: 'norma',
      queEs: 'Exige que el primer valor se calcule al compilar.',
      porQue: 'Si hubiera que calcularlo al arrancar, otro archivo podría leer la variable antes de tiempo.',
      sinElla:
        'La línea compilaría igual, y si algún día la función deja de poder calcularse al compilar no se enteraría nadie.',
      detalle: ['Solo vale en variables que duran todo el programa, o todo un hilo.'],
      termino: 'inicializacion-constante',
      cita: { recurso: CPP23, lugar: '§9.2.7, párrs. 1 y 2' },
    },
    {
      id: 'tipo',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Un entero corriente, sin `const`.',
      porQue: 'El programa le quitará vidas al jugador.',
      detalle: ['`vidas = 2;` compila.', '`int corazones[vidas];` no, porque el valor puede haber cambiado.'],
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`vidas`',
      categoria: 'norma',
      queEs: 'Una variable que ven los demás archivos.',
      porQue: 'Es a ellos a quienes protege la palabra del principio.',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`calcular_vidas()`',
      categoria: 'norma',
      queEs: 'Una llamada a una función `constexpr`.',
      porQue: 'Como el sitio lo exige, la hace el compilador.',
      sinElla: 'La variable valdría 0.',
      detalle: ['Si a la función se le quita el `constexpr`, esta línea deja de compilar.'],
      termino: 'funcion-constexpr',
      cita: { recurso: CPP23, lugar: '§6.9.3.2, párr. 2' },
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'constinit', hacia: 'valor', explicacion: 'Obliga a calcularlo antes.' },
    {
      tipo: 'alimenta',
      desde: 'valor',
      hacia: 'nombre',
      explicacion: 'Le da su primer valor, dentro del propio ejecutable.',
    },
    { tipo: 'describe', desde: 'tipo', hacia: 'nombre', explicacion: 'Se puede cambiar después.' },
  ],
  recorridos: [
    {
      id: 'antes-de-empezar',
      titulo: 'Lo que pasa antes de que empiece `main`',
      pasos: [
        { pieza: 'valor', texto: 'El compilador hace la cuenta y escribe un 3 en el ejecutable.' },
        { pieza: 'nombre', texto: 'Al cargar el programa, `vidas` ya vale 3.' },
        { pieza: 'constinit', texto: 'Ningún otro archivo puede encontrarla vacía.' },
        { pieza: 'tipo', texto: 'Y a partir de ahí, cualquiera puede cambiarla.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§9.2.7 y §6.9.3.2' }],
};

export default diseccion;
