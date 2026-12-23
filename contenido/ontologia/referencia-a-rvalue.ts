import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'referencia-a-rvalue',
  nombre: 'referencia a rvalue',
  ingles: 'rvalue reference',
  variantes: ['referencias a rvalue', 'rvalue reference', 'rvalue references', 'referencia `&&`'],
  necesidad:
    'Una función que recibe `const T&` no sabe si le han dado una variable que se va a volver a usar o algo que ya no quiere nadie, así que tiene que copiar por si acaso.',
  definicion:
    'Referencia escrita con dos `&`, como `std::string&&`, que solo se liga a [[rvalue|rvalues]]. Quien la recibe sabe que puede quedarse con lo que el objeto tenga dentro.',
  frontera:
    'El `&&` limita con qué se la puede ligar, y nada más. Una vez ligada, su nombre es un [[lvalue]] como el de cualquier variable. Y en una plantilla, `T&&` puede acabar siendo una referencia corriente.',
  falsosAmigos: [
    {
      palabra: '`&&`',
      idioma: 'es',
      aclaracion: 'Entre dos expresiones es el «y» lógico. Pegado a un tipo es parte del tipo.',
    },
    {
      palabra: 'referencia a una referencia',
      idioma: 'es',
      aclaracion: 'No existe. Los dos `&` son un solo signo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No tiene referencias.' },
    cpp: { como: 'Desde C++11.', codigo: 'Serie(Serie&& otra) noexcept;' },
    java: { noExiste: 'Todas las referencias son iguales.' },
    python: { noExiste: 'Pasa lo mismo que en Java.' },
    rust: { noExiste: 'Recibir un valor sin `&` ya es quedárselo.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'semantica-de-movimiento',
      vinculo: 'parte-de',
      explicacion: 'Es la pieza del lenguaje que la hace posible.',
    },
    { termino: 'rvalue', vinculo: 'presupone', explicacion: 'Es lo único a lo que se liga.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.4, párr. 5' },
    { recurso: '07-paper-2002-hinnant-n1377-move-semantics', lugar: '«More on A&&»' },
  ],
});
