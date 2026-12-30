import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reflexion-estatica',
  nombre: 'reflexión estática',
  ingles: 'static reflection',
  variantes: ['static reflection', 'reflexión en compilación', 'reflection'],
  necesidad:
    'Un `enum` y la lista de sus nombres se escriben dos veces, igual que los campos de una clase y la función que los guarda en disco. El compilador tiene esas listas hechas y no había manera de pedírselas.',
  definicion:
    'La capacidad de un programa de tratar sus propias declaraciones como valores mientras se compila. Pregunta qué campos tiene una clase o cómo se llama un enumerador, y con las respuestas genera código.',
  frontera:
    'No es la de Java o C#. Allí se pregunta con el programa en marcha y los nombres viajan dentro de él. Aquí, cuando el programa se ejecuta, ya no queda nada a lo que preguntar.',
  falsosAmigos: [
    {
      palabra: 'reflection',
      idioma: 'en',
      aclaracion: 'En muchos lenguajes, *reflection* a secas es la que se hace al ejecutar.',
    },
  ],
  lenguajes: {
    c: { como: 'No tiene. Se hace con macros o con un programa que lea las cabeceras.' },
    cpp: {
      como: 'Desde C++26. `^^T` da un valor de tipo `std::meta::info`, y `<meta>` trae las preguntas.',
      codigo: 'constexpr auto r = ^^int;',
    },
    java: {
      como: 'La reflexión es al ejecutar. Los nombres de los campos están en el `.class`.',
      codigo: 'p.getClass().getDeclaredFields()',
    },
    python: { como: 'Todo se puede mirar al ejecutar, porque las clases son objetos.', codigo: 'vars(p)' },
    rust: {
      como: 'No tiene. Las macros procedurales reciben el texto de la declaración ya troceado y devuelven más código.',
      codigo: '#[derive(Debug)]',
    },
    cuda: { como: 'Depende de la edición de C++ que admita el compilador de CUDA que se use.' },
  },
  vecinos: [
    {
      termino: 'evaluacion-constante',
      vinculo: 'presupone',
      explicacion: 'Los reflejos solo existen mientras se hace una de esas cuentas.',
    },
    {
      termino: 'metaprogramacion-con-plantillas',
      vinculo: 'alternativa-a',
      explicacion:
        'Con plantillas se calcula con tipos poniéndolos de argumento. Aquí un tipo es un valor, y se usan bucles y funciones corrientes.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§7.6.2.10 y §21.4' },
    { recurso: '08-paper-2025-childers-p2996r13-reflection', lugar: '§2' },
  ],
});
