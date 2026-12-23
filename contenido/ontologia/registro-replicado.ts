import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-replicado',
  nombre: 'registro replicado',
  ingles: 'replicated log',
  variantes: ['registros replicados', 'log replicado', 'replicated logs'],
  necesidad:
    'Varias copias de un servicio acaban iguales si aplican las mismas órdenes en el mismo orden. Hay que guardar ese orden en todas, y arreglarlo en la que se quedó atrás.',
  definicion:
    'Lista numerada de órdenes de la que cada máquina tiene su copia. En Raft la escribe el líder, y cada entrada lleva la orden y el mandato en el que se apuntó.',
  frontera:
    'Que una entrada esté en el registro no quiere decir que valga. Hasta que se confirma puede desaparecer, y solo se aplican las confirmadas.',
  falsosAmigos: [
    {
      palabra: 'registro',
      idioma: 'es',
      aclaracion:
        'También se llama así a la memoria que hay dentro del procesador, y al archivo donde un programa va escribiendo lo que le pasa. Este último se parece en que solo se añade por el final.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mandato',
      vinculo: 'presupone',
      explicacion: 'Con el mandato y la posición se sabe si dos entradas son la misma.',
    },
  ],
  citas: [{ recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§5.3, pp. 6-8' }],
});
