import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inicializacion-de-lista',
  nombre: 'inicialización de lista',
  ingles: 'list-initialization',
  variantes: ['inicialización con llaves', 'inicializar con llaves', 'inicialización uniforme'],
  necesidad:
    'Antes de C++11 un array se rellenaba con llaves, una clase con paréntesis y un vector, añadiendo los elementos uno a uno. Se buscaba una forma que valiera en todos los sitios.',
  definicion:
    'La que se escribe con llaves, con un `=` delante o sin él. Rechaza las conversiones que pueden perder algo y prefiere los constructores que reciben una lista.',
  frontera:
    'No es «lo mismo que los paréntesis con otro signo». En `std::vector<int>` las dos formas eligen constructores distintos y dan vectores distintos.',
  falsosAmigos: [
    {
      palabra: 'lista',
      idioma: 'es',
      aclaracion: 'Una *lista enlazada* es otra cosa. Aquí es lo que va entre las llaves.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Solo para arrays, `struct` y `union`. No comprueba si se pierde algo.',
      codigo: 'struct Punto p = {.x = 3, .y = 4};',
    },
    cpp: { como: 'Vale para casi cualquier tipo desde C++11.', codigo: 'std::vector<int> notas{4, 6, 8};' },
    java: { como: 'Solo para arrays.', codigo: 'int[] notas = {4, 6, 8};' },
    python: {
      noExiste:
        'Las llaves y los corchetes crean cada uno un tipo concreto, un diccionario, un conjunto o una lista.',
    },
    rust: {
      noExiste:
        'Cada tipo tiene su forma. Una `struct` lleva llaves con los nombres, y un vector, la macro `vec!`.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'inicializacion', vinculo: 'es-un', explicacion: 'Es la de las llaves.' },
    { termino: 'estrechamiento', vinculo: 'presupone', explicacion: 'Es lo que no deja pasar.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.5, párrs. 1 a 3' }],
});
