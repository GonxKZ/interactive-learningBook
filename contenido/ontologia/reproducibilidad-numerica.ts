import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reproducibilidad-numerica',
  nombre: 'reproducibilidad numérica',
  ingles: 'numerical reproducibility',
  variantes: ['numéricamente reproducible', 'bitwise reproducibility'],
  necesidad:
    'El programa da un resultado en el portátil y otro en el servidor, y nadie sabe si es un error o es normal.',
  definicion:
    'Propiedad de un programa que da los mismos bits cada vez que se ejecuta con los mismos datos, también al cambiar de máquina, de compilador o de número de hilos.',
  frontera:
    'Dar siempre lo mismo no quiere decir dar lo correcto. Un programa puede repetir el mismo error con todos sus bits. Y es más barato exigirla en una sola máquina con un solo ejecutable que en cualquiera.',
  falsosAmigos: [
    {
      palabra: 'replicabilidad',
      idioma: 'es',
      aclaracion:
        'En ciencia, que otro grupo repita un experimento y llegue a la misma conclusión. Para eso no hacen falta los mismos bits.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Hay que fijar el orden de las sumas, compilar con `-ffp-contract=off`, no usar `-ffast-math` y llevar siempre la misma biblioteca matemática, porque `sin` o `exp` cambian de una a otra.',
    },
    cpp: {
      como: 'Lo mismo que en C, también con la biblioteca matemática. `std::reduce` puede agrupar los sumandos como quiera, y `std::accumulate` los suma en orden.',
    },
    java: {
      como: 'Desde Java 17, todas las cuentas con `float` y `double` dan los mismos bits en cualquier máquina. Las funciones de `StrictMath`, también.',
    },
    python: {
      como: 'Los operadores de `float` dan lo mismo donde el `double` de C siga IEEE 754. `math.sin` y las demás dependen de la biblioteca del sistema.',
    },
    rust: {
      como: 'Los operadores no se reordenan ni se juntan. Funciones como `sin` pueden cambiar de una plataforma a otra.',
    },
    cuda: {
      como: 'Hay que pasar `--fmad=false` o usar la FMA también en la CPU, y fijar en qué orden se juntan las sumas de los hilos. Las funciones matemáticas de CUDA no dan siempre los mismos bits que las de la CPU.',
    },
  },
  vecinos: [
    {
      termino: 'fma',
      vinculo: 'se-distingue-de',
      explicacion: 'La FMA es una de las cosas que hay que fijar para conseguirla.',
    },
    {
      termino: 'cota-de-error',
      vinculo: 'se-distingue-de',
      explicacion: 'Cuando no se pueden tener los mismos bits, la cota dice cuánta diferencia es normal.',
    },
  ],
  citas: [
    { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: '§3.7, p. 185 y 186' },
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 4 y 19' },
    { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§3.2, §4.5 y §5.1' },
  ],
});
