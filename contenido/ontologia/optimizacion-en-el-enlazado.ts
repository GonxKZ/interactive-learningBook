import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'optimizacion-en-el-enlazado',
  nombre: 'optimización en el enlazado',
  ingles: 'link-time optimization',
  variantes: ['LTO', 'link time optimization', 'optimización de programa completo'],
  necesidad:
    'El compilador ve los archivos de uno en uno. No puede copiar una función de otro dentro del que está compilando, ni saber que nadie más la usa.',
  definicion:
    'Terminar de compilar al enlazar. Los objetos llevan la representación intermedia en lugar del código máquina, o además de él, y el [[enlazador]] se la pasa junta al compilador para que optimice el programa entero.',
  frontera:
    'Las bibliotecas que ya están compiladas se quedan fuera, y las compartidas, siempre. Los objetos solo los entiende el mismo compilador, y a veces la misma versión, así que no sirven para repartir.',
  falsosAmigos: [
    {
      palabra: 'optimizar el enlazado',
      idioma: 'es',
      aclaracion: 'Que el enlazador vaya más rápido es otra cosa. Con esto suele tardar bastante más.',
    },
  ],
  lenguajes: {
    c: { como: '`-flto` al compilar y al enlazar, en GCC y en Clang.' },
    cpp: { como: 'Igual que en C.' },
    java: {
      noExiste:
        'El compilador de la máquina virtual trabaja con el programa en marcha, y expande funciones de cualquier clase cargada.',
    },
    python: { noExiste: 'No hay enlazado.' },
    rust: { como: '`lto = true` en el perfil de `Cargo.toml`.' },
    cuda: { como: '`nvcc -dlto`, para el código de la GPU.' },
  },
  vecinos: [
    {
      termino: 'enlazador',
      vinculo: 'presupone',
      explicacion: 'Es quien sabe qué archivos hay y quién usa cada nombre.',
    },
  ],
  citas: [
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'parte 14' },
    { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§3.12, «-flto»' },
  ],
});
