import { definirMito } from '#dominio/mitos/mito.ts';

export default definirMito({
  id: 1,
  creencia:
    'C es un ensamblador portable. Cada línea se convierte en unas instrucciones que se pueden adivinar.',
  porQueConvence:
    'C tiene punteros, desplazamientos y enteros del tamaño de un registro, y si compilas sin optimizar se puede seguir el código línea a línea. La frase además tiene padres. La justificación de C99 cuenta que el comité quería que se pudiera usar como «ensamblador de alto nivel».',
  reto: {
    situacion:
      'La función `vueltas(n)` recorre con un bucle los números que van del 0 hasta `n`, los dos incluidos, y los cuenta. El contador es un `int`. Se la llama con `INT_MAX`, el mayor de los `int`. El programa se compila con Clang dos veces, una con `-O0` y otra con `-O2`, y a cada uno se le dan tres segundos.',
    pregunta: '¿Qué hacen los dos programas?',
    opciones: [
      {
        texto: 'Los dos escriben 2147483648',
        razonamiento: 'Es la cuenta bien hecha, y optimizar solo la hace más deprisa.',
        ocurriria: { clase: 'exito', salida: { patron: '^-O0: 2147483648\\n-O2: 2147483648$' } },
      },
      {
        texto: 'Ninguno acaba',
        razonamiento:
          'No hay ningún `int` mayor que `INT_MAX`, así que la condición del bucle se cumple siempre.',
        ocurriria: { clase: 'exito', salida: { patron: '^-O0: tres.*\\n-O2: tres.*$' } },
      },
      {
        texto: 'El de `-O0` no acaba, y el de `-O2` escribe 2147483648',
        razonamiento: 'Las dos traducciones no hacen lo mismo cuando el contador se pasa.',
        ocurriria: { clase: 'exito', salida: { patron: '^-O0: tres.*\\n-O2: 2147483648$' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'comportamiento-indefinido/vueltas', paso: 'niveles', archivo: 'vueltas.c' },
  queHaPasado:
    'Sin optimizar, al sumar 1 al mayor de los `int` el procesador da la vuelta, sale el menor, y el bucle vuelve a empezar. Al optimizar, Clang calcula las vueltas sin darlas. Puede hacerlo porque para esa suma la norma no pide nada.',
  verdad:
    'La norma de C dice qué tiene que verse desde fuera, y solo para algunos programas. Con qué instrucciones se consigue lo decide cada compilador.',
  dondeSeRompe:
    'Al contar con lo que haría el procesador. `x + 1` no es la instrucción `add`, y lo que haga `add` cuando el resultado no cabe no es una respuesta de C.',
  citas: [
    { recurso: '04-especificacion-2003-wg14-c99-rationale', lugar: '§0, pág. 2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.1.2.4 y §6.5.1, párr. 5' },
    { recurso: '04-guia_curso-2010-regehr-ub', lugar: '«No Traveling»' },
  ],
});
