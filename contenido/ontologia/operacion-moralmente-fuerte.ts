import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operacion-moralmente-fuerte',
  nombre: 'operaciones moralmente fuertes',
  ingles: 'morally strong operations',
  variantes: ['moralmente fuerte', 'moralmente fuertes', 'morally strong'],
  necesidad:
    'Un atómico de ámbito de bloque es fuerte para los hilos de su bloque y no lo es para los demás. Hace falta una palabra que hable de los dos accesos a la vez.',
  definicion:
    'Dos accesos lo son entre sí cuando los hace el mismo hilo, o cuando los dos son fuertes y el [[ambito-de-hilos|ámbito]] de cada uno alcanza al otro. Además tienen que ir por el mismo proxy y caer exactamente en los mismos bytes.',
  frontera:
    'Es una propiedad de la pareja, y no de una instrucción. Que lo sean no los ordena. Solo hace que el modelo les prometa algo, como que dos lecturas seguidas no vean lo nuevo y después lo viejo.',
  falsosAmigos: [
    {
      palabra: 'morally',
      idioma: 'en',
      aclaracion:
        'No habla de moral. En inglés se usa para decir que algo es lo que cuenta a todos los efectos, aunque no lo sea al pie de la letra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ambito-de-hilos',
      vinculo: 'presupone',
      explicacion: 'Para saber si lo son hay que mirar el ámbito de las dos.',
    },
    {
      termino: 'carrera-de-datos',
      vinculo: 'se-distingue-de',
      explicacion:
        'Si dos accesos chocan, no están ordenados y tampoco son moralmente fuertes, para PTX hay una carrera.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§8.7' },
    { recurso: '17-2019-lustig-formal-analysis-ptx-memory-model-asplos', lugar: '§3.3' },
  ],
});
