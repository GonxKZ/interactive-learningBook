import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clase-base',
  nombre: 'clase base',
  ingles: 'base class',
  variantes: ['clases base', 'superclase', 'clase padre', 'base class'],
  necesidad:
    'Un número, una suma y una variable tienen cosas en común. Si cada clase las repite, el día que cambien habrá que cambiarlas en todas.',
  definicion:
    'Clase de la que se parte para hacer otras. Cada objeto de una clase hecha a partir de ella lleva dentro un objeto entero de la base.',
  frontera:
    'Ser base no es algo que se declare en ella. Cualquier clase puede serlo mientras no diga `final`, y la mayoría no están pensadas para eso.',
  falsosAmigos: [
    {
      palabra: 'caso base',
      idioma: 'es',
      aclaracion: 'El de una recursión, en el que se deja de llamar. No tiene que ver.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una `struct` que es el primer miembro de otra.',
      codigo: 'struct numero { struct nodo base; double n; };',
    },
    cpp: { como: 'Detrás de los dos puntos.', codigo: 'struct Numero : Nodo { double n; };' },
    java: { como: 'Con `extends`. Solo puede haber una.', codigo: 'class Numero extends Nodo {}' },
    python: { como: 'Entre paréntesis.', codigo: 'class Numero(Nodo): ...' },
    rust: { noExiste: 'Un tipo no puede partir de otro. Se comparten rasgos.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'clase-derivada',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la otra, la que se hace a partir de esta.',
    },
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'Hay uno de la base dentro de cada objeto derivado.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.1, párr. 1 a 4' }],
});
