import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'gpgpu',
  nombre: 'GPGPU',
  ingles: 'general-purpose computing on GPUs',
  variantes: ['cálculo general en GPU'],
  necesidad:
    'Hacia 2003 las tarjetas gráficas calculaban más deprisa que las CPU en muchos trabajos, y solo sabían dibujar.',
  definicion:
    'Usar una GPU para cálculos que no son de gráficos. Al principio había que disfrazarlos de dibujo, con las listas en texturas y el cuerpo del bucle en un programa que colorea puntos.',
  frontera:
    'La palabra se usa poco desde que hay lenguajes para programar una GPU sin dibujar. Lo que se hace en CUDA es esto mismo, y nadie lo llama ya así.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'simt',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquel cálculo se escribía punto por punto, sin hilos que se pudieran hablar. SIMT es cómo se programa una GPU ahora.',
    },
  ],
  citas: [
    { recurso: '17-2005-harris-mapping-concepts-gpus-gpugems2', lugar: '§31.1 a §31.3' },
    { recurso: '17-2009-nvidia-fermi-gf100-whitepaper', lugar: 'pág. 3' },
  ],
});
