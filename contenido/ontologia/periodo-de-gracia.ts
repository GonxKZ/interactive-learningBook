import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'periodo-de-gracia',
  nombre: 'periodo de gracia',
  ingles: 'grace period',
  variantes: ['periodos de gracia', 'grace period', 'grace periods'],
  necesidad:
    'Quien retira algo no sabe quién lo está mirando. Puede esperar a que terminen todos los que estaban leyendo, sin preguntarles qué leían, y hace falta un nombre para esa espera.',
  definicion:
    'Rato en el que cada [[hilo|hilo]] ha pasado por lo menos una vez por un [[estado-de-reposo|estado de reposo]]. Lo que se retiró antes de que empezara se puede liberar cuando acaba.',
  frontera:
    'No hace falta un instante en el que no lea nadie. Las lecturas que empiezan con el periodo abierto no lo alargan, y por eso se acaba aunque no paren de llegar. Si una de las que había no termina nunca, el periodo tampoco.',
  falsosAmigos: [
    {
      palabra: 'periodo de gracia',
      idioma: 'es',
      aclaracion:
        'En un recibo es un plazo fijo que te dan de más para pagar. Este no tiene plazo, y dura lo que tarden en salir los que estaban.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estado-de-reposo',
      vinculo: 'presupone',
      explicacion: 'Se cuentan los hilos que han pasado por él.',
    },
    {
      termino: 'rcu',
      vinculo: 'parte-de',
      explicacion: 'Separa la eliminación, que es quitar los punteros a lo viejo, de la liberación.',
    },
    {
      termino: 'puntero-de-peligro',
      vinculo: 'alternativa-a',
      explicacion: 'Con ellos se espera solo a quien tiene anunciado justo ese objeto.',
    },
  ],
  citas: [{ recurso: 'desnoyers-mckenney-2012-urcu', lugar: '§II-A, p. 2' }],
});
