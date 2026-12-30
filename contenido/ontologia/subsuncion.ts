import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'subsuncion',
  nombre: 'subsunción',
  ingles: 'subsumption',
  variantes: ['subsume', 'subsumir', 'subsumir una restricción'],
  necesidad:
    'Cuando dos plantillas sirven para la misma llamada, hay que saber si una de las dos pide más que la otra, sin conocer el significado de lo que piden.',
  definicion:
    'La relación entre dos [[restriccion|restricciones]] por la que la primera pide todo lo que pide la segunda. Se decide mirando solo si tienen los mismos [[restriccion-atomica|átomos]] y cómo están unidos.',
  frontera:
    'Una condición puede implicar a otra y no subsumirla. Lo que mide ocho bytes mide más de cuatro, y el compilador no saca esa conclusión.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Cada función se llama de una manera, y no hay que elegir.' },
    cpp: { como: 'La función más restringida gana si en todo lo demás hay un empate.' },
    java: { noExiste: 'Entre dos métodos con el mismo nombre decide el tipo de los parámetros.' },
    python: { noExiste: 'Cada función se llama de una manera, y no hay que elegir.' },
    rust: {
      noExiste:
        'En la versión estable no se puede escribir un `impl` para un caso general y otro para uno particular.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'forma-normal-de-una-restriccion',
      vinculo: 'presupone',
      explicacion: 'Es lo que se compara.',
    },
    {
      termino: 'subtipado',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí se comparan tipos, y aquí, condiciones sobre tipos.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.5.5' }],
});
