import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'type-info',
  nombre: 'std::type_info',
  ingles: 'std::type_info',
  variantes: ['type_info'],
  necesidad:
    'Para comparar dos tipos mientras el programa corre hace falta algo que los represente, y un tipo de C++ no es un valor.',
  definicion:
    'Clase de la biblioteca estándar cuyos objetos representan cada uno un tipo. Se comparan entre sí y dan un nombre, que cada compilador escribe a su manera.',
  frontera:
    'El nombre no sirve para comparar ni para guardarlo en un archivo, porque puede cambiar de un compilador a otro.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'rtti', vinculo: 'parte-de', explicacion: 'Es la ficha con la que trabaja lo demás.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§17.7.3' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.9.3 a §2.9.5' },
  ],
});
