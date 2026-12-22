import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contador-de-programa',
  nombre: 'contador de programa',
  ingles: 'program counter',
  variantes: ['contadores de programa', 'program counter', 'instruction pointer'],
  necesidad: 'Si las instrucciones están en la memoria, en cada momento hay que saber por cuál se va.',
  definicion:
    '[[registro|Registro]] que guarda la [[direccion|dirección]] de la próxima [[instruccion|instrucción]]. Después de cada búsqueda avanza solo, y un [[salto]] escribe en él otro valor.',
  frontera:
    'En un procesador que ejecuta varias instrucciones a la vez no hay un único punto por el que se va. El contador que ve el programa dice hasta dónde se ha llegado en el orden escrito, aunque por dentro haya otras empezadas mucho más adelante.',
  falsosAmigos: [
    {
      palabra: 'contador',
      idioma: 'es',
      aclaracion:
        'No cuenta cuántas instrucciones se han ejecutado. Guarda una dirección, y con un salto puede volver atrás.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'El lenguaje no deja nombrarlo. Lo mueven las llamadas, los bucles y los `if`.' },
    cpp: { noExiste: 'Igual que en C.' },
    java: {
      como: 'Cada hilo de la máquina virtual tiene uno, que señala su próxima instrucción virtual. El programa no puede leerlo.',
    },
    python: {
      como: 'El intérprete guarda uno por cada llamada en marcha, y se puede consultar.',
      codigo: 'sys._getframe().f_lasti',
    },
    rust: { noExiste: 'Igual que en C.' },
    cuda: {
      como: 'Los hilos de una GPU avanzan en grupos. Si un `if` manda a unos por un lado y a otros por otro, el grupo recorre los dos caminos.',
    },
  },
  vecinos: [
    { termino: 'registro', vinculo: 'es-un', explicacion: 'Es un registro con un trabajo fijo.' },
    { termino: 'direccion', vinculo: 'presupone', explicacion: 'Lo que guarda es una dirección.' },
    { termino: 'salto', vinculo: 'presupone', explicacion: 'Sin saltos solo podría avanzar.' },
  ],
  citas: [
    { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.2 y §5.5.3' },
    { recurso: 'von-neumann-1945-edvac', lugar: '§14.3, p. 37' },
  ],
});
