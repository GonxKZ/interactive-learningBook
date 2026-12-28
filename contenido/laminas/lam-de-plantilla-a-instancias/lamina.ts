import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const ITANIUM = '06-2026-itanium-cxx-abi';

const lamina: Lamina = {
  id: 'lam-de-plantilla-a-instancias',
  titulo: 'De una plantilla y dos archivos a un programa',
  pregunta: '¿Cuántas veces se escribe cada función, y cuántas quedan?',
  omite: [
    'Lo que hace el compilador con `-O2`, que mete las funciones cortas donde se llaman y puede no escribir ninguna.',
    'Los módulos, que ahorran leer la cabecera y no instanciar.',
    'Las instanciaciones explícitas.',
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§13.9' },
    { recurso: ITANIUM, lugar: '§5.2' },
  ],
  piezas: [
    {
      id: 'plantilla',
      padre: null,
      nombre: 'La plantilla `maximo`',
      categoria: 'norma',
      queEs: 'Unas líneas con un hueco, en una cabecera.',
      porQue: 'No es ninguna función, y no deja código.',
      termino: 'plantilla-de-funcion',
      cita: { recurso: CPP23, lugar: '§13.9.2, párr. 11' },
    },
    {
      id: 'uno',
      padre: null,
      nombre: 'El objeto `uno.o`',
      categoria: 'implementacion',
      queEs: 'Sale de un archivo que llama a `maximo` con dos `int` y con dos `double`.',
      porQue: 'Se compila sin saber qué hay en los demás.',
    },
    {
      id: 'uno/int',
      padre: 'uno',
      nombre: '`maximo<int>`',
      categoria: 'implementacion',
      queEs: 'La de `int`, escrita entera.',
      porQue: 'El archivo la necesita y no sabe si otro la va a escribir.',
      termino: 'instanciacion',
    },
    {
      id: 'uno/double',
      padre: 'uno',
      nombre: '`maximo<double>`',
      categoria: 'implementacion',
      queEs: 'La de `double`.',
      porQue: 'Es otra función, con otras instrucciones.',
    },
    {
      id: 'dos',
      padre: null,
      nombre: 'El objeto `dos.o`',
      categoria: 'implementacion',
      queEs: 'Sale de otro archivo, que llama a `maximo` con dos `int` y con dos `long`.',
      porQue: 'Tampoco sabe nada de los demás.',
    },
    {
      id: 'dos/int',
      padre: 'dos',
      nombre: '`maximo<int>`',
      categoria: 'implementacion',
      queEs: 'La de `int`, otra vez.',
      porQue: 'Tiene el mismo nombre que la del otro objeto.',
    },
    {
      id: 'dos/long',
      padre: 'dos',
      nombre: '`maximo<long>`',
      categoria: 'implementacion',
      queEs: 'La de `long`.',
      porQue: 'Solo la usa este archivo.',
    },
    {
      id: 'enlazador',
      padre: null,
      nombre: 'El enlazador',
      categoria: 'implementacion',
      queEs: 'Junta los objetos y se queda con una función de cada nombre.',
      porQue: 'Las instancias vienen marcadas para que las repetidas se puedan quitar.',
      detalle: [
        'No compara lo que hacen. Si dos con el mismo nombre son distintas, se queda con una y no avisa.',
      ],
      cita: { recurso: ITANIUM, lugar: '§5.2' },
    },
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      categoria: 'implementacion',
      queEs: 'Tres funciones `maximo`, y las cuatro llamadas saltan a alguna de ellas.',
      porQue: 'Hay una por cada juego de argumentos distinto en todo el programa.',
      cifras: [
        { nombre: 'Escritas por el compilador', valor: '4', categoria: 'ilustracion' },
        { nombre: 'En el programa', valor: '3', categoria: 'ilustracion' },
      ],
      termino: 'monomorfizacion',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'plantilla', hacia: 'uno/int', explicacion: 'Con `T` igual a `int`.' },
    { tipo: 'alimenta', desde: 'plantilla', hacia: 'uno/double', explicacion: 'Con `T` igual a `double`.' },
    {
      tipo: 'alimenta',
      desde: 'plantilla',
      hacia: 'dos/int',
      explicacion: 'Con `T` igual a `int`, otra vez.',
    },
    { tipo: 'alimenta', desde: 'plantilla', hacia: 'dos/long', explicacion: 'Con `T` igual a `long`.' },
    { tipo: 'compite', desde: 'uno/int', hacia: 'dos/int', explicacion: 'Se llaman igual y solo cabe una.' },
    { tipo: 'alimenta', desde: 'uno/int', hacia: 'enlazador', explicacion: 'Llega la primera y se queda.' },
    { tipo: 'alimenta', desde: 'uno/double', hacia: 'enlazador', explicacion: 'No hay otra.' },
    { tipo: 'alimenta', desde: 'dos/int', hacia: 'enlazador', explicacion: 'Llega la segunda y se tira.' },
    { tipo: 'alimenta', desde: 'dos/long', hacia: 'enlazador', explicacion: 'No hay otra.' },
    { tipo: 'alimenta', desde: 'enlazador', hacia: 'programa', explicacion: 'Pone una de cada.' },
  ],
  recorridos: [
    {
      id: 'de-las-llamadas-al-programa',
      titulo: 'Cuatro llamadas, cuatro copias y tres funciones',
      pasos: [
        { pieza: 'plantilla', texto: 'Dos archivos incluyen la misma cabecera.' },
        { pieza: 'uno/int', texto: 'El primero escribe la de `int`.' },
        { pieza: 'uno/double', texto: 'Y la de `double`.' },
        { pieza: 'dos/int', texto: 'El segundo escribe la de `int` otra vez, porque no ha visto la otra.' },
        { pieza: 'dos/long', texto: 'Y la de `long`.' },
        { pieza: 'enlazador', texto: 'El enlazador ve dos funciones con el mismo nombre y tira una.' },
        { pieza: 'programa', texto: 'Quedan tres.' },
      ],
    },
  ],
};

export default lamina;
