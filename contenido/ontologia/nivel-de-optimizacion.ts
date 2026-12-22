import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nivel-de-optimizacion',
  nombre: 'nivel de optimización',
  ingles: 'optimization level',
  variantes: ['niveles de optimización', 'optimization level'],
  necesidad:
    'El mismo programa se puede traducir deprisa y al pie de la letra, para poder seguirlo línea a línea, o despacio y buscando atajos. Hay que decirle al compilador cuál de las dos cosas quieres.',
  definicion:
    'Cuánto trabajo dedica el compilador a que las instrucciones hagan lo mismo con menos coste. Se elige con `-O` y un número, de `-O0`, casi nada, a `-O3`.',
  frontera:
    'Un número más alto no asegura un programa más rápido, solo que el compilador lo intenta con más medios. Y el resultado es el mismo solo si el programa no tiene [[comportamiento-indefinido|comportamiento indefinido]].',
  falsosAmigos: [
    {
      palabra: 'modo de depuración',
      idioma: 'es',
      aclaracion:
        'Los datos para el depurador se piden con `-g`, que es otra opción. Se puede compilar con `-O2 -g`.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En GCC y Clang van de `-O0` a `-O3`. `-Os` busca que ocupe poco y `-Og`, que se pueda seguir con el depurador.',
    },
    cpp: {
      como: 'Los mismos. Aquí se nota más, porque buena parte de la biblioteca está hecha para que el optimizador la haga desaparecer.',
    },
    java: {
      como: '`javac` apenas optimiza. Lo hace la máquina virtual mientras el programa corre, con las partes que más se usan.',
    },
    python: {
      como: 'La opción `-O` de CPython existe, pero lo que hace es quitar los `assert`.',
    },
    rust: {
      como: '`cargo build` compila sin optimizar y `cargo build --release`, con el nivel 3. Entre uno y otro puede haber una diferencia enorme.',
    },
    cuda: {
      como: 'Hay dos. `-O` manda sobre el código de la CPU, y el de la GPU se optimiza al máximo si no se dice otra cosa.',
    },
  },
  vecinos: [
    {
      termino: 'compilador',
      vinculo: 'presupone',
      explicacion:
        'Es una orden para el compilador, y se da al compilar. El programa ya compilado no lo puede cambiar.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-gcc-using-gnu-compiler-collection',
      lugar: '§3.12',
    },
  ],
});
