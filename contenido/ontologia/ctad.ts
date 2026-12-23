import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ctad',
  nombre: 'CTAD',
  ingles: 'class template argument deduction',
  variantes: ['deducción de argumentos de plantillas de clase'],
  necesidad:
    'Para guardar un 1 y un 2.5 había que escribir `std::pair<int, double> p(1, 2.5)`, y repetir en los ángulos lo que ya se ve entre los paréntesis.',
  definicion:
    'Averiguar los argumentos de una [[plantilla-de-clase|plantilla de clase]] a partir de lo que se le da para construir un objeto. Está en C++ desde 2017.',
  frontera:
    'Solo sirve donde se crea un objeto. En un parámetro de función, o en un miembro que no sea `static`, hay que escribir la clase entera.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: { como: 'Se escribe la clase sin los ángulos.', codigo: 'std::pair p{1, 2.5};' },
    java: {
      como: 'Con los ángulos vacíos, y mirando a la izquierda.',
      codigo: 'List<String> l = new ArrayList<>();',
    },
    python: { noExiste: 'Una lista no guarda de qué tipo son sus elementos.' },
    rust: { como: 'No tiene nombre propio, porque se deduce todo.', codigo: 'let v = Vec::from([1, 2]);' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'deduccion-de-argumentos-de-plantilla',
      vinculo: 'es-un',
      explicacion: 'Es la misma, con funciones inventadas a partir de los constructores.',
    },
    { termino: 'plantilla-de-clase', vinculo: 'presupone', explicacion: 'Es lo que se construye.' },
  ],
  citas: [
    { recurso: '08-paper-2016-spertus-p0091r3-ctad', lugar: '«Summary»' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.2.2.9' },
  ],
});
