import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'depurador',
  nombre: 'depurador',
  ingles: 'debugger',
  variantes: ['depuradores', 'depurar', 'debugger', 'gdb', 'LLDB'],
  necesidad:
    'Un programa va demasiado deprisa para mirarlo, y al acabar no queda nada de lo que hubo en sus variables.',
  definicion:
    'Programa que ejecuta a otro, lo para donde se le dice y deja leer y cambiar lo que tiene en la memoria y en los registros.',
  frontera:
    'Enseña lo que hay y no dice si está bien. Con un programa optimizado enseña lo que ha dejado el compilador, y a algunas variables no les queda sitio.',
  falsosAmigos: [
    {
      palabra: 'depurar',
      idioma: 'es',
      aclaracion: 'Quitar los fallos es cosa de quien lo usa. El depurador no quita ninguno.',
    },
  ],
  lenguajes: {
    c: {
      como: '`gdb` y LLDB, con la información que deja `-g`.',
    },
    cpp: {
      como: 'Los mismos. Conocen los nombres de las plantillas y las excepciones.',
    },
    java: {
      como: '`jdb`, que viene con el JDK y habla con la máquina virtual por un protocolo aparte.',
    },
    python: {
      como: '`pdb`, que viene con la biblioteca. `breakpoint()` lo abre en esa línea.',
    },
    rust: {
      como: '`rust-gdb` y `rust-lldb`, que son los de C con ayudas para leer sus tipos.',
    },
    cuda: {
      como: '`cuda-gdb`, que además para los hilos de la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'informacion-de-depuracion',
      vinculo: 'presupone',
      explicacion: 'Sin ella solo ve direcciones y registros.',
    },
    {
      termino: 'punto-de-observacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una de las maneras de decirle dónde parar.',
    },
    {
      termino: 'sanitizador',
      vinculo: 'se-distingue-de',
      explicacion: 'Ese vigila solo y avisa. El depurador espera a que le pregunten.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-gdb-debugging-with-gdb',
      lugar: '«Summary of gdb», p. 1',
    },
    {
      recurso: '06-2026-lldb-tutorial',
      lugar: '«Command Structure»',
    },
  ],
});
