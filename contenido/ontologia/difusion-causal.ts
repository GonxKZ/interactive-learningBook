import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'difusion-causal',
  nombre: 'difusión causal',
  ingles: 'causal broadcast',
  variantes: ['orden causal'],
  necesidad:
    'Alguien lee una respuesta antes de que le llegue la pregunta, porque los dos mensajes han venido por caminos distintos.',
  definicion:
    'Reparto de mensajes a todo un grupo en el que nadie entrega uno sin haber entregado los que su autor había visto antes de mandarlo.',
  frontera:
    'Los mensajes concurrentes se pueden entregar en cualquier orden, y distinto en cada máquina. Lo que se retrasa es la entrega, el mensaje puede haber llegado ya.',
  falsosAmigos: [
    {
      palabra: 'causal',
      idioma: 'es',
      aclaracion: 'No dice que un mensaje sea la causa de otro. Dice que pudo influir en él.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj-vectorial',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada mensaje lleva cuántos de cada uno se habían entregado.',
    },
    {
      termino: 'difusion-de-orden-total',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí todos ven el mismo orden, también el de los concurrentes.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
      lugar: '§4.2, pp. 41-42, y §4.3, p. 46',
    },
  ],
});
