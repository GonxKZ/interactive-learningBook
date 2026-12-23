import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'runtime',
  nombre: 'runtime',
  ingles: 'runtime',
  variantes: ['runtimes', 'entorno de ejecución', 'sistema de ejecución'],
  necesidad:
    'Un lenguaje promete cosas que tienen que pasar mientras el programa corre, como recuperar la memoria. Alguien tiene que hacerlas.',
  definicion:
    'El código que acompaña a un programa durante su ejecución y hace lo que el lenguaje da por hecho. Suele llevar el recolector, los hilos, las excepciones y la carga de módulos.',
  frontera:
    'No es la biblioteca, aunque se repartan juntas. A una biblioteca la llama el programa. El runtime trabaja también cuando nadie lo llama. Lo tiene hasta un programa en C, que necesita que alguien prepare la pila y llame a `main`.',
  falsosAmigos: [
    {
      palabra: 'runtime',
      idioma: 'en',
      aclaracion:
        'En inglés también es el momento de la ejecución, lo contrario de *compile time*. Y a veces, lo que tarda.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Unas rutinas que se enlazan solas, para arrancar y para algunas cuentas.',
    },
    cpp: {
      como: 'Las de C y las de las excepciones, `new` y la información de tipos.',
    },
    java: {
      como: 'La JVM, con sus recolectores, sus compiladores y sus hilos.',
    },
    python: {
      como: 'El intérprete de CPython entero.',
    },
    rust: {
      como: 'Uno pequeño, para arrancar y para los `panic`.',
    },
    cuda: {
      como: 'El que crea la conexión con la tarjeta y le manda trabajo. Es una biblioteca que se llama así.',
    },
  },
  vecinos: [
    {
      termino: 'biblioteca-estandar',
      vinculo: 'se-distingue-de',
      explicacion: 'La llama el programa por su nombre.',
    },
    {
      termino: 'maquina-virtual-de-proceso',
      vinculo: 'se-distingue-de',
      explicacion: 'La máquina virtual es una parte, y hay runtimes que no llevan ninguna.',
    },
  ],
  citas: [
    {
      recurso: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
      lugar: '§2.1.8',
    },
    {
      recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler',
      lugar: '§2',
    },
  ],
});
