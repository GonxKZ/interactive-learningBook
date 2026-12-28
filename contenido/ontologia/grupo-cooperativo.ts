import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grupo-cooperativo',
  nombre: 'grupo cooperativo',
  ingles: 'cooperative group',
  variantes: ['grupos cooperativos', 'cooperative groups', 'Cooperative Groups'],
  necesidad:
    'Una función que suma lo que traen unos hilos tiene que saber cuáles son y esperarlos. Con `__syncthreads()` dentro, vale solo para el bloque entero, y nada en su cabecera lo avisa.',
  definicion:
    'Objeto de CUDA que representa a un conjunto de hilos, como un bloque, los 32 de un warp o los que están activos en ese punto. Dice cuántos son, qué número tiene cada uno, y sabe esperarlos.',
  frontera:
    'No crea hilos ni los mueve. Los hilos ya estaban juntos, y el grupo solo permite nombrarlos. Una operación colectiva la tienen que hacer todos los del grupo.',
  falsosAmigos: [
    {
      palabra: 'grupo',
      idioma: 'es',
      aclaracion: 'No es un *work-group* de OpenCL, que es lo que CUDA llama bloque.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion:
        'La barrera espera siempre al bloque. El `sync()` de un grupo espera a los hilos de ese grupo.',
    },
    {
      termino: 'lanzamiento-cooperativo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Solo hace falta para el grupo de la rejilla entera. Los demás funcionan en un kernel corriente.',
    },
  ],
  citas: [
    { recurso: '17-2017-harris-cooperative-groups', lugar: '§Thread Groups' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.4' },
  ],
});
