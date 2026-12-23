import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pagina-fijada',
  nombre: 'página fijada',
  ingles: 'pinned page',
  variantes: ['pin', 'fijar una página'],
  necesidad:
    'Alguien está leyendo una fila en un marco. Si en ese momento se mete en él otra página, sigue leyendo sin saber que es otra cosa.',
  definicion:
    'Página que no se puede echar de su marco porque alguien la está usando. Se cuenta cuántos la usan, y solo puede irse cuando son cero.',
  frontera:
    'Fijarla impide que se vaya, y no que otro la lea o la cambie a la vez. De eso se ocupa un pestillo.',
  falsosAmigos: [
    {
      palabra: 'fijada',
      idioma: 'es',
      aclaracion:
        'En otros sitios se dice de la memoria que el sistema no puede llevarse al disco. Aquí la que manda es la base de datos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'buffer-pool', vinculo: 'presupone', explicacion: 'La cuenta se lleva en su tabla.' },
    {
      termino: 'pestillo',
      vinculo: 'se-distingue-de',
      explicacion: 'El pestillo decide quién la toca. Fijarla solo hace que siga ahí.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_06_bufferpool', lugar: 'p. 3' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§5.3, p. 75',
    },
  ],
});
