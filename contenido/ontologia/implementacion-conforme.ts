import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'implementacion-conforme',
  nombre: 'implementación conforme',
  ingles: 'conforming implementation',
  variantes: ['implementación de C', 'conforming implementation'],
  necesidad:
    'Un compilador anuncia que «cumple C23». Para poder comprobarlo hay que haber dicho antes qué tiene que aceptar, qué tiene que rechazar y qué puede hacer a su manera.',
  definicion:
    'El conjunto de programas que traduce y ejecuta C, con su biblioteca, cuando acepta todos los programas que la norma le obliga a aceptar y avisa de todos los errores que la norma le obliga a señalar.',
  frontera:
    'Puede llevar añadidos propios, siempre que no cambien lo que hacen los programas que solo usan lo que la norma garantiza. Tampoco tiene que negarse a compilar un programa incorrecto. Le basta con decir algo.',
  falsosAmigos: [
    {
      palabra: 'implementación',
      idioma: 'es',
      aclaracion:
        'En un proyecto suele ser el código que cumple un encargo. En la norma de C es el compilador, su biblioteca y la máquina en la que se ejecuta el programa, todo junto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'compilador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El compilador es una parte. La biblioteca y las opciones con las que se le llama también cuentan.',
    },
    {
      termino: 'norma-publicada',
      vinculo: 'presupone',
      explicacion: 'Se es conforme con una edición concreta.',
    },
  ],
  citas: [{ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.15 y §4' }],
});
