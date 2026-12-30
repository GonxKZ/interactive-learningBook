import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'represtamo',
  nombre: 'represtamo',
  ingles: 'reborrow',
  variantes: ['represtamos', 'reborrow', 'reborrows', 'volver a prestar'],
  necesidad:
    'Una referencia `&mut` no se puede copiar, porque habría dos. Si al pasarla a una función se entregara, solo serviría para una llamada.',
  definicion:
    'Un [[prestamo]] hecho a partir de una referencia, que se escribe `&mut *r`. Mientras dura, la primera no se puede usar, y al acabar vuelve a servir. El compilador lo pone solo cuando se pasa una `&mut` donde se espera otra `&mut`.',
  frontera:
    'La referencia de partida no se mueve. En `let otra = una;`, sin decir el tipo, sí se mueve, y `una` deja de servir.',
  falsosAmigos: [
    {
      palabra: 'desreferenciar',
      idioma: 'es',
      aclaracion:
        'En `&mut *r` no se lee ni se copia el valor. El asterisco dice de qué sitio se habla, y el `&mut` pide su dirección.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Un puntero se copia, y los dos sirven a la vez.' },
    cpp: { noExiste: 'Una referencia se pasa a otra función sin que la primera deje de servir.' },
    java: { noExiste: 'Las referencias se copian.' },
    python: { noExiste: 'Los nombres se asignan, y los dos llevan al mismo objeto.' },
    rust: {
      como: 'Ocurre en casi todas las llamadas que reciben una `&mut`, sin que se vea.',
      codigo: 'let otra = &mut *una;\notra.push(10);\nuna.push(11); // otra ya no se usa',
    },
    cuda: { noExiste: 'Un puntero se copia, y los dos sirven a la vez.' },
  },
  vecinos: [
    { termino: 'prestamo', vinculo: 'es-un', explicacion: 'Es prestar lo que uno mismo tiene prestado.' },
    {
      termino: 'movimiento-destructivo',
      vinculo: 'se-distingue-de',
      explicacion: 'Al mover una referencia, la variable de antes no se recupera.',
    },
  ],
  citas: [{ recurso: '10-2017-rfc-2094-nll', lugar: '«Reborrow constraints»' }],
});
