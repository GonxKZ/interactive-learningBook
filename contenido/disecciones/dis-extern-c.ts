import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `#ifdef __cplusplus
extern "C" {
#endif

int sumar_puntos(int puntos);

#ifdef __cplusplus
}
#endif
`;

const diseccion: Diseccion = {
  id: 'dis-extern-c',
  titulo: 'Una cabecera que leen dos lenguajes',
  pregunta: '¿Qué ve cada compilador?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Si quien lee es un compilador de C++, abre un bloque con enlace de C. Declara sumar puntos, que recibe un entero y devuelve otro. Si quien lee es C++, cierra el bloque.',
  tramos: {
    abrir: [{ linea: 1, columna: 1, lineaFinal: 3, columnaFinal: 7 }],
    'abrir/pregunta': [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 19 }],
    'abrir/enlace': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 11 }],
    funcion: [{ linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 30 }],
    cerrar: [{ linea: 7, columna: 1, lineaFinal: 9, columnaFinal: 7 }],
  },
  piezas: [
    {
      id: 'abrir',
      padre: null,
      nombre: 'Abrir, solo en C++',
      categoria: 'norma',
      queEs: 'Tres líneas que para C no existen.',
      porQue: 'Un compilador de C no conoce `extern "C"` y daría un error.',
      sinElla: 'En C++ el programa compilaría y fallaría al enlazar.',
    },
    {
      id: 'abrir/pregunta',
      padre: 'abrir',
      nombre: '`__cplusplus`',
      categoria: 'norma',
      queEs: 'Una macro que solo está definida si se compila como C++.',
      porQue: 'Es la manera de preguntar en qué lenguaje se está leyendo el archivo.',
      detalle: ['Su valor es además la edición, `202302L` en C++23.'],
      cita: { recurso: N4950, lugar: '§15.11, párr. 1' },
    },
    {
      id: 'abrir/enlace',
      padre: 'abrir',
      nombre: '`extern "C"`',
      categoria: 'norma',
      queEs: 'Lo que hay entre las llaves tiene enlace de lenguaje de C.',
      porQue: 'El nombre queda en el archivo objeto como está escrito, sin los tipos.',
      sinElla: 'El juego buscaría `_Z12sumar_puntosi` y en la biblioteca solo hay `sumar_puntos`.',
      termino: 'enlace-de-lenguaje',
      cita: { recurso: N4950, lugar: '§9.11, párrs. 1 a 3' },
    },
    {
      id: 'funcion',
      padre: null,
      nombre: 'La declaración',
      categoria: 'norma',
      queEs: 'Lo único que leen los dos.',
      porQue: 'Los dos tienen que saber qué recibe y qué devuelve la función.',
      detalle: [
        'Conviene que esto valga en los dos lenguajes sin trucos. Enteros, punteros y `struct` corrientes, sí. Referencias, clases y `restrict`, no.',
      ],
    },
    {
      id: 'cerrar',
      padre: null,
      nombre: 'Cerrar, solo en C++',
      categoria: 'norma',
      queEs: 'La llave que cierra el bloque.',
      porQue: 'Va también entre `#ifdef` y `#endif` porque en C no se ha abierto ninguna.',
      sinElla:
        'El compilador de C++ llegaría al final del archivo que incluye esta cabecera con una llave sin cerrar.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'abrir/pregunta',
      hacia: 'abrir/enlace',
      explicacion: 'Solo se lee si la respuesta es sí.',
    },
    {
      tipo: 'controla',
      desde: 'abrir/enlace',
      hacia: 'funcion',
      explicacion: 'Decide con qué nombre se busca.',
    },
    {
      tipo: 'precede',
      desde: 'abrir',
      hacia: 'funcion',
      explicacion: 'El bloque se abre antes de la primera declaración.',
    },
    { tipo: 'precede', desde: 'funcion', hacia: 'cerrar', explicacion: 'Y se cierra después de la última.' },
    {
      tipo: 'necesita',
      desde: 'abrir',
      hacia: 'cerrar',
      explicacion: 'Lo que se abre hay que cerrarlo, y con la misma pregunta delante.',
    },
  ],
  recorridos: [
    {
      id: 'lo-que-lee-c',
      titulo: 'Lo que lee un compilador de C',
      pasos: [
        { pieza: 'abrir/pregunta', texto: 'No está definida. Se salta hasta el `#endif`.' },
        { pieza: 'funcion', texto: 'Lee la declaración, como cualquier otra.' },
        { pieza: 'cerrar', texto: 'Se la salta también.' },
      ],
    },
    {
      id: 'lo-que-lee-cpp',
      titulo: 'Lo que lee uno de C++',
      pasos: [
        { pieza: 'abrir/pregunta', texto: 'Está definida.' },
        { pieza: 'abrir/enlace', texto: 'Abre un bloque con enlace de C.' },
        { pieza: 'funcion', texto: 'La función se llamará `sumar_puntos`, sin adornos.' },
        { pieza: 'cerrar', texto: 'Cierra el bloque.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.11' }],
};

export default diseccion;
