import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'terminacion',
  nombre: 'terminación',
  ingles: 'termination',
  variantes: ['termination', 'loop variant', 'decrementing function'],
  necesidad:
    'Un programa que lleva un rato sin contestar puede estar trabajando o puede estar dando vueltas para siempre, y desde fuera se ven igual. Hace falta poder asegurar, antes de ejecutarlo, que acabará.',
  definicion:
    'Que un programa acabe, tras un número finito de pasos, con todas las entradas que admite. En un bucle se demuestra con una variante, una cantidad entera que baja en cada vuelta y que tiene un mínimo por debajo del cual no puede pasar.',
  frontera:
    'Terminar no es terminar pronto, porque un programa puede necesitar más años de los que tiene el universo y aun así acabar. Y no encontrar una variante no demuestra que el bucle sea infinito. Para la sucesión de Collatz nadie ha encontrado ninguna, y tampoco un número con el que no acabe.',
  falsosAmigos: [
    {
      palabra: 'terminar',
      idioma: 'es',
      aclaracion:
        'De un programa que se cierra por un error también se dice que «ha terminado». Aquí interesa que llegue a su final con un resultado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'correccion-parcial',
      vinculo: 'se-distingue-de',
      explicacion:
        'La corrección parcial supone que el programa acaba. Sumadas, las dos dan la corrección total.',
    },
  ],
  citas: [
    { recurso: '06-1967-floyd-assigning-meanings-to-programs', lugar: 'introducción, p. 19' },
    {
      recurso: 'cornell-cs2112-2021-loop-invariants',
      lugar: '«Using loop invariants to show code is correct»',
    },
    { recurso: 'shaffer-2013-dsa-cpp-3ed', lugar: '§17.3, p. 565' },
  ],
});
