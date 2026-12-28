import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programacion-dinamica',
  nombre: 'programación dinámica',
  ingles: 'dynamic programming',
  variantes: ['dinámica', 'dynamic programming'],
  necesidad:
    'Hay problemas que se resuelven resolviendo antes otros iguales y más pequeños, y al hacerlo tal cual sale la misma pregunta miles de veces.',
  definicion:
    'Resolver un problema nombrando todos los problemas pequeños de los que depende, poniéndolos en un orden en el que ninguno necesite a otro que venga después, y calculando cada uno una sola vez.',
  frontera:
    'Solo sirve si los problemas distintos son pocos. Si cada paso lleva a problemas que nadie más va a pedir, apuntarlos no ahorra nada.',
  falsosAmigos: [
    {
      palabra: 'programación',
      idioma: 'es',
      aclaracion:
        'No es la de los ordenadores. En los años cincuenta, *programming* quería decir hacer un plan, como en la programación de un teatro.',
    },
    {
      palabra: 'dinámica',
      idioma: 'es',
      aclaracion: 'No tiene que ver con la memoria dinámica ni con los lenguajes dinámicos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoizacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Memoizar es una manera de hacerlo, empezando por el problema grande. También se puede rellenar una tabla desde los pequeños.',
    },
    {
      termino: 'recursion',
      vinculo: 'presupone',
      explicacion: 'La relación entre un problema y los más pequeños es una definición recursiva.',
    },
  ],
  citas: [
    { recurso: 'dpv-2006-ch06', lugar: '§6.1, p. 2, y «Programming?», p. 6' },
    { recurso: 'mit-6006-2020-lec15', lugar: '«Dynamic Programming», p. 4' },
  ],
});
