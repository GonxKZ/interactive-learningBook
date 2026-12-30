import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'malla-progresiva',
  nombre: 'malla progresiva',
  ingles: 'progressive mesh',
  variantes: ['mallas progresivas', 'progressive mesh', 'progressive meshes'],
  necesidad: 'Guardar cinco versiones de una malla ocupa más, y al pasar de una a otra se ve un salto.',
  definicion:
    'Una versión muy basta de una malla y la lista de los vértices que hay que ir partiendo en dos para llegar a la buena, sin perder nada.',
  frontera:
    'Refina en un orden fijo, que se decidió al construirla. Aplicar las divisiones una a una es trabajo para la CPU.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'nivel-de-detalle',
      vinculo: 'presupone',
      explicacion: 'Da todos los niveles que hay entre la versión basta y la buena.',
    },
  ],
  citas: [{ recurso: '15_pap_1996_hoppe_progressive_meshes_siggraph', lugar: '§3, p. 2' }],
});
