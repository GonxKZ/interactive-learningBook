import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'identificador-de-registro',
  nombre: 'identificador de registro',
  ingles: 'record id, tuple id',
  variantes: ['RID', 'TID'],
  necesidad:
    'Un índice tiene que decir dónde está cada fila, y las filas se mueven dentro de su página cada vez que se junta el sitio libre.',
  definicion:
    'Número de página y número de ranura de una fila. Con el primero se sabe qué hay que leer, y con el segundo, cuál de las filas de esa página es.',
  frontera:
    'No es la clave de la fila ni significa nada para el programa. Si la fila se va a otra página, cambia. Hay bases de datos que no lo usan y guardan en el índice la clave de la tabla.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pagina-con-ranuras',
      vinculo: 'presupone',
      explicacion: 'La ranura es lo que permite mover la fila sin cambiarle el identificador.',
    },
    {
      termino: 'puntero',
      vinculo: 'se-distingue-de',
      explicacion:
        'El puntero vale mientras lo que señala siga en su sitio de la memoria. El identificador vale aunque la página se vaya al disco y vuelva a otro marco.',
    },
  ],
  citas: [{ recurso: '16_gui_2024_cmu_15445_03_database_storage_notes', lugar: 'p. 4' }],
});
