import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puerto-de-ejecucion',
  nombre: 'puerto de ejecución',
  ingles: 'execution port',
  variantes: ['execution port', 'puertos', 'tubo', 'pipe'],
  necesidad:
    'Para saber cuántas instrucciones de una clase caben en un ciclo no basta con contar unidades. Hay que saber por dónde les llega el trabajo.',
  definicion:
    'Salida de un planificador hacia las unidades de ejecución. Por cada una pasa una [[microoperacion|microoperación]] por ciclo como mucho.',
  frontera:
    'Detrás de un mismo puerto puede haber varias unidades, y entonces compiten por él aunque hagan cosas distintas. AMD los llama *pipes* e Intel, *ports*. Cuántos hay y qué hay en cada uno cambia de un procesador a otro.',
  falsosAmigos: [
    {
      palabra: 'puerto',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con los puertos de red ni con los puertos de entrada y salida, que son números con los que un programa se dirige a otro programa o a un aparato.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'caudal',
      vinculo: 'se-distingue-de',
      explicacion:
        'El caudal se mide para una clase de instrucción, y no puede pasar del número de puertos por los que puede salir.',
    },
    { termino: 'microoperacion', vinculo: 'presupone', explicacion: 'Es lo que pasa por él.' },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.10.1 y §2.10.2, pág. 33' },
    { recurso: 'travisdowns-2019-speed-limits', lugar: '«Port/Execution Unit Limits»' },
  ],
});
