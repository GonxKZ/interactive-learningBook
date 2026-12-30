import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'descarte-por-frustum',
  nombre: 'descarte por frustum',
  ingles: 'frustum culling',
  variantes: ['descartar por frustum', 'frustum culling'],
  necesidad:
    'La mayor parte de una escena grande queda detrás de la cámara o a los lados, y la GPU no lo sabe hasta que ha movido cada vértice.',
  definicion:
    'Dejar de mandar los objetos cuya caja o esfera queda entera al otro lado de alguno de los seis planos que encierran lo que ve la cámara.',
  frontera:
    'Nunca quita algo que se vea. Puede dejar pasar cajas que no se ven, y no sabe nada de lo que está tapado.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'llamada-de-dibujo',
      vinculo: 'presupone',
      explicacion: 'Lo que se ahorra son las órdenes de lo que queda fuera.',
    },
  ],
  citas: [{ recurso: '15_lib_2004_nvidia_gpugems1_ch29_efficient_occlusion_culling', lugar: '§29.6.4' }],
});
