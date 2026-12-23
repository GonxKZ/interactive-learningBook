import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variable-libre',
  nombre: 'variable libre',
  ingles: 'free variable',
  variantes: ['variables libres', 'free variable', 'free variables', 'libre'],
  necesidad:
    'Una función que solo use lo que recibe se entiende sola. En cuanto usa otro nombre, hay que decir de dónde sale su valor, y el texto de la función no lo dice.',
  definicion: 'Nombre que una función usa y que no es un parámetro suyo ni se declara dentro de ella.',
  frontera:
    'Se es libre respecto a un trozo de programa. En `λ(x) x + y`, la `y` es libre. Si esa función está dentro de otra que recibe `y`, para la de fuera ya no lo es.',
  falsosAmigos: [
    {
      palabra: 'variable global',
      idioma: 'es',
      aclaracion:
        'Una variable global es libre en todas las funciones que la usan. Una variable libre puede ser también el parámetro de otra función.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'ambito', vinculo: 'presupone', explicacion: 'Dice a qué se refiere el nombre.' },
  ],
  citas: [
    { recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions', lugar: '§2.e, p. 7' },
    { recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar: '«Free variables», p. 11' },
  ],
});
