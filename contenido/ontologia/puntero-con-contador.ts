import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-con-contador',
  nombre: 'puntero con contador',
  ingles: 'counted pointer',
  variantes: ['punteros con contador', 'puntero etiquetado', 'counted pointer'],
  necesidad:
    'Un comparar e intercambiar mira si el puntero es el de antes. Si ha cambiado y ha vuelto, contesta que sí, y la estructura de detrás puede ser otra.',
  definicion:
    'Un puntero guardado junto a un número que sube cada vez que cambia, los dos en una sola palabra que se compara y se cambia entera.',
  frontera:
    'El número da la vuelta. Cuantos menos bits tenga, menos cambios hacen falta para que coincida. Y solo sirve si la memoria de los nodos no se devuelve, porque hay que poder leerlos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'problema-aba', vinculo: 'alternativa-a', explicacion: 'Es la manera más usada de evitarlo.' },
    {
      termino: 'palabra',
      vinculo: 'presupone',
      explicacion: 'Los dos tienen que caber en lo que la máquina cambia de una vez.',
    },
  ],
  citas: [
    { recurso: 'michael-scott-1996-queues', lugar: 'p. 2' },
    { recurso: 'mit-6172-2018-lec17', lugar: 'diap. 56' },
  ],
});
