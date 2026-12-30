import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'confirmacion-en-grupo',
  nombre: 'confirmación en grupo',
  ingles: 'group commit',
  variantes: ['group commit'],
  necesidad:
    'Cada transacción que confirma espera a que el disco termine de guardar, y si van de una en una el disco no puede con todas.',
  definicion:
    'Juntar los apuntes de varias transacciones y guardarlos con una sola sincronización, que las confirma a todas.',
  frontera:
    'Ninguna confirma antes de estar en el disco, así que no se pierde nada. Si además se espera a propósito a que lleguen más, cada una tarda un poco más. Con poca carga no hay a quién juntar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'presupone',
      explicacion: 'Lo que se comparte es la espera a que el registro llegue al disco.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_20_database_logging_recovery_notes', lugar: '§5, p. 5' },
    { recurso: '16_lib_2011_aosa_v1_bdb', lugar: '§4.8' },
  ],
});
