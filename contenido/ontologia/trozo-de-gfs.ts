import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'trozo-de-gfs',
  nombre: 'trozo de GFS',
  ingles: 'chunk',
  variantes: ['trozos', 'chunks'],
  necesidad:
    'Un archivo de varios gigabytes no se puede guardar ni copiar de una pieza, y apuntar por separado dónde está cada bloque de un disco sería demasiado.',
  definicion:
    'Cada una de las partes de 64 MB en las que se divide un archivo de GFS. Tiene un número propio y se guarda en varias máquinas, tres si no se pide otra cosa.',
  frontera:
    'El último de un archivo casi nunca está lleno, y solo ocupa lo que tiene. Dos copias del mismo trozo pueden no ser iguales byte a byte.',
  falsosAmigos: [
    {
      palabra: 'bloque',
      idioma: 'es',
      aclaracion:
        'Los discos y los sistemas de archivos llaman bloque a unos pocos KB. Dentro de cada trozo hay además bloques de 64 KB para las sumas de comprobación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'particion-horizontal',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una partición se elige por la clave de cada fila. Un trozo son los 64 MB que toquen, sin mirar qué hay dentro.',
    },
  ],
  citas: [
    { recurso: '16_pap_2003_ghemawat_gobioff_leung_google_file_system_sosp', lugar: '§2.3 y §2.5, pp. 2-3' },
  ],
});
