import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'localizador-de-servicios',
  nombre: 'localizador de servicios',
  ingles: 'service locator',
  variantes: ['localizador', 'localizadores de servicios', 'service locator'],
  necesidad:
    'Medio programa necesita el audio, y pasárselo de función en función llena las firmas de algo que casi ninguna usa. Nombrar la clase que lo hace ata a todos a ella.',
  definicion:
    'Un sitio conocido por todos en el que se registra un objeto que cumple una interfaz, y al que se le pide ese objeto. Quien lo pide conoce la interfaz y el sitio, y no la clase.',
  frontera:
    'Es estado global. Mirando la firma de una función no se sabe que lo usa, y si se pide antes de que alguien lo registre hay que decidir qué pasa. Donde se pueda pasar como parámetro, el parámetro es mejor.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Una variable global con un puntero a una estructura de funciones, y una función que lo cambia.',
    },
    cpp: {
      como: 'Una clase con un miembro estático que apunta a la interfaz.',
      codigo: 'Guia::registra(&altavoces);\nGuia::audio().suena(7);',
    },
    java: {
      como: '`java.util.ServiceLoader` busca en los `jar` quién implementa una interfaz.',
      codigo: 'ServiceLoader.load(Audio.class).findFirst();',
    },
    python: { como: 'Un módulo con una variable basta, porque un módulo se carga una sola vez.' },
    rust: {
      como: 'Un `static` con un `OnceLock`. El objeto se guarda como `Box<dyn Audio + Send + Sync>`.',
    },
    cuda: { como: 'No tiene equivalente. Un núcleo recibe por parámetro lo que usa.' },
  },
  vecinos: [
    {
      termino: 'singleton',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con Singleton, la clase decide que solo hay una y todos la nombran. Aquí la elige quien arranca el programa, y se puede cambiar.',
    },
    {
      termino: 'inyeccion-de-dependencias',
      vinculo: 'alternativa-a',
      explicacion: 'En vez de ir a buscar el objeto, se lo dan al crearlo.',
    },
  ],
  citas: [{ recurso: '15_lib_2014_nystrom_gpp_service_locator', lugar: '«The Pattern» y «When to Use It»' }],
});
