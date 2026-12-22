import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-residente',
  nombre: 'memoria residente',
  ingles: 'resident set',
  variantes: ['memoria residente', 'conjunto residente', 'resident set size', 'resident set', 'RSS', 'VmRSS'],
  necesidad:
    'Un proceso puede tener un terabyte de direcciones y unos pocos kibibytes de memoria. Hace falta un nombre para lo que ocupa de verdad en este momento.',
  definicion:
    'Las [[pagina|páginas]] de un [[proceso]] que tienen ahora un [[marco-de-pagina|marco]] en la RAM. Linux la da en `VmRSS`, y las herramientas la llaman RSS.',
  frontera:
    'Cuenta también los marcos que se comparten, así que la suma de la de todos los procesos puede pasar de la RAM que hay. No incluye las tablas de páginas ni la página de ceros. Y baja sola cuando el sistema se lleva páginas a otra parte.',
  falsosAmigos: [
    {
      palabra: 'working set',
      idioma: 'en',
      aclaracion:
        'El conjunto de trabajo son las páginas que un programa necesita durante un rato para ir bien. Puede ser menor que lo residente, si hay páginas que ya no usa, o mayor, si no le caben.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-comprometida',
      vinculo: 'se-distingue-de',
      explicacion: 'Escribir en una página ya concedida sube la residente y no cambia la comprometida.',
    },
    {
      termino: 'espacio-de-direcciones',
      vinculo: 'se-distingue-de',
      explicacion: 'El espacio son las direcciones. Casi ninguna tiene un marco detrás.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-man-man5_proc_pid_status', lugar: 'VmRSS' },
    { recurso: '03-guia_curso-2009-duarte-kernel-mm', lugar: 'primer párrafo' },
  ],
});
