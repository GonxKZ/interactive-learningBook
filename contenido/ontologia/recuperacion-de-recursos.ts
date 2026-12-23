import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recuperacion-de-recursos',
  nombre: 'recuperación de recursos',
  ingles: 'resource reclamation',
  variantes: ['recuperar lo reservado', 'recursos recuperados'],
  necesidad: 'Los programas piden para el peor momento del día y casi siempre gastan bastante menos.',
  definicion:
    'Calcular lo que cada tarea va a gastar de verdad, con un margen, y dejar que lo que sobra hasta lo que pidió lo usen otras que se puedan parar.',
  frontera:
    'Lo que se recupera no se les cuenta a las tareas de producción cuando se busca sitio para ellas. Si la cuenta sale mal, las que se frenan o se paran son las otras.',
  falsosAmigos: [
    {
      palabra: 'recolección de basura',
      idioma: 'es',
      aclaracion:
        'Con ella se libera memoria que nadie va a usar. Esto es prestar algo que su dueño puede volver a necesitar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'celda-de-borg',
      vinculo: 'parte-de',
      explicacion:
        'Lo calcula el Borgmaster cada pocos segundos, con lo que le cuentan las máquinas de la celda.',
    },
  ],
  citas: [{ recurso: '16_pap_2015_verma_borg_cluster_management_google_eurosys', lugar: 'p. 10' }],
});
