import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sfinae',
  nombre: 'SFINAE',
  ingles: 'substitution failure is not an error',
  variantes: ['fallo de sustitución'],
  necesidad:
    'Si una plantilla que no viene al caso diera un error, estropearía todas las llamadas a cualquier función que se llamara igual que ella.',
  definicion:
    'La regla por la que una plantilla de función se retira de las candidatas, sin dar error, si al poner los argumentos deducidos en su declaración sale un tipo o una expresión que no existen.',
  frontera:
    'Solo se perdona lo que falla en la propia declaración. Un fallo en el cuerpo de la función, o dentro de otra clase que ha habido que rellenar, para la compilación.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No tiene plantillas.' },
    cpp: {
      como: 'Se usa a propósito con `std::enable_if_t`.',
      codigo: 'template <typename T>\nstd::enable_if_t<std::is_integral_v<T>, T> doble(T x);',
    },
    java: { noExiste: 'No tiene plantillas.' },
    python: { noExiste: 'No tiene plantillas.' },
    rust: {
      noExiste:
        'Las cotas de un genérico se comprueban antes, y no hay varias funciones entre las que elegir.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'resolucion-de-sobrecarga', vinculo: 'parte-de', explicacion: 'Decide quién se presenta.' },
    {
      termino: 'deduccion-de-argumentos-de-plantilla',
      vinculo: 'presupone',
      explicacion: 'Primero se deduce y después se sustituye.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.10.3.1, párr. 8' }],
});
