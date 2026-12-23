import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'coreografia',
  nombre: 'coreografía',
  ingles: 'choreography',
  variantes: [],
  necesidad: 'Hay tres servicios y tres pasos. Poner un cuarto que dé las órdenes parece demasiado.',
  definicion:
    'Manera de llevar una saga en la que nadie manda. Cada servicio publica lo que ha hecho, y el siguiente actúa al enterarse.',
  frontera: 'Ahorra mensajes. Para saber cuáles son los pasos hay que leer el código de todos los servicios.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'orquestacion',
      vinculo: 'alternativa-a',
      explicacion: 'En la otra hay un coordinador que pide cada paso.',
    },
    { termino: 'saga', vinculo: 'parte-de', explicacion: 'Es una de las dos maneras de coordinarla.' },
  ],
  citas: [{ recurso: '16_gui_2026_microsoft_cloud_pattern_saga', lugar: '«Choreography»' }],
});
