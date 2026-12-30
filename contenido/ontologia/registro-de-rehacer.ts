import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-de-rehacer',
  nombre: 'registro de rehacer',
  ingles: 'redo log',
  variantes: ['redo', 'redo log', 'registros de rehacer'],
  necesidad: 'Una base de datos cambia las páginas en la memoria, y las escribe en el disco cuando puede.',
  definicion:
    'La parte del diario que dice cómo volver a hacer cada cambio. Con la página de antes y sus registros se obtiene la de después.',
  frontera:
    'Solo sirve hacia delante. Para quitar lo que hizo una transacción que no terminó hace falta apuntar también cómo deshacerlo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'parte-de',
      explicacion: 'Es lo que se escribe antes que la página.',
    },
  ],
  citas: [{ recurso: '16_pap_2017_verbitski_amazon_aurora_cloud_native_rdbms_sigmod', lugar: '§3.1, p. 3' }],
});
