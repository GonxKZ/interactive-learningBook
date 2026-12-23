import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'instanciacion-explicita',
  nombre: 'instanciación explícita',
  ingles: 'explicit instantiation',
  variantes: ['instanciaciones explícitas'],
  necesidad:
    'Diez archivos escriben la misma instancia y nueve se tiran. O el cuerpo de la plantilla está en un `.cpp` y nadie más lo ve.',
  definicion:
    'Una línea que manda escribir una instancia en un archivo concreto. Con `extern` delante, promete que ya está escrita en otro.',
  frontera:
    'No cambia lo que hace la función. Para eso está la especialización, que se escribe con `template <>` y lleva su propio cuerpo.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: '`template` sin ángulos, y la función o la clase con sus argumentos.',
      codigo: 'template int maximo<int>(int, int);',
    },
    java: { noExiste: 'No hay instancias que escribir.' },
    python: { noExiste: 'No hay instancias que escribir.' },
    rust: { noExiste: 'No se puede pedir a mano.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'instanciacion', vinculo: 'es-un', explicacion: 'La pide quien programa, y no el uso.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.9.3' }],
});
