import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'optimizacion-guiada-por-perfil',
  nombre: 'optimización guiada por perfil',
  ingles: 'profile-guided optimization',
  variantes: [
    'optimizar con un perfil',
    'PGO',
    'FDO',
    'profile-guided optimization',
    'feedback-directed optimization',
  ],
  necesidad:
    'Qué lado de un `if` se toma casi siempre, o a qué función va casi siempre una llamada virtual, depende de los datos. En el código fuente no está.',
  definicion:
    'Compilar un programa teniendo en cuenta lo que se apuntó en una ejecución anterior, como cuántas veces se pasó por cada sitio y a dónde fueron las llamadas indirectas.',
  frontera:
    'El programa sigue dando lo mismo con cualquier dato. Lo que cambia es qué casos van deprisa. Lo que no se ejecutó mientras se apuntaba se suele compilar para que ocupe poco, y puede ir más lento que sin perfil.',
  falsosAmigos: [
    {
      palabra: 'perfilar',
      idioma: 'es',
      aclaracion:
        'Es medir dónde se va el tiempo para que alguien lo mire y cambie el código. Aquí el perfil lo lee el compilador.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En GCC y en Clang, `-fprofile-generate`, una ejecución de prueba y `-fprofile-use`.',
    },
    cpp: { como: 'Igual que en C. Se nota sobre todo en las llamadas virtuales.' },
    java: {
      como: 'La máquina virtual lo hace sola. Empieza interpretando, va contando y compila lo que más se repite con lo que ha contado.',
    },
    python: {
      como: 'El propio intérprete de CPython se puede compilar así. Desde la versión 3.11, además, cambia las instrucciones que más se repiten por otras hechas para los tipos que ha visto.',
    },
    rust: { como: '`rustc` tiene `-C profile-generate` y `-C profile-use`.' },
    cuda: { como: 'Para la parte de la CPU, la de su compilador.' },
  },
  vecinos: [
    {
      termino: 'promocion-de-llamada-indirecta',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una de las cosas que se pueden hacer cuando hay un perfil.',
    },
    {
      termino: 'nivel-de-optimizacion',
      vinculo: 'se-distingue-de',
      explicacion: 'El nivel vale para todo el archivo. El perfil dice en qué funciones merece la pena.',
    },
  ],
  citas: [
    { recurso: 'chen-2016-autofdo', lugar: '§1, pág. 12' },
    {
      recurso: '04-especificacion-2025-gcc-optimize-strict-aliasing',
      lugar: '«-fprofile-use» y «-fprofile-partial-training»',
    },
  ],
});
