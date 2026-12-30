import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-inseguro',
  nombre: 'código unsafe',
  ingles: 'unsafe code',
  variantes: ['`unsafe`', 'unsafe', 'bloque `unsafe`', 'función `unsafe`'],
  necesidad:
    'Hay cosas que un programa tiene que poder hacer y que el compilador no sabe comprobar, como llamar a una función escrita en C.',
  definicion:
    'El trozo de un programa de Rust en el que se permiten unas pocas operaciones que el compilador no puede comprobar. Quien lo escribe asegura que ha mirado las condiciones de cada una.',
  frontera:
    'Lo que era obligatorio fuera sigue siéndolo dentro. Los tipos y los préstamos se comprueban igual.',
  falsosAmigos: [
    {
      palabra: 'unsafe',
      idioma: 'en',
      aclaracion:
        'Delante de una función quiere decir «cumple estas condiciones antes de llamarme», y delante de un bloque, «las he cumplido». La misma palabra sirve para pedir y para prometer.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Todo el programa puede hacer estas cosas, y no se marca dónde.' },
    cpp: { noExiste: 'Igual que en C. Los consejos sobre punteros son eso, consejos.' },
    java: { como: 'La clase `sun.misc.Unsafe` y las funciones restringidas de la API de memoria externa.' },
    python: { como: 'El módulo `ctypes` deja leer cualquier dirección.' },
    rust: {
      como: 'La palabra `unsafe`, en un bloque, una función, un rasgo o un atributo.',
      codigo: 'unsafe { *p }',
    },
    cuda: { noExiste: 'CUDA es C++, y no lo marca.' },
  },
  vecinos: [
    {
      termino: 'puntero-crudo',
      vinculo: 'presupone',
      explicacion: 'Seguir un puntero crudo es lo más conocido de lo que permite.',
    },
    {
      termino: 'comportamiento-indefinido',
      vinculo: 'presupone',
      explicacion: 'Es lo que tiene que evitar quien lo escribe.',
    },
  ],
  citas: [{ recurso: '10-2026-rustonomicon-print', lugar: '«What Unsafe Rust Can Do»' }],
});
