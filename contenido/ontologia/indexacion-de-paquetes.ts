import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'indexacion-de-paquetes',
  nombre: 'indexación de paquetes',
  ingles: 'pack indexing',
  variantes: ['indexar un paquete', 'indexación de un paquete'],
  necesidad:
    'Para quedarse con el último elemento de un paquete había que recorrerlo entero con recursión o meterlo en una tupla.',
  definicion:
    'Pedir un elemento por su posición, que tiene que ser una constante. `Ts...[0]` es el primer tipo y `n...[0]`, el primer valor.',
  frontera:
    'No es el `[]` de un array, aunque se le parezca. El índice se resuelve al compilar, y uno que no existe es un error de compilación.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay paquetes.' },
    cpp: { como: 'Desde C++26.', codigo: 'auto primero(auto... n) {\n    return n...[0];\n}' },
    java: { noExiste: 'Se indexa el array que se recibe.' },
    python: { noExiste: '`args[0]` indexa una tupla, al ejecutar.' },
    rust: { noExiste: 'No hay paquetes. Un campo de una tupla se pide con `t.0`.' },
    cuda: { como: 'Cuando el compilador de C++ que se use lo admita.' },
  },
  vecinos: [
    {
      termino: 'paquete-de-parametros',
      vinculo: 'presupone',
      explicacion: 'Es de donde se saca el elemento.',
    },
  ],
  citas: [
    { recurso: '08-paper-2023-jabot-p2662r3-pack-indexing', lugar: 'págs. 1 y 2' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§7.5.5.4 y §9.2.9.4' },
  ],
});
