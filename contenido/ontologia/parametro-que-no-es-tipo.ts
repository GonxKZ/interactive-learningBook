import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'parametro-que-no-es-tipo',
  nombre: 'parámetro que no es un tipo',
  ingles: 'non-type template parameter',
  variantes: [
    'parámetros que no son tipos',
    'non-type template parameter',
    'constant template parameter',
    'NTTP',
  ],
  necesidad:
    'Un búfer de 16 letras y uno de 64 no se diferencian en lo que guardan. Se diferencian en un número, y si el número está en el tipo no hace falta guardarlo ni pedir memoria aparte.',
  definicion:
    'Un [[parametro-de-plantilla|parámetro de plantilla]] cuyo argumento es un valor. En `std::array<double, 3>` es el 3. El valor tiene que conocerse al compilar y ser de un [[tipo-estructural|tipo estructural]].',
  frontera:
    'El valor pasa a formar parte del tipo. `std::array<double, 3>` y `std::array<double, 4>` no se pueden asignar el uno al otro.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: 'El tipo del valor y un nombre, o `auto`.',
      codigo: 'template <typename T, int N>\nstruct Bloque;',
    },
    java: { noExiste: 'Entre los ángulos solo pueden ir tipos.' },
    python: { noExiste: 'No hay argumentos que se rellenen al compilar.' },
    rust: {
      como: 'Un parámetro `const`.',
      codigo: 'struct Bloque<T, const N: usize> { datos: [T; N] }',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'parametro-de-plantilla',
      vinculo: 'es-un',
      explicacion: 'Se rellena con un valor en lugar de con un tipo.',
    },
    {
      termino: 'expresion-constante',
      vinculo: 'presupone',
      explicacion: 'Su argumento tiene que serlo.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.2, párr. 6, y §13.4.3, párr. 2' },
    { recurso: '08-spec-2026-eel-temp-param', lugar: 'párr. 2.2' },
  ],
});
