import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'subtipado',
  nombre: 'subtipado',
  ingles: 'subtyping',
  variantes: ['subtipo', 'subtipos'],
  necesidad:
    'Una función pide un `Animal` y se tiene un `Perro`. Hay que decidir si vale, y poder decidirlo solo mirando los tipos.',
  definicion:
    'Una relación entre tipos. `S` es subtipo de `T` cuando un valor de tipo `S` se puede usar en cualquier sitio donde se espere uno de tipo `T`.',
  frontera:
    'Que el compilador lo acepte solo dice que los nombres y las firmas encajan. Para que el programa siga siendo correcto hace falta también que el subtipo se comporte como promete el otro.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay relación entre dos `struct`.' },
    cpp: { como: 'Lo declara la herencia pública. Entre punteros y entre referencias se convierte solo.' },
    java: { como: 'Lo declaran `extends` e `implements`.' },
    python: {
      como: 'Las clases heredan, y con anotaciones y `Protocol` también se puede comprobar por la forma.',
    },
    rust: {
      como: 'Solo entre tiempos de vida. Una referencia que dura más vale donde se pide una que dure menos.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'tipo', vinculo: 'presupone', explicacion: 'Relaciona dos.' },
    {
      termino: 'requisito-de-subtipo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El requisito habla de cómo se comportan los objetos, y no lo comprueba ningún compilador.',
    },
  ],
  citas: [
    { recurso: '05-1994-liskov-wing-behavioral-notion-of-subtyping', lugar: 'págs. 1812 y 1813' },
    { recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism', lugar: '§1.3, pág. 5' },
  ],
});
