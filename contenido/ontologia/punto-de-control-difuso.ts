import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'punto-de-control-difuso',
  nombre: 'punto de control difuso',
  ingles: 'fuzzy checkpoint',
  variantes: ['punto de control', 'puntos de control', 'checkpoint'],
  necesidad: 'El registro crece sin parar, y leerlo entero después de un corte puede llevar horas.',
  definicion:
    'Apunte de qué transacciones están a medias y qué páginas tienen cambios que aún no han llegado al disco, hecho sin detener a nadie. Después de un corte se empieza a leer por ahí.',
  frontera:
    'No escribe las páginas, y por eso no acorta nada si nadie las va escribiendo por detrás. Tampoco es siempre el primer sitio que hay que leer, porque alguna página puede estar sucia desde antes.',
  falsosAmigos: [
    {
      palabra: 'punto de control',
      idioma: 'es',
      aclaracion:
        'En un juego o en un cálculo largo es una copia de todo, a la que se puede volver. Este son dos listas cortas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'parte-de',
      explicacion: 'Se escribe en el propio registro.',
    },
    {
      termino: 'numero-de-secuencia-del-registro',
      vinculo: 'presupone',
      explicacion: 'Las dos listas llevan números de secuencia.',
    },
  ],
  citas: [
    { recurso: '16_pap_1992_mohan_aries_wal_transaction_recovery', lugar: '§5.4, pp. 28-29' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§6.4, p. 91',
    },
  ],
});
