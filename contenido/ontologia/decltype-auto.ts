import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'decltype-auto',
  nombre: 'decltype(auto)',
  ingles: 'decltype(auto)',
  variantes: [],
  necesidad:
    'Una función que envuelve a otra tiene que devolver lo mismo que ella, una referencia si es una referencia y un valor si es un valor. Con `auto` siempre sale un valor, y con `auto&&` siempre una referencia.',
  definicion:
    'Un tipo que se deduce del valor inicial, o de lo que hay en el `return`, con las reglas de [[especificador-decltype|decltype]] en lugar de las de [[especificador-auto|auto]].',
  frontera:
    'Va solo. No admite `const`, ni `&`, ni `*` alrededor, porque copia el tipo entero. Y como `decltype`, distingue `x` de `(x)`.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay referencias que conservar.' },
    cpp: { como: 'Desde C++14.', codigo: 'decltype(auto) elemento(auto& v, int i) { return v[i]; }' },
    java: { noExiste: 'Una función tiene que decir lo que devuelve.' },
    python: { noExiste: 'Las funciones no declaran lo que devuelven.' },
    rust: { noExiste: 'Una función tiene que decir lo que devuelve, con su `&` si lo lleva.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'especificador-auto',
      vinculo: 'se-distingue-de',
      explicacion: 'Se escribe en los mismos sitios y deduce con otras reglas.',
    },
    {
      termino: 'deduccion-del-tipo-de-retorno',
      vinculo: 'presupone',
      explicacion: 'Donde más se usa es en lo que devuelve una función.',
    },
  ],
  citas: [
    { recurso: '08-spec-2026-eel-dcl-spec-auto', lugar: 'dcl.type.auto.deduct, párr. 4' },
    { recurso: '08-paper-2013-merrill-n3638-return-deduction', lugar: '«Difference from decltype»' },
  ],
});
