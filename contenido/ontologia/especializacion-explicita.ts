import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especializacion-explicita',
  nombre: 'especialización completa',
  ingles: 'explicit specialization',
  variantes: ['especialización explícita', 'especialización total', 'especializar'],
  necesidad:
    'Una plantilla sirve para casi todos los tipos, y hay uno para el que lo que fabrica está mal o se puede hacer mucho mejor.',
  definicion:
    'Una versión de una [[plantilla]] escrita a mano para unos argumentos concretos, con `template <>` delante. Cuando se piden esos argumentos se usa ella y no se fabrica ninguna.',
  frontera:
    'La de una función no compite con las demás funciones del mismo nombre. Compite la plantilla de la que es versión, y si esa pierde, la especialización no se llama.',
  falsosAmigos: [
    { palabra: 'full specialization', idioma: 'en', aclaracion: 'Es otro nombre para lo mismo.' },
  ],
  lenguajes: {
    c: { noExiste: 'No tiene plantillas.' },
    cpp: {
      como: 'De plantillas de clase, de función y de variable, y de miembros de una plantilla de clase.',
      codigo: 'template <>\nstruct Etiqueta<bool> { … };',
    },
    java: { noExiste: 'Una clase genérica se compila una sola vez, para todos.' },
    python: { noExiste: 'No tiene plantillas.' },
    rust: {
      noExiste:
        'Un `impl` para un tipo concreto choca con el que vale para todos. Hay una propuesta a medio hacer.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'especializacion-parcial',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella deja algún hueco.',
    },
    { termino: 'plantilla', vinculo: 'presupone', explicacion: 'Es una versión de una que ya existe.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.9.4' }],
});
