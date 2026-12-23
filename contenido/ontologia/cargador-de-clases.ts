import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cargador-de-clases',
  nombre: 'cargador de clases',
  ingles: 'class loader',
  variantes: ['cargadores de clases'],
  necesidad:
    'Un programa de Java nombra clases y no dice dónde están. Pueden venir en un `.jar`, de la red o haberse fabricado hace un momento, y la máquina no puede saber de antemano todas las maneras de conseguirlas.',
  definicion:
    'Un objeto al que la máquina virtual de Java le da el nombre de una clase para que consiga los bytes de su [[archivo-class|archivo class]]. Puede buscarlos él o pasar el encargo a otro. El que entrega los bytes queda apuntado como parte de la identidad de la clase.',
  frontera:
    'No ejecuta la clase, ni la comprueba, ni la inicializa. Tampoco es el [[cargador]] del sistema operativo, que pone en marcha la propia máquina virtual. El de arranque es el único que no es un objeto de Java, porque alguien tiene que cargar la clase `Object`.',
  falsosAmigos: [
    {
      palabra: 'classpath',
      idioma: 'en',
      aclaracion:
        'La lista de carpetas y de archivos `.jar` en los que mira el cargador de la aplicación. Es un dato que usa uno de los cargadores.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Lo que más se acerca es `dlopen`, que carga una biblioteca entera con el programa en marcha.',
    },
    cpp: {
      noExiste: 'Como en C, se puede cargar una biblioteca con `dlopen`. No hay nada que cargue una clase.',
    },
    java: {
      como: 'Se escribe uno heredando de `ClassLoader` y pasando los bytes a `defineClass`.',
      codigo: 'Class<?> c = cargador.loadClass("Punto");\nc.getClassLoader() == cargador',
    },
    python: {
      como: 'Hacen ese papel los buscadores y cargadores de `sys.meta_path`, que dan un módulo a partir de su nombre.',
      codigo: 'import sys\nsys.meta_path',
    },
    rust: {
      noExiste:
        'Todo se enlaza al construir el programa. En ejecución solo quedan las bibliotecas del sistema.',
    },
    cuda: {
      noExiste:
        'Un programa puede cargar un módulo de GPU ya compilado con `cuModuleLoad`, pero ahí no hay clases con nombre propio.',
    },
  },
  vecinos: [
    {
      termino: 'cargador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El del sistema operativo prepara un proceso entero, una vez. Este trae clases de una en una mientras el programa funciona.',
    },
    {
      termino: 'archivo-class',
      vinculo: 'presupone',
      explicacion: 'Lo que entrega a la máquina son los bytes de uno, vengan de un archivo de verdad o no.',
    },
  ],
  citas: [{ recurso: '09-2026-jvms27', lugar: '§5.3, pp. 363 a 366' }],
});
