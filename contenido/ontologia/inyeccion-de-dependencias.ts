import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inyeccion-de-dependencias',
  nombre: 'inyección de dependencias',
  ingles: 'dependency injection',
  variantes: ['dependency injection', 'inyectar dependencias'],
  necesidad:
    'Una clase usa un reloj, y en las pruebas hace falta que use otro. Si lo crea ella misma, no hay manera de cambiárselo.',
  definicion:
    'Hacer que otro le dé a un objeto las piezas que necesita, casi siempre por el constructor, en vez de que las cree o las busque él.',
  frontera:
    'No hace falta ninguna biblioteca. Un parámetro del constructor ya lo es. Con muchas clases en medio puede obligar a pasar una pieza por sitios que no la usan.',
  falsosAmigos: [
    {
      palabra: 'inversión de control',
      idioma: 'es',
      aclaracion: 'Es más general. Cualquier biblioteca que llama a tu código invierte el control.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un puntero a función, o a una estructura llena de ellos, que se pasa al crear.',
      codigo: 'mundo_crea(&mundo, &reloj_parado);',
    },
    cpp: {
      como: 'Una referencia en el constructor, o un parámetro de plantilla si se sabe al compilar.',
      codigo: 'explicit Mundo(Reloj& r) : reloj(r) {}',
    },
    java: {
      como: 'Por el constructor, a mano o con una biblioteca como Spring.',
      codigo: 'new Mundo(new RelojParado())',
    },
    python: {
      como: 'Un argumento, muchas veces con un valor por defecto.',
      codigo: 'def __init__(self, reloj=time.monotonic):',
    },
    rust: { como: 'Un parámetro de tipo, o un `Box<dyn Reloj>`.', codigo: 'fn nuevo(reloj: R) -> Mundo<R>' },
    cuda: {
      como: 'Al *kernel* se le pasan datos y punteros. Un objeto con funciones virtuales creado en la CPU no sirve en la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'localizador-de-servicios',
      vinculo: 'alternativa-a',
      explicacion: 'Con el localizador, el objeto pide la pieza. Con la inyección se la encuentra puesta.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2004_fowler_inversion_of_control_dependency_injection',
      lugar: '«Inversion of Control» y «Forms of Dependency Injection»',
    },
  ],
});
