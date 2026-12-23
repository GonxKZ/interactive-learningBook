import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'monomorfizacion',
  nombre: 'monomorfización',
  ingles: 'monomorphization',
  variantes: ['monomorfizar'],
  necesidad:
    'Una función genérica se usa con tres tipos que ocupan distinto y se comparan distinto. Se quiere que cada uso sea tan rápido como si la función fuera solo para él.',
  definicion: 'Compilar un genérico escribiendo una versión para cada juego de tipos con el que se usa.',
  frontera: 'Hay una versión por cada tipo, y no por cada llamada. Con mil llamadas y dos tipos salen dos.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay genéricos. Se puede imitar con macros que escriben una función por tipo.' },
    cpp: { como: 'Es lo que hace la instanciación.' },
    java: { noExiste: 'Hay una sola versión, que trabaja con referencias a objetos.' },
    python: { noExiste: 'Una función trabaja con objetos de cualquier tipo.' },
    rust: { como: 'Es lo que se hace con todos los genéricos.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'instanciacion',
      vinculo: 'se-implementa-con',
      explicacion: 'En C++, cada versión es una instancia.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.9.2' }],
});
