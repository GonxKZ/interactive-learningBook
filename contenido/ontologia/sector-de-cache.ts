import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sector-de-cache',
  nombre: 'sector',
  ingles: 'sector',
  variantes: ['sectores', 'sector de caché', 'transacción de 32 bytes'],
  necesidad:
    'Una línea de 128 bytes ahorra etiquetas, pero traerla entera por un solo `float` sería tirar casi todo el viaje. Hace falta poder traer solo un trozo.',
  definicion:
    'Trozo de 32 bytes que empieza en una dirección múltiplo de 32. Es lo mínimo que la GPU trae de la memoria global, y cuatro seguidos forman una línea de caché.',
  frontera:
    'La línea dice de qué dirección es cada trozo de la caché, y el sector dice cuánto se trae. Una línea puede estar en la caché con uno solo de sus cuatro sectores lleno.',
  falsosAmigos: [
    {
      palabra: 'sector',
      idioma: 'es',
      aclaracion: 'En un disco también es lo mínimo que se lee, y allí son 512 o 4096 bytes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'linea-de-cache',
      vinculo: 'parte-de',
      explicacion: 'En las GPU de NVIDIA la línea mide 128 bytes y tiene cuatro sectores.',
    },
    {
      termino: 'acceso-agrupado',
      vinculo: 'presupone',
      explicacion: 'Los accesos se agrupan bien cuando varios carriles caen en el mismo sector.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-nsight-kernel-profiling-guide', lugar: 'pág. 31' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.4.1' },
  ],
});
