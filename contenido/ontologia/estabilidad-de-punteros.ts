import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estabilidad-de-punteros',
  nombre: 'estabilidad de punteros',
  ingles: 'pointer stability',
  variantes: ['punteros estables', 'pointer stability', 'direcciones estables'],
  necesidad:
    'Un programa guarda la dirección de un elemento para no volver a buscarlo. Más tarde alguien mete otro, y hay que saber si aquella dirección todavía vale.',
  definicion:
    'Promesa de un contenedor de que sus elementos no cambian de sitio mientras estén dentro, aunque se metan o se quiten otros.',
  frontera:
    'Habla de punteros y referencias a los elementos. Los iteradores pueden dejar de valer aunque los elementos no se muevan. Y si se borra el propio elemento, su dirección ya no sirve en ningún contenedor.',
  falsosAmigos: [
    {
      palabra: 'ordenación estable',
      idioma: 'es',
      aclaracion: 'Esa conserva el orden de los que son iguales. No dice nada de direcciones.',
    },
  ],
  lenguajes: {
    c: { como: 'Depende de cómo esté escrita la estructura. Con `realloc`, no la hay.' },
    cpp: {
      como: 'La prometen `std::unordered_map`, `std::map` y `std::list`. No la tienen `std::vector` cuando crece ni `absl::flat_hash_map`.',
    },
    java: {
      noExiste:
        'Las colecciones guardan referencias a objetos, y el objeto es el mismo aunque la colección crezca.',
    },
    python: {
      noExiste: 'Una lista o un `dict` guardan referencias a objetos. Que crezcan no cambia los objetos.',
    },
    rust: {
      noExiste:
        'No hace falta como promesa. El compilador no deja meter nada en una colección mientras haya una referencia a algo de dentro.',
    },
    cuda: { como: 'En el código de la CPU, como en C++.' },
  },
  vecinos: [
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que queda en la mano cuando no la hay y el contenedor crece.',
    },
  ],
  citas: [
    { recurso: 'abseil-2026-containers', lugar: '«Hash Tables»' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§23.2.8.1, párr. 9' },
  ],
});
