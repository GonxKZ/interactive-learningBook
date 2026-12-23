import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'problema-c10k',
  nombre: 'problema C10K',
  ingles: 'C10K problem',
  variantes: ['C10K'],
  necesidad:
    'Hacia 1999 una máquina barata tenía procesador, memoria y red para diez mil clientes, y casi ningún servidor llegaba. Hacía falta un nombre para un límite que ya no estaba en la máquina.',
  definicion:
    'Conseguir que un solo servidor atienda a diez mil clientes conectados a la vez. El nombre es de Dan Kegel. El obstáculo estaba en cómo se repartía el trabajo, sobre todo en dedicar a cada cliente un proceso o un hilo con su pila.',
  frontera:
    'Son clientes conectados a la vez, y la mayoría callados. Diez mil peticiones por segundo es otra cuenta y puede hacerlas un solo cliente.',
  falsosAmigos: [
    {
      palabra: 'concurrencia',
      idioma: 'es',
      aclaracion:
        'Tener diez mil conexiones abiertas no exige hacer diez mil cosas en el mismo instante. Un solo hilo puede tenerlas todas a medias.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'aviso-de-disponibilidad',
      vinculo: 'presupone',
      explicacion:
        'La salida más usada es un hilo que atiende a muchos y pregunta al núcleo quién tiene algo que decir.',
    },
  ],
  citas: [{ recurso: '16_gui_1999_kegel_the_c10k_problem', lugar: '«The C10K problem»' }],
});
