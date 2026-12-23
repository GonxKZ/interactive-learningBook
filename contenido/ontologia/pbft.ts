import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pbft',
  nombre: 'PBFT',
  ingles: 'Practical Byzantine Fault Tolerance',
  variantes: [],
  necesidad:
    'Un servicio copiado en varias máquinas tiene que seguir dando respuestas buenas aunque alguien se haya hecho con una de ellas, en una red que no promete plazos.',
  definicion:
    'Algoritmo para que 3f + 1 réplicas apliquen las mismas órdenes en el mismo orden aunque f de ellas mientan. Una propone el número de cada orden, y las demás se lo cuentan todas a todas dos veces antes de hacerla.',
  frontera:
    'No se equivoca con ninguna red, y para avanzar necesita que los mensajes no tarden cada vez más. Tampoco protege de un error que esté en todas las réplicas ni guarda secretos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-de-estados-replicada',
      vinculo: 'se-implementa-con',
      explicacion: 'Las réplicas aplican la misma lista, y PBFT decide la lista.',
    },
    {
      termino: 'paxos',
      vinculo: 'alternativa-a',
      explicacion: 'Hace lo mismo con menos máquinas y menos mensajes, si nadie miente.',
    },
    {
      termino: 'imposibilidad-flp',
      vinculo: 'presupone',
      explicacion: 'Por ella, sin ningún plazo no puede prometer que acaba.',
    },
  ],
  citas: [
    { recurso: '16_pap_1999_castro_liskov_practical_byzantine_fault_tolerance_osdi', lugar: '§2-4, pp. 2-6' },
  ],
});
