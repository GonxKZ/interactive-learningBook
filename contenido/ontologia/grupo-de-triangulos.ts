import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grupo-de-triangulos',
  nombre: 'grupo de triángulos',
  ingles: 'triangle cluster',
  variantes: ['grupos de triángulos', 'cluster', 'mesh cluster', 'meshlet'],
  necesidad:
    'De un edificio que asoma por una esquina se ve una fachada, y con la malla entera hay que tratar las cuatro.',
  definicion:
    'Trozo de una malla con unos pocos triángulos vecinos, hasta un máximo que es el mismo para todos, y con su propia caja para poder descartarlo.',
  frontera:
    'Los que no se llenan se completan con triángulos vacíos, y esos también se procesan. Muy pequeños son muchas cajas que probar, y muy grandes asoman por algún lado casi siempre.',
  falsosAmigos: [
    {
      palabra: 'cluster',
      idioma: 'en',
      aclaracion:
        'También se llama así a un conjunto de máquinas y, en el sombreado por clústeres, a un trozo del espacio que ve la cámara.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dibujo-indirecto',
      vinculo: 'presupone',
      explicacion: 'Como todos miden lo mismo, los que quedan se dibujan de una vez.',
    },
    {
      termino: 'descarte-por-frustum',
      vinculo: 'presupone',
      explicacion: 'Se hace con cada caja, y ya no con la del objeto.',
    },
  ],
  citas: [
    { recurso: '15_pap_2015_haar_aaltonen_gpu_driven_rendering_pipelines', lugar: 'pp. 10 y 12' },
    { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 16 y 45' },
  ],
});
