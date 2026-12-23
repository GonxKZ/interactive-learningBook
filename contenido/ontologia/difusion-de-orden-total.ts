import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'difusion-de-orden-total',
  nombre: 'difusión de orden total',
  ingles: 'total order broadcast',
  variantes: ['difusión atómica', 'atomic broadcast'],
  necesidad:
    'Varias copias de un dato aplican los mismos cambios en distinto orden y acaban siendo distintas.',
  definicion:
    'Reparto de mensajes a todo un grupo en el que todas las máquinas los entregan en el mismo orden.',
  frontera:
    'No dice cuál es ese orden. Nadie puede entregarse ni sus propios mensajes hasta saber dónde le tocan. Con una encargada o con marcas de Lamport se consigue, y se para si falla una máquina.',
  falsosAmigos: [
    {
      palabra: 'atomic broadcast',
      idioma: 'en',
      aclaracion:
        'Lo de atómico es porque se entrega a todos o a ninguno. No tiene que ver con las operaciones atómicas de un procesador.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj-de-lamport',
      vinculo: 'se-implementa-con',
      explicacion: 'Se entrega por la marca, cuando ya no puede llegar otra menor.',
    },
    {
      termino: 'difusion-causal',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella respeta lo que cada uno había visto y deja libre lo demás.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
      lugar: '§4.2, pp. 42-43, y §4.3, p. 46',
    },
  ],
});
