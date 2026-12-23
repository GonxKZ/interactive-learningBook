import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'control-optimista',
  nombre: 'control de concurrencia optimista',
  ingles: 'optimistic concurrency control (OCC)',
  variantes: ['control optimista', 'OCC'],
  necesidad:
    'Coger cerrojos cuesta aunque nadie los dispute, y hay muchas cargas en las que dos transacciones casi nunca tocan lo mismo.',
  definicion:
    'Manera de aislar transacciones en la que cada una trabaja con sus propias copias sin esperar a nadie y, al ir a confirmar, comprueba si lo que ha leído ha cambiado. Si ha cambiado, se tira todo y se empieza otra vez.',
  frontera:
    'Con muchos choques sale peor que esperar, porque el trabajo que se tira ya estaba hecho. Y la comprobación y la copia final tienen que ocurrir como si fueran un solo paso.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloqueo-en-dos-fases',
      vinculo: 'alternativa-a',
      explicacion: 'Aquel impide el choque antes de que ocurra, haciendo esperar.',
    },
    {
      termino: 'aislamiento-por-instantanea',
      vinculo: 'se-distingue-de',
      explicacion: 'También trabaja aparte, pero al final solo compara lo que se ha escrito.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_18_timestampordering', lugar: '§2, pp. 1-2' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§6.2, p. 81',
    },
  ],
});
