import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'metodo-puente',
  nombre: 'método puente',
  ingles: 'bridge method',
  variantes: ['puente', 'métodos puente'],
  necesidad:
    'Una clase escribe `compareTo(Caja)`. La interfaz, borrada, pide `compareTo(Object)`, y para la máquina virtual son dos métodos.',
  definicion:
    'Un método que añade el compilador de Java con el descriptor que pide el tipo de arriba. Comprueba lo que recibe y llama al que está escrito.',
  frontera:
    'También sale sin genéricos, cuando un método devuelve un tipo más concreto que el que sustituye. En el código fuente no aparece nunca.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay métodos.' },
    cpp: { noExiste: 'Las plantillas no se borran.' },
    java: {
      como: 'Va marcado en el archivo con `ACC_BRIDGE`. Al ejecutar contesta a `isBridge()`.',
      codigo: 'public int compareTo(java.lang.Object);',
    },
    python: { noExiste: 'Un método se busca solo por su nombre.' },
    rust: { noExiste: 'Los rasgos no se borran.' },
    cuda: { noExiste: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'borrado-de-genericos',
      vinculo: 'presupone',
      explicacion: 'Sin borrar los tipos, los dos métodos coincidirían.',
    },
  ],
  citas: [
    { recurso: '08-paper-1998-bracha-odersky-wadler-gj', lugar: '§3, pp. 5 y 7' },
    { recurso: '09-2026-jvms27', lugar: '§4.6, pp. 105 y 106' },
    { recurso: '09-2026-jls27', lugar: '§15.12.4.5, p. 662' },
  ],
});
