import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clase-derivada',
  nombre: 'clase derivada',
  ingles: 'derived class',
  variantes: ['clases derivadas', 'subclase', 'subclases', 'clase hija', 'derived class'],
  necesidad:
    'Hace falta un `Numero` que se pueda usar donde se espera un `Nodo` y que además tenga su valor.',
  definicion:
    'Clase que se hace a partir de otra. Tiene todo lo de la base, puede añadir miembros y puede cambiar las funciones virtuales.',
  frontera:
    'Que tenga los miembros de la base no quiere decir que pueda usarlos todos. Los privados están ahí, ocupan su sitio y no los puede tocar.',
  falsosAmigos: [
    {
      palabra: 'subconjunto',
      idioma: 'es',
      aclaracion:
        'Una derivada suele tener más miembros que la base, no menos. Lo que es un subconjunto son sus objetos. Todo número es un nodo, y no al revés.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una `struct` cuyo primer miembro es la otra.',
      codigo: 'struct numero { struct nodo base; double n; };',
    },
    cpp: { como: 'Con dos puntos, y casi siempre `public`.', codigo: 'class Numero : public Nodo {};' },
    java: { como: 'Con `extends`.', codigo: 'class Numero extends Nodo {}' },
    python: { como: 'Entre paréntesis.', codigo: 'class Numero(Nodo): ...' },
    rust: { noExiste: 'Un tipo con datos no puede ampliar otro.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'clase-base', vinculo: 'se-distingue-de', explicacion: 'Es la de partida.' },
    {
      termino: 'recorte',
      vinculo: 'presupone',
      explicacion: 'Es lo que pasa al copiar una derivada en una base.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.1, párr. 2 a 4' }],
});
