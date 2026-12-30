import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arranque-en-caliente',
  nombre: 'arranque en caliente',
  ingles: 'warm starting',
  variantes: ['arrancar en caliente', 'warm start', 'contact caching'],
  necesidad:
    'En una pila quieta, los golpes de este paso son los del anterior, y calcularlos otra vez desde cero gasta todas las vueltas en llegar al mismo sitio.',
  definicion:
    'Empezar a resolver los contactos de un paso con los golpes que salieron en el anterior. Las vueltas que hacen falta se reparten entre muchos pasos.',
  frontera:
    'Hace falta reconocer cuál de los contactos de ahora es cada uno de los de antes. Si la carga cambia de golpe, lo guardado estorba y puede hacer saltar los cuerpos.',
  falsosAmigos: [
    {
      palabra: 'warm start',
      idioma: 'en',
      aclaracion:
        'Con los programas quiere decir arrancar cuando los archivos ya están en la caché. La idea de aprovechar lo de antes es la misma, y lo que se aprovecha es otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'impulso-secuencial',
      vinculo: 'presupone',
      explicacion: 'Hace falta haber guardado la suma de los golpes de cada contacto.',
    },
  ],
  citas: [
    { recurso: '15_pap_2005_catto_iterative_dynamics_temporal_coherence_gdc', lugar: '§8' },
    { recurso: '15_pap_2014_catto_understanding_constraints_gdc', lugar: 'pp. 33–35' },
  ],
});
