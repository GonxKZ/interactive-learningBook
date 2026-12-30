import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'restriccion-de-plegado',
  nombre: 'restricción de plegado',
  ingles: 'fold expanded constraint',
  variantes: ['restricciones de plegado'],
  necesidad:
    'Una condición puesta a todos los tipos de un paquete era un solo átomo, y dos funciones con un paquete no se podían ordenar por lo que pedían.',
  definicion:
    'Una [[restriccion|restricción]] de la forma `(C<Ts> && ...)` o `(C<Ts> || ...)`. Desde C++26 se compara por la condición que repite, y no como un átomo.',
  frontera: 'Se cumple lo mismo que antes. Lo que cambia es que ahora puede subsumir a otra.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: 'Desde C++26. Clang la tiene desde la versión 19, y GCC 15 no.',
      codigo: 'template <typename... Ts>\n    requires (std::integral<Ts> && ...)',
    },
    java: { noExiste: 'No hay paquetes de tipos.' },
    python: { noExiste: 'No hay restricciones.' },
    rust: { noExiste: 'No hay paquetes de tipos.' },
    cuda: { como: 'Igual que en C++, con un compilador que admita C++26.' },
  },
  vecinos: [
    {
      termino: 'expresion-de-plegado',
      vinculo: 'presupone',
      explicacion: 'Es la misma escritura, puesta como condición.',
    },
    { termino: 'subsuncion', vinculo: 'presupone', explicacion: 'Es para lo que se ha añadido.' },
  ],
  citas: [{ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§13.5.2.5' }],
});
