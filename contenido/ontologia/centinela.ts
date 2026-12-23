import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'centinela',
  nombre: 'centinela',
  ingles: 'sentinel',
  variantes: ['centinelas'],
  necesidad:
    'Para recorrer un texto de C hay que saber dónde acaba, y para saberlo hay que recorrerlo antes entero. Se pasa dos veces por lo mismo.',
  definicion:
    'Lo que dice que un [[iterador]] ha llegado al final. Puede ser otro iterador, o un objeto de otro tipo que contesta mirando el elemento o contando.',
  frontera: 'No se puede leer ni avanzar. Lo único que hace falta es que se pueda comparar con el iterador.',
  falsosAmigos: [
    {
      palabra: 'valor centinela',
      idioma: 'es',
      aclaracion:
        'En otros sitios es un valor imposible que se guarda entre los datos para marcar el final, como el cero de un texto de C.',
    },
  ],
  lenguajes: {
    c: { como: 'La condición del bucle.', codigo: 'while (*p != 0) ++p;' },
    cpp: {
      como: 'Un tipo que cumple `std::sentinel_for`. Los algoritmos de `std::ranges` lo aceptan como final.',
      codigo: 'std::ranges::find(p, FinDeTexto{}, x);',
    },
    java: { noExiste: 'El iterador lo sabe, y se le pregunta con `hasNext()`.' },
    python: {
      como: 'Con dos argumentos, `iter(f, x)` llama a `f` hasta que devuelve `x`, y a ese `x` se le llama `sentinel`.',
    },
    rust: { noExiste: 'El iterador lo sabe, y `next()` devuelve `None`.' },
    cuda: { como: 'La condición del bucle, como en C.' },
  },
  vecinos: [{ termino: 'iterador', vinculo: 'presupone', explicacion: 'Se compara con uno.' }],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§25.3.4.7, párrs. 1 y 2' }],
});
