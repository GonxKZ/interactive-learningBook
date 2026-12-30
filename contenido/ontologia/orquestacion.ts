import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orquestacion',
  nombre: 'orquestación',
  ingles: 'orchestration',
  variantes: ['orquestador'],
  necesidad: 'La saga tiene ocho pasos, y alguien pregunta en cuál se ha quedado el viaje de Ana.',
  definicion:
    'Manera de llevar una saga en la que un coordinador pide cada paso, guarda por dónde va y ordena las compensaciones.',
  frontera:
    'El coordinador puede apagarse, y sin él no avanza ninguna saga. Lo que ha apuntado le deja seguir al volver.',
  falsosAmigos: [
    {
      palabra: 'orquestación',
      idioma: 'es',
      aclaracion:
        'También se llama así a repartir contenedores entre máquinas, como hace Kubernetes, y es otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'coreografia', vinculo: 'alternativa-a', explicacion: 'En la otra no manda nadie.' },
    { termino: 'saga', vinculo: 'parte-de', explicacion: 'Es una de las dos maneras de coordinarla.' },
  ],
  citas: [{ recurso: '16_gui_2026_microsoft_cloud_pattern_saga', lugar: '«Orchestration»' }],
});
