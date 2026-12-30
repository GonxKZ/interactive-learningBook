import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vista-sin-propiedad',
  nombre: 'vista sin propiedad',
  ingles: 'non-owning view',
  variantes: ['vista', 'vistas', 'vista que no posee', 'vistas que no poseen', 'non-owning view', 'view'],
  necesidad:
    'La mayoría de las funciones solo quieren mirar o cambiar algo que es de otro. Darles un dueño sería mentir, y copiarlo, tirar el tiempo.',
  definicion:
    'Objeto que da acceso a algo que es de otro. No lo libera ni lo mantiene vivo. Lo son las referencias, los punteros crudos, `std::string_view` y `std::span`.',
  frontera:
    'Es barata porque no promete nada. Si el dueño desaparece o mueve lo que tiene, la vista se queda señalando a donde estaba, y nadie avisa.',
  falsosAmigos: [
    {
      palabra: 'vista de una base de datos',
      idioma: 'es',
      aclaracion: 'Una consulta guardada que se usa como una tabla. No señala a ninguna memoria.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un puntero y un tamaño, cada uno por su lado.',
      codigo: 'void sumar(const int *p, size_t n);',
    },
    cpp: {
      como: '`std::string_view` desde C++17 y `std::span` desde C++20.',
      codigo: 'int sumar(std::span<const int> v);',
    },
    java: { noExiste: 'Una referencia siempre mantiene vivo el objeto.' },
    python: { como: '`memoryview`, que sí mantiene vivo lo que mira.', codigo: 'v = memoryview(b)' },
    rust: {
      como: '`&str` y `&[T]`. El compilador comprueba que no duren más que el dueño.',
      codigo: 'fn sumar(v: &[i32]) -> i32',
    },
    cuda: { como: 'Punteros crudos.' },
  },
  vecinos: [
    { termino: 'propiedad', vinculo: 'se-distingue-de', explicacion: 'El dueño libera, y la vista no.' },
    {
      termino: 'puntero-colgante',
      vinculo: 'presupone',
      explicacion: 'Es en lo que se convierte cuando el dueño se va antes.',
    },
  ],
  citas: [
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'R.3 y F.24' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§24.7.2.2.1, párr. 1' },
  ],
});
