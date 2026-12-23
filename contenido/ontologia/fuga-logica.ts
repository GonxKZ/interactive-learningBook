import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fuga-logica',
  nombre: 'fuga lógica',
  ingles: 'logical memory leak',
  variantes: ['fugas lógicas', 'memoria retenida', 'logical leak', 'unintentional object retention'],
  necesidad:
    'Un servidor escrito en Java crece hasta quedarse sin memoria. El recolector ha pasado cientos de veces y no se ha equivocado en ninguna.',
  definicion:
    'Memoria que el programa ya no va a usar y que el recolector no puede llevarse, porque queda un camino por el que se llega a ella.',
  frontera:
    'Que algo lleve horas guardado no basta para llamarlo fuga. Lo es si nadie lo va a leer, y eso depende de lo que haga el programa. Por eso ninguna herramienta lo puede decidir sola.',
  falsosAmigos: [
    {
      palabra: 'fuga',
      idioma: 'es',
      aclaracion:
        'En C suele ser memoria a la que ya no llega ningún puntero. Aquí es al revés, y el problema es que se llega.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una lista global en la que se mete y no se saca. Valgrind la enseña como «still reachable».',
    },
    cpp: { como: 'Un `std::shared_ptr` olvidado en un contenedor que dura tanto como el programa.' },
    java: {
      como: 'Una colección `static` que crece, o un oyente que nadie da de baja.',
      codigo: 'static final Map<String, byte[]> hechas = new HashMap<>();',
    },
    python: {
      como: 'Un diccionario del módulo, o `functools.cache` en una función con muchos argumentos distintos.',
    },
    rust: { como: 'Un `Vec` o un `HashMap` que dura todo el programa y al que no se le quita nada.' },
    cuda: {
      como: 'Un búfer de la GPU que se guarda por si acaso. La memoria de la GPU es poca y se nota antes.',
    },
  },
  vecinos: [
    {
      termino: 'fuga-de-memoria',
      vinculo: 'es-un',
      explicacion: 'Es el caso en que todavía se podría liberar, si alguien supiera que sobra.',
    },
    {
      termino: 'alcanzabilidad',
      vinculo: 'presupone',
      explicacion: 'El recolector pregunta si se llega, y no puede preguntar si se va a usar.',
    },
  ],
  citas: [
    { recurso: '09-2026-java-lang-ref-package-javadoc', lugar: '«Reachability»' },
    { recurso: '06-2021-nystrom-crafting-interpreters-26-garbage-collection', lugar: '§26.1' },
  ],
});
