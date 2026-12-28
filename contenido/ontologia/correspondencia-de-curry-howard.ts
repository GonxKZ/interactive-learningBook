import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'correspondencia-de-curry-howard',
  nombre: 'correspondencia de Curry y Howard',
  ingles: 'Curry–Howard correspondence',
  variantes: ['Curry-Howard', 'proposiciones como tipos', 'isomorfismo de Curry y Howard'],
  necesidad:
    'Quien demuestra teoremas y quien escribe programas usan reglas sospechosamente parecidas. Aplicar una función se escribe igual que deducir algo de una implicación.',
  definicion:
    'La que hay entre las demostraciones y los programas. A cada proposición le corresponde un tipo, y a cada demostración suya, un programa de ese tipo.',
  frontera:
    'Vale en lenguajes en los que todo programa termina con un valor. Si se puede lanzar una excepción o entrar en un bucle sin fin, cualquier tipo tiene un programa, y no demuestra nada.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [{ termino: 'tipo', vinculo: 'presupone', explicacion: 'Cada tipo se lee como una afirmación.' }],
  citas: [
    { recurso: '08-paper-1980-howard-formulae-as-types', lugar: 'pág. 480' },
    { recurso: '05-2015-wadler-propositions-as-types', lugar: '§3, pág. 3' },
  ],
});
