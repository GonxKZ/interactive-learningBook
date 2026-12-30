import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'gil',
  nombre: 'GIL',
  ingles: 'global interpreter lock',
  variantes: ['cerrojo global del intérprete'],
  necesidad:
    'Cada operación de CPython cambia contadores de referencias y tablas que comparten todos los hilos. Si dos los cambian a la vez, la memoria queda mal. La manera más sencilla de evitarlo es un solo cerrojo para todo el intérprete.',
  definicion:
    'En CPython, cerrojo que tiene que tener un hilo para ejecutar bytecode. Como solo hay uno, en cada momento lo ejecuta un hilo, aunque haya varios núcleos libres.',
  frontera:
    'Protege lo que hay dentro del intérprete. Entre dos líneas de tu programa puede entrar otro hilo, y también en mitad de algunas líneas. No es del lenguaje. Hay intérpretes de Python sin él, y CPython se puede compilar sin él desde la 3.13.',
  falsosAmigos: [
    {
      palabra: 'lock',
      idioma: 'en',
      aclaracion:
        '`threading.Lock` es un cerrojo que creas tú para proteger tus datos. Este lo coge y lo suelta el intérprete, y tener uno no evita que haga falta el otro.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Los hilos se ejecutan a la vez. Una extensión de CPython escrita en C puede soltar el GIL mientras hace una cuenta que no toca objetos de Python.',
    },
    cpp: { noExiste: 'Los hilos se ejecutan a la vez, y cada programa protege lo que comparten.' },
    java: { noExiste: 'La JVM ejecuta bytecode en varios hilos a la vez.' },
    python: {
      como: 'Lo tiene CPython si no se ha compilado con `--disable-gil`.',
      codigo: 'import sys\nsys._is_gil_enabled()   # desde la 3.13',
    },
    rust: { noExiste: 'Los hilos se ejecutan a la vez, y el compilador comprueba qué se puede compartir.' },
    cuda: { noExiste: 'Miles de hilos de la GPU ejecutan el mismo kernel a la vez.' },
  },
  vecinos: [
    {
      termino: 'conteo-de-referencias',
      vinculo: 'presupone',
      explicacion:
        'Lo primero que protege son los contadores, que se cambian en casi todas las instrucciones.',
    },
  ],
  citas: [
    { recurso: '09-2026-python-glossary', lugar: '«global interpreter lock»' },
    { recurso: '09-2023-pep-0703-making-gil-optional', lugar: '«Abstract»' },
    { recurso: 'cpython-2026-ceval-gil-c-3-14-4', lugar: '«Notes about the implementation»' },
  ],
});
