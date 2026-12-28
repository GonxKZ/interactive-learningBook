import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sidecar',
  nombre: 'sidecar',
  ingles: 'sidecar',
  variantes: ['sidecars', 'sidecar pattern'],
  necesidad:
    'Hay tareas que necesitan todas las aplicaciones, como mandar sus registros, y cada una está escrita en un lenguaje.',
  definicion:
    'Proceso o contenedor que se pone al lado de cada copia de una aplicación, arranca y termina con ella y le hace una tarea secundaria.',
  frontera:
    'Hay uno por copia, así que con muchas copias pequeñas puede gastar más que ellas. Hablar con él cruza una frontera de proceso cada vez.',
  falsosAmigos: [
    {
      palabra: 'demonio',
      idioma: 'es',
      aclaracion: 'Un demonio suele ser uno para toda la máquina, y sigue ahí cuando la aplicación termina.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'microservicio',
      vinculo: 'se-distingue-de',
      explicacion: 'Un servicio tiene su propia vida, y lo pueden usar muchos.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2026_microsoft_cloud_pattern_sidecar',
      lugar: '«Solution» y «When to use this pattern»',
    },
  ],
});
