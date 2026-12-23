import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propiedad-exclusiva',
  nombre: 'propiedad exclusiva',
  ingles: 'exclusive ownership',
  variantes: ['dueño único', 'único dueño', 'exclusive ownership', 'unique ownership'],
  necesidad:
    'Si a un objeto lo pueden liberar dos, alguna vez lo harán los dos. Lo más sencillo es que solo pueda uno, y que el compilador no deje que haya más.',
  definicion:
    'Acuerdo en el que cada recurso tiene en todo momento un solo dueño. En C++ se escribe con `std::unique_ptr`, que se puede mover y no se puede copiar.',
  frontera:
    'Que haya un dueño no quiere decir que nadie más pueda usar el objeto. Se presta con una referencia o con un puntero crudo, y quien lo recibe no lo libera.',
  falsosAmigos: [
    {
      palabra: 'acceso exclusivo',
      idioma: 'es',
      aclaracion:
        'Que nadie más lo esté usando a la vez. Es de hilos y cerrojos, y no tiene que ver con quién libera.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se escribe en la documentación.' },
    cpp: {
      como: 'Con `std::unique_ptr`, y con cualquier tipo solo movible.',
      codigo: 'std::unique_ptr<Particula> crear();',
    },
    java: { noExiste: 'Cualquiera puede guardar una referencia.' },
    python: { noExiste: 'Pasa lo mismo que en Java.' },
    rust: { como: 'Es lo normal para todos los valores.', codigo: 'fn crear() -> Box<Particula>' },
    cuda: { como: 'Como en C++, en el código de la CPU.' },
  },
  vecinos: [
    { termino: 'propiedad', vinculo: 'es-un', explicacion: 'Es la forma más simple.' },
    {
      termino: 'tipo-solo-movible',
      vinculo: 'se-implementa-con',
      explicacion: 'Al no poderse copiar, no puede haber dos dueños.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.3.1.1, párr. 1 y 4' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'R.20 y R.21' },
  ],
});
