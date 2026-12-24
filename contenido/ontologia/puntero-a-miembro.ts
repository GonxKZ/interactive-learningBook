import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-a-miembro',
  nombre: 'puntero a miembro',
  ingles: 'pointer to member',
  variantes: ['punteros a miembro', 'puntero a función miembro', 'punteros a función miembro'],
  necesidad:
    'Un mando tiene botones, y cada botón llama a una función de `Partida`. Hay que guardar cuál, antes de saber con qué partida se va a usar.',
  definicion:
    'Un valor que dice cuál de los miembros de una clase es, sin hablar de ningún objeto. Se usa con uno delante, `partida.*accion`.',
  frontera:
    'No es una dirección a la que se pueda ir. Si señala a una función, en la ABI de Itanium ocupa lo que dos punteros.',
  falsosAmigos: [
    {
      palabra: 'puntero',
      idioma: 'es',
      aclaracion:
        '`&partida.puntos` es un puntero corriente a los puntos de esa partida. `&Partida::puntos` es un puntero a miembro, y vale para todas.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'No hay clases. Para los datos, `offsetof` da a qué distancia está un miembro del principio de su `struct`.',
    },
    cpp: {
      como: 'Se declara con la clase delante del asterisco y se usa con `.*` o `->*`.',
      codigo: 'void (Partida::*accion)() = &Partida::saltar;',
    },
    java: {
      como: 'Una referencia a método sin objeto. El objeto pasa a ser el primer argumento.',
      codigo: 'Consumer<Partida> accion = Partida::saltar;',
    },
    python: {
      como: 'La función sacada de la clase, que recibe el objeto como primer argumento.',
      codigo: 'accion = Partida.saltar\naccion(partida)',
    },
    rust: {
      como: 'La ruta del método es una función corriente cuyo primer argumento es el objeto.',
      codigo: 'let accion: fn(&mut Partida) = Partida::saltar;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'puntero-a-funcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquel guarda la dirección de una función suelta. Este necesita un objeto y quizá buscar la función en una tabla.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.4 y §9.3.4.4' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.3' },
  ],
});
