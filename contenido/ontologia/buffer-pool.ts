import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'buffer-pool',
  nombre: 'buffer pool',
  ingles: 'buffer pool',
  variantes: ['reserva de marcos', 'caché de páginas de la base de datos'],
  necesidad: 'Para usar una página hay que tenerla en la memoria, y en la memoria no caben todas.',
  definicion:
    'La zona de memoria donde una base de datos tiene las páginas que está usando o que ha usado hace poco. Son marcos del tamaño de una página, con una tabla que dice en cuál está cada una.',
  frontera:
    'Hace casi lo mismo que la caché de archivos del sistema, y por encima de ella. Quien no quiere tener dos copias de cada página pide al sistema que no guarde la suya.',
  falsosAmigos: [
    {
      palabra: 'buffer',
      idioma: 'en',
      aclaracion:
        'En casi todos los demás sitios es un trozo de memoria de paso, donde algo espera a que lo recojan. Aquí las páginas se quedan por si hacen falta otra vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache-de-paginas',
      vinculo: 'alternativa-a',
      explicacion:
        'Es la que lleva el sistema. No sabe qué página hay que escribir antes ni cuál está a medias.',
    },
    {
      termino: 'marco-de-pagina',
      vinculo: 'se-distingue-de',
      explicacion:
        'El marco de página es un trozo de la memoria física, y lo reparte el sistema. Los de aquí los reparte la base de datos.',
    },
    {
      termino: 'politica-de-reemplazo',
      vinculo: 'presupone',
      explicacion: 'Cuando están todos ocupados hay que elegir cuál se vacía.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_06_bufferpool', lugar: 'pp. 1-3' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§5.3, pp. 74-75',
    },
  ],
});
