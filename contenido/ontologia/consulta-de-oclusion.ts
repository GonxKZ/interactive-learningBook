import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consulta-de-oclusion',
  nombre: 'consulta de oclusión',
  ingles: 'occlusion query',
  variantes: ['consultas de oclusión', 'occlusion query', 'occlusion queries'],
  necesidad:
    'Lo que está delante de la cámara y detrás de un edificio se dibuja entero para que luego no quede ni un píxel suyo.',
  definicion:
    'Pregunta que se le hace a la GPU, cuántos píxeles de lo que se dibuje entre dos órdenes pasarían la prueba de profundidad.',
  frontera:
    'La respuesta tarda, porque la GPU va retrasada. Y solo cuenta con lo que ya se haya dibujado antes de preguntar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'descarte-por-frustum',
      vinculo: 'se-distingue-de',
      explicacion: 'Ese lo decide la CPU con seis planos. Aquí decide la GPU, con lo que hay dibujado.',
    },
    {
      termino: 'llamada-de-dibujo',
      vinculo: 'presupone',
      explicacion: 'Para preguntar por una caja hay que dibujarla.',
    },
  ],
  citas: [
    { recurso: '15_lib_2004_nvidia_gpugems1_ch29_efficient_occlusion_culling', lugar: '§29.2' },
    { recurso: '15_lib_2005_nvidia_gpugems2_ch06_hardware_occlusion_queries', lugar: '§6.3' },
  ],
});
