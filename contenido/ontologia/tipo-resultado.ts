import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-resultado',
  nombre: 'tipo resultado',
  ingles: 'result type',
  variantes: ['std::expected', 'result type', 'tipos resultado'],
  necesidad: 'Con un código de error, el valor sale por otro lado y se puede usar sin haber mirado si vale.',
  definicion:
    'Tipo que guarda o el valor que se quería o el motivo por el que no lo hay, y que sabe cuál de los dos tiene.',
  frontera: 'No avisa solo a quien está arriba del todo. Cada función de por medio tiene que pasarlo.',
  falsosAmigos: [
    {
      palabra: 'tipo de retorno',
      idioma: 'es',
      aclaracion:
        'El de lo que devuelve una función, sea lo que sea. Puede ser un tipo resultado o un `int`.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se puede hacer una `struct` con los dos y una marca.' },
    cpp: { como: '`std::expected`, desde C++23.', codigo: 'std::expected<int, Fallo> leer();' },
    java: { noExiste: 'La biblioteca no trae ninguno. `Optional` no lleva el motivo.' },
    python: { noExiste: 'La biblioteca no trae ninguno.' },
    rust: {
      como: '`Result`, y `?` para pasar el fallo a quien ha llamado.',
      codigo: 'fn leer() -> Result<u32, Fallo>',
    },
    cuda: { noExiste: 'No forma parte de lo que ofrece.' },
  },
  vecinos: [
    {
      termino: 'codigo-de-error',
      vinculo: 'presupone',
      explicacion: 'Es lo que suele llevar dentro cuando falla.',
    },
    { termino: 'excepcion', vinculo: 'alternativa-a', explicacion: 'Sube sola, sin que nadie la pase.' },
  ],
  citas: [
    { recurso: '08-paper-2022-botet-p0323r12-std-expected', lugar: '§2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§22.8' },
  ],
});
