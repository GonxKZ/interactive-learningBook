import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tuberias-y-filtros',
  nombre: 'tuberías y filtros',
  ingles: 'pipes and filters',
  variantes: ['pipes and filters', 'tubería y filtros'],
  necesidad:
    'Hay muchos programas pequeños que hacen bien una cosa, y se quieren combinar de maneras que nadie previó al escribirlos.',
  definicion:
    'Estilo en el que cada componente lee una entrada y escribe una salida, sin compartir nada con los demás ni saber quién hay al otro lado.',
  frontera:
    'Si los filtros se pasan texto, cada uno tiene que leerlo y volver a escribirlo, y eso puede costar cientos de veces más que el trabajo. Para algo interactivo sirve mal.',
  falsosAmigos: [
    {
      palabra: 'segmentación del procesador',
      idioma: 'es',
      aclaracion:
        'También se llama *pipeline* en inglés, y ahí las etapas son partes de una misma instrucción.',
    },
  ],
  lenguajes: {
    c: { como: 'Con `pipe`, `fork` y `dup2`, o con `popen`.', codigo: 'popen("sort", "w")' },
    cpp: {
      como: 'Dentro de un programa, las vistas de `std::ranges` se encadenan igual y no copian nada.',
      codigo: 'v | std::views::filter(f) | std::views::transform(g)',
    },
    java: { como: 'Los *streams*, dentro del programa.', codigo: 'lista.stream().filter(f).map(g)' },
    python: { como: 'Con generadores que leen de otro generador.', codigo: 'mide(gira(genera()))' },
    rust: { como: 'Con iteradores.', codigo: 'iter.filter(f).map(g)' },
    cuda: { como: 'No hay nada parecido entre *kernels*. Se lanzan en orden sobre la misma memoria.' },
  },
  vecinos: [
    {
      termino: 'estilo-arquitectonico',
      vinculo: 'es-un',
      explicacion: 'Los componentes son los filtros, y los conectores, las tuberías.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1994_garlan_shaw_introduction_to_software_architecture',
      lugar: 'p. 6 a 8 (PDF 9 a 11)',
    },
  ],
});
