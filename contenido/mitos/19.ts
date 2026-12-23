import { definirMito } from '#dominio/mitos/mito.ts';

export default definirMito({
  id: 19,
  creencia: 'Si lo he medido, o lo he visto en el ensamblador, es así.',
  porQueConvence:
    'Una medida y una lista de instrucciones son hechos, y al lado de una opinión ganan siempre. Además se puede repetir la prueba y vuelve a salir lo mismo.',
  reto: {
    situacion:
      'Este programa multiplica dos números muy cercanos a 1 y al resultado le quita 1. Lo compilamos con `gcc -O2`. En el ensamblador hay una multiplicación y una resta, y al ejecutarlo mil veces sale mil veces `resto = 0`. Ahora lo compilamos en el mismo ordenador y con el mismo GCC, pero con `-march=x86-64-v3`, que le deja usar más instrucciones del procesador.',
    pregunta: '¿Qué imprime?',
    opciones: [
      {
        texto: 'Lo mismo, porque es el mismo cálculo y el mismo compilador',
        razonamiento:
          'La línea de C es la misma, pero lo que se ejecuta son las instrucciones que elige el compilador. Con más donde elegir, ha elegido otras.',
        ocurriria: { clase: 'exito', salida: { contiene: 'resto = 0' } },
      },
      {
        texto: 'Otra cosa',
        razonamiento:
          'Ahora puede usar una instrucción que multiplica y resta de una vez y redondea solo al final. Lo que antes se perdía en el redondeo del producto sale en el resultado.',
        ocurriria: { clase: 'exito', salida: { patron: '^resto = -' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'medir/lo-que-dice-el-compilador', paso: 'con-avx', archivo: 'producto.c' },
  queHaPasado:
    'El producto exacto es un poco menor que 1, y el `double` más cercano es el propio 1. Con dos instrucciones se redondea a 1 y al restar queda 0. Con una sola se redondea al final, y queda esa diferencia, −8,67 · 10⁻¹⁹. En ninguno de los dos casos se ha equivocado GCC.',
  verdad:
    'Una medida dice lo que tardó un programa en una máquina, con un compilador, unas opciones y unos datos. El ensamblador dice lo que hizo un compilador esa vez. Para saber qué va a pasar siempre hay que ir a donde se promete, que es la norma del lenguaje o el manual del procesador.',
  dondeSeRompe:
    'En cuanto cambia algo que no se apuntó, porque no parecía importante. Las mil ejecuciones iguales estaban hechas todas con las mismas opciones, y no decían nada de las demás.',
  citas: [
    { recurso: 'mytkowicz-2009-wrong-data', lugar: 'p. 265' },
    { recurso: 'slotin-2022-alg13-benchmark_noise', lugar: 'último apartado' },
  ],
});
