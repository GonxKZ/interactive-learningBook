import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'restriccion-atomica',
  nombre: 'restricción atómica',
  ingles: 'atomic constraint',
  variantes: ['restricciones atómicas', 'átomo de una restricción'],
  necesidad:
    'Para comparar dos condiciones hay que partirlas en trozos, y en algún momento hay que dejar de partir.',
  definicion:
    'Un trozo de una [[restriccion|restricción]] que ya no se puede partir, porque no es un `&&`, ni un `||`, ni el nombre de un [[concepto]]. Se cumple o no se cumple, y el compilador no mira qué hay dentro.',
  frontera:
    'Dos con el mismo texto no son la misma. Tienen que salir del mismo sitio del código y preguntar por los mismos argumentos.',
  falsosAmigos: [
    {
      palabra: 'atómica',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con las operaciones atómicas de los hilos. Aquí quiere decir que no se divide.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: { como: 'Todo lo que queda al desmontar.', codigo: 'sizeof(T) <= 4' },
    java: { noExiste: 'Las cotas son nombres de tipos.' },
    python: { noExiste: 'No hay restricciones.' },
    rust: { como: 'Lo más parecido es una sola cota, `T: Ord`, que se compara por su nombre.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'restriccion', vinculo: 'parte-de', explicacion: 'Es lo que queda al desmontarla.' },
    { termino: 'forma-normal-de-una-restriccion', vinculo: 'parte-de', explicacion: 'Son sus hojas.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.5.2.3' }],
});
