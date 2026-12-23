import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-de-periferico',
  nombre: 'registro de periférico',
  ingles: 'peripheral register',
  variantes: [
    'registros de periférico',
    'registros del periférico',
    'peripheral registers',
    'device register',
  ],
  necesidad:
    'Un programa quiere subir una pata o saber si ha llegado una letra, y lo único que sabe hacer es leer y escribir direcciones. Hace falta algo que tenga dirección por un lado y cables por el otro.',
  definicion:
    'Palabra con dirección propia cuyos bits están conectados al circuito de un [[periferico|periférico]]. Escribir en ella le da una orden y leerla dice en qué estado está.',
  frontera:
    'Se lee y se escribe con las mismas instrucciones que la memoria y no se porta como ella. Lo leído puede no ser lo último que se escribió, leer puede cambiar el estado del circuito, y hay bits que solo admiten una de las dos operaciones.',
  falsosAmigos: [
    {
      palabra: 'registro',
      idioma: 'es',
      aclaracion:
        'Los registros del procesador, como `r0`, no tienen dirección y están dentro del núcleo. Los de un periférico tienen dirección y están en su circuito.',
    },
    {
      palabra: 'record',
      idioma: 'en',
      aclaracion:
        'En programación, *record* también se traduce por «registro» y es otra cosa: un grupo de campos, como un `struct`.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'periferico',
      vinculo: 'parte-de',
      explicacion: 'Cada periférico tiene los suyos, casi todos de control, de estado o de datos.',
    },
    {
      termino: 'volatile',
      vinculo: 'presupone',
      explicacion:
        'En C se llega a él por un tipo `volatile`, para que el compilador haga cada lectura y cada escritura.',
    },
    {
      termino: 'objeto',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un objeto guarda lo último que se escribió en él. Un registro puede cambiar solo o contestar con otra cosa.',
    },
  ],
  citas: [
    { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 42' },
    { recurso: 'valvano-2014-ebook-c06-ports-mmio', lugar: '§6.3' },
  ],
});
