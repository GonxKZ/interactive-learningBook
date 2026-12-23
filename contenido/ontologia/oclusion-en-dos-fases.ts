import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'oclusion-en-dos-fases',
  nombre: 'oclusión en dos fases',
  ingles: 'two-pass occlusion culling',
  variantes: [
    'two-phase occlusion culling',
    'two-pass occlusion culling',
    'descarte por oclusión en dos fases',
  ],
  necesidad:
    'Para saber qué tapa a qué hace falta la profundidad de este fotograma, y para tenerla hay que haber dibujado ya.',
  definicion:
    'Se dibuja primero lo que no estaba tapado en el fotograma anterior, con eso se levanta la [[piramide-de-profundidad|pirámide]] de este, y se vuelve a probar solo lo que se había dejado fuera.',
  frontera:
    'La imagen sale bien aunque la suposición falle. Lo que se pierde es tiempo. En un cambio de plano, lo de ayer no sirve de nada y la primera fase dibuja casi todo lo que cae en la pantalla.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'piramide-de-profundidad',
      vinculo: 'presupone',
      explicacion: 'Se usan dos, la que quedó de ayer y la que se levanta entre las dos fases.',
    },
    {
      termino: 'consulta-de-oclusion',
      vinculo: 'alternativa-a',
      explicacion:
        'Con las consultas también se aprovecha lo que se vio ayer, pero las respuestas viajan hasta la CPU.',
    },
  ],
  citas: [
    { recurso: '15_pap_2015_haar_aaltonen_gpu_driven_rendering_pipelines', lugar: 'pp. 51–54' },
    { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 19 y 75' },
  ],
});
