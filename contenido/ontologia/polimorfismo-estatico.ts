import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'polimorfismo-estatico',
  nombre: 'polimorfismo estático',
  ingles: 'static polymorphism',
  variantes: ['polimorfismo al compilar'],
  necesidad:
    'En un bucle que suma un millón de cuadrados, preguntar un millón de veces si es un cuadrado es trabajo perdido.',
  definicion:
    'Que el mismo texto sirva para varios tipos porque el compilador escribe una función para cada uno. En C++ se tiene con plantillas y con sobrecargas.',
  frontera:
    'Los tipos tienen que saberse al compilar, y dos de ellos no se pueden guardar juntos en una lista corriente.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'Con macros, o con `_Generic`, que elige entre unas cuantas funciones.' },
    cpp: {
      como: 'Una plantilla.',
      codigo: 'template <typename F>\ndouble doble(F const& f) { return 2 * f.area(); }',
    },
    java: { noExiste: 'Un método genérico se compila una vez, y dentro llama a través de la clase.' },
    python: { noExiste: 'No se elige nada antes de ejecutar.' },
    rust: {
      como: 'Una función genérica con un rasgo.',
      codigo: 'fn doble<F: Forma>(f: &F) -> f64 { 2.0 * f.area() }',
    },
    cuda: { como: 'Igual que en C++. En un kernel es lo corriente.' },
  },
  vecinos: [
    { termino: 'plantilla', vinculo: 'se-implementa-con', explicacion: 'Es lo que copia el compilador.' },
    {
      termino: 'despacho-estatico',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada copia llama a una función ya decidida.',
    },
  ],
  citas: [{ recurso: '07-paper-2021-azman-revzin-p0847r7-deducing-this', lugar: '§5.2' }],
});
