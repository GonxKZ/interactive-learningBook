import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-aside',
  nombre: 'caché al lado',
  ingles: 'cache-aside',
  variantes: ['cache-aside', 'caché aparte', 'carga perezosa de la caché'],
  necesidad: 'Entre un programa y su base de datos se pone una caché que no sabe nada de la base.',
  definicion:
    'Manera de usarla en la que se ocupa de todo el programa. Mira en la caché, si no está lo pide a la base y lo deja guardado para el siguiente.',
  frontera:
    'Al escribir hay que quitar lo que hubiera guardado, y después de haber escrito en la base. Aun así, alguien que estuviera leyendo a la vez puede dejar dentro lo viejo, y por eso se le pone una caducidad.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'escritura-directa',
      vinculo: 'alternativa-a',
      explicacion:
        'Con escritura directa se escribe en la caché, y es ella la que escribe en la base antes de contestar.',
    },
  ],
  citas: [{ recurso: '16_gui_2026_donnemartin_system_design_primer', lugar: '«Cache-aside»' }],
});
