import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desnormalizacion',
  nombre: 'desnormalización',
  ingles: 'denormalization',
  variantes: ['desnormalizar'],
  necesidad:
    'Para enseñar una página hay que juntar tres tablas, y esa página la piden mil veces por cada vez que cambia algo.',
  definicion:
    'Guardar el mismo dato en más de un sitio para no tener que juntarlo al leer. Las lecturas son una fila, y las escrituras tienen que acordarse de todas las copias.',
  frontera:
    'Lo que se repite se puede quedar desparejado. Si se escribe mucho acaba siendo más lento que tener cada cosa en su sitio.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '16_gui_2026_donnemartin_system_design_primer', lugar: '«Denormalization»' }],
});
