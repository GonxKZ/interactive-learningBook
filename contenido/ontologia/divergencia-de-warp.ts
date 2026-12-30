import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'divergencia-de-warp',
  nombre: 'divergencia',
  ingles: 'warp divergence',
  variantes: ['divergencia de warp', 'warp divergence', 'branch divergence'],
  necesidad:
    'Un [[warp]] recibe una sola instrucción cada vez, y a veces sus hilos quieren instrucciones distintas.',
  definicion:
    'Situación en la que los hilos de un mismo warp siguen caminos distintos por el programa. El warp recorre los caminos uno detrás de otro, y en cada uno solo trabajan los hilos que lo han elegido.',
  frontera:
    'Solo se da dentro de un warp. Que dos warps vayan por ramas distintas no cuesta nada. Tampoco se da si el compilador ha quitado el salto y todos los hilos calculan las dos ramas.',
  falsosAmigos: [
    {
      palabra: 'divergencia',
      idioma: 'es',
      aclaracion: 'En análisis es que una serie no tenga límite. Aquí es que los caminos se separan.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mascara-de-activos',
      vinculo: 'se-implementa-con',
      explicacion: 'Apaga en cada rama los carriles que van por la otra.',
    },
    { termino: 'reconvergencia', vinculo: 'se-distingue-de', explicacion: 'Es el momento en que se acaba.' },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.1' }],
});
