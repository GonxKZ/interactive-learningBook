import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arquitectura-harvard',
  nombre: 'arquitectura Harvard',
  ingles: 'Harvard architecture',
  variantes: ['Harvard architecture', 'máquina Harvard'],
  necesidad:
    'Con una sola memoria, mientras llega un dato no puede llegar la orden siguiente. Había que distinguir las máquinas que tienen un camino para cada cosa.',
  definicion:
    'Organización en la que las instrucciones y los datos están en memorias distintas, cada una con su propio camino hasta el procesador, y se pueden leer a la vez.',
  frontera:
    'Casi ningún procesador grande es Harvard del todo ni deja de serlo. Los actuales tienen cachés separadas para instrucciones y para datos, y detrás de ellas una sola memoria.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'programa-almacenado',
      vinculo: 'se-distingue-de',
      explicacion: 'En la máquina de 1945 las dos cosas compartían memoria.',
    },
    { termino: 'memoria', vinculo: 'se-implementa-con', explicacion: 'Usa dos.' },
  ],
  citas: [
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§9.2.1, p. 239, y recuadro de la p. 241' },
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§1.1' },
  ],
});
