import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'copia-profunda',
  nombre: 'copia profunda',
  ingles: 'deep copy',
  variantes: ['copias profundas', 'deep copy'],
  necesidad:
    'Si dos objetos comparten sus datos, cambiar uno cambia el otro, y liberar uno deja al otro señalando a memoria devuelta.',
  definicion:
    'Copia que duplica también lo que el objeto tiene fuera de él, de modo que los dos quedan independientes. Para un puntero a memoria propia, pide otro trozo y copia lo que hay dentro.',
  frontera:
    'No se copia todo lo que se pueda alcanzar siguiendo punteros. Se copia lo que es suyo. Si una partícula señala a la caja en la que está, su copia señala a la misma caja.',
  falsosAmigos: [
    {
      palabra: 'clonar',
      idioma: 'es',
      aclaracion:
        'En Java, `clone()` hace una [[copia-superficial|copia superficial]] mientras no se diga otra cosa. En Rust, el `clone()` de un `Vec` es profundo, y el de un puntero compartido solo cuenta un dueño más.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se escribe una función que la haga, y hay que acordarse de llamarla.' },
    cpp: {
      como: 'Se escribe en el constructor y en la asignación de copia. Los contenedores de la biblioteca la traen hecha.',
    },
    java: {
      noExiste: 'Se escribe en cada clase, casi siempre como un constructor que recibe otro objeto igual.',
    },
    python: { como: '`copy.deepcopy(x)`, que recorre todo lo que cuelga de `x`.' },
    rust: { como: '`x.clone()`, si el tipo lo tiene. `#[derive(Clone)]` clona cada campo.' },
    cuda: {
      como: 'La de C++. Copiar un objeto a la GPU byte a byte se lleva sus punteros, que allí señalan a direcciones de la CPU.',
    },
  },
  vecinos: [
    {
      termino: 'copia-superficial',
      vinculo: 'alternativa-a',
      explicacion: 'Se queda en los miembros y comparte lo que hay detrás.',
    },
    {
      termino: 'recurso',
      vinculo: 'presupone',
      explicacion: 'Hay que saber qué recursos son del objeto para saber qué hay que duplicar.',
    },
  ],
  citas: [
    { recurso: '07-course-2026-stanford-cs106l-12', lugar: 'pp. 33 y 34' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.22 y C.61' },
  ],
});
