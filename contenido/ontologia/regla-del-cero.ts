import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'regla-del-cero',
  nombre: 'regla del cero',
  ingles: 'rule of zero',
  variantes: ['rule of zero'],
  necesidad:
    'Escribir bien la copia, el movimiento y el destructor de una clase es difícil, y cada miembro que se añade después obliga a repasarlos.',
  definicion:
    'Si cada miembro sabe copiarse, moverse y destruirse, la clase no necesita declarar ninguna de esas [[miembro-especial|funciones especiales]]. Las del compilador llaman a las de los miembros y salen bien.',
  frontera:
    'Alguien tiene que escribirlas alguna vez. La regla las deja en clases pequeñas que se ocupan de un solo [[recurso|recurso]], muchas de ellas ya hechas en la biblioteca, y libra a todas las demás.',
  falsosAmigos: [
    {
      palabra: 'inicialización a cero',
      idioma: 'es',
      aclaracion:
        'El cero es el número de funciones que hay que escribir. No habla de poner ceros en la memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'regla-del-cinco',
      vinculo: 'alternativa-a',
      explicacion: 'Es la que toca cuando la clase guarda ella misma el recurso.',
    },
    {
      termino: 'raii',
      vinculo: 'presupone',
      explicacion: 'Vale porque cada miembro libera lo suyo en su destructor.',
    },
  ],
  citas: [
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.20' },
    { recurso: '07-course-2026-stanford-cs106l-12', lugar: 'p. 43' },
  ],
});
