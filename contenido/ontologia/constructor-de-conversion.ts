import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'constructor-de-conversion',
  nombre: 'constructor de conversión',
  ingles: 'converting constructor',
  variantes: ['constructores de conversión'],
  necesidad:
    'Con `Nombre(std::string)`, una función que pide un `Nombre` se puede llamar con un `std::string`. Al escribir ese constructor solo se pensaba en crear nombres.',
  definicion:
    'Cualquier constructor que no lleve `explicit`. El compilador lo puede usar por su cuenta para convertir lo que recibe en un objeto de la clase.',
  frontera:
    'Los que reciben varios argumentos también lo son, y se usan con llaves, `return {3, 4};`. Con `explicit` el constructor sigue sirviendo si se le nombra.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay constructores.' },
    cpp: {
      como: 'Lo es si no se dice otra cosa.',
      codigo: 'struct Nombre {\n    Nombre(std::string t);\n};',
    },
    java: { noExiste: 'Un constructor solo se ejecuta donde pone `new`.' },
    python: { noExiste: 'Una clase solo se crea llamándola.' },
    rust: { noExiste: 'No hay constructores. Un valor se crea nombrando su tipo o llamando a una función.' },
    cuda: { como: 'Las mismas que en C++, en el código de la CPU y en el de la GPU.' },
  },
  vecinos: [
    {
      termino: 'conversion-definida-por-el-usuario',
      vinculo: 'es-un',
      explicacion: 'Es la que trae otro tipo a la clase.',
    },
    { termino: 'constructor', vinculo: 'es-un', explicacion: 'Es uno sin `explicit`.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.8.2, párr. 1' }],
});
