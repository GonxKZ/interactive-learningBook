import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consenso',
  nombre: 'consenso',
  ingles: 'consensus',
  variantes: ['problema del consenso'],
  necesidad:
    'Varias máquinas tienen que elegir lo mismo, quién manda o qué orden va primero, aunque alguna se caiga a mitad.',
  definicion:
    'Problema en el que cada máquina propone un valor y todas las que siguen vivas tienen que acabar decidiendo el mismo, que tiene que ser uno de los propuestos.',
  frontera:
    'No busca el mejor valor ni el de la mayoría. Vale cualquiera de los propuestos si es el mismo para todas. Y lo decidido no se cambia.',
  falsosAmigos: [
    {
      palabra: 'consenso',
      idioma: 'es',
      aclaracion:
        'Entre personas es que todos estén de acuerdo con algo. Aquí nadie tiene opinión, y una máquina acepta sin más un valor que no era el suyo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'imposibilidad-flp',
      vinculo: 'se-distingue-de',
      explicacion: 'Dice en qué condiciones no se puede garantizar que acabe.',
    },
    {
      termino: 'difusion-de-orden-total',
      vinculo: 'se-implementa-con',
      explicacion:
        'Con una difusión que entregue a todas en el mismo orden, basta con decidir lo primero que llegue.',
    },
  ],
  citas: [{ recurso: '16_pap_1985_fischer_lynch_paterson_impossibility_consensus_flp', lugar: 'pp. 2-4' }],
});
