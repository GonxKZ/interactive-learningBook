import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-altura-de-una-columna',
  titulo: 'Cuántos píxeles ocupa una pared según lo lejos que esté',
  tex: 'h = \\frac{w}{2 \\tan(\\alpha / 2)} \\cdot \\frac{p}{z}',
  seLee:
    'La altura en píxeles es la altura de la pared partida por lo lejos que está, y multiplicada por la distancia a la que habría que poner la pantalla para que cupiera en ella justo lo que ve la cámara.',
  simbolos: [
    {
      id: 'w',
      tex: 'w',
      nombre: 'el ancho de la pantalla',
      seLee: 'uve doble',
      queEs: 'En píxeles.',
      unidad: 'px',
      minimo: 64,
      maximo: 1920,
      paso: 1,
      inicial: 320,
      escala: 'logaritmica',
    },
    {
      id: 'a',
      tex: '\\alpha',
      nombre: 'el ángulo que abarca la cámara',
      seLee: 'alfa',
      queEs: 'De lado a lado de la pantalla. Con uno mayor cabe más mundo y todo sale más pequeño.',
      unidad: '°',
      minimo: 30,
      maximo: 120,
      paso: 1,
      inicial: 90,
      escala: 'lineal',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'lo que mide la pared',
      seLee: 'pe',
      queEs: 'De alto, en metros.',
      unidad: 'm',
      minimo: 0.5,
      maximo: 10,
      paso: 0.1,
      inicial: 2.5,
      escala: 'lineal',
    },
    {
      id: 'z',
      tex: 'z',
      nombre: 'lo lejos que está',
      seLee: 'zeta',
      queEs: 'En metros y hacia delante, sin contar lo que se desvíe hacia un lado.',
      unidad: 'm',
      minimo: 0.5,
      maximo: 50,
      paso: 0.1,
      inicial: 4,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'h',
    nombre: 'la altura en la pantalla',
    seLee: 'hache',
    unidad: ['píxel', 'píxeles'],
    queEs:
      'Si es mayor que la pantalla, la pared se sale por arriba y por abajo, y solo se pinta lo que cabe.',
    escala: 'logaritmica',
  },
  calcular: ({ w = 320, a = 90, p = 2.5, z = 4 }) => ((w / (2 * Math.tan((a * Math.PI) / 360))) * p) / z,
  ejemplo: {
    valores: { w: 320, a: 90, p: 2.5, z: 4 },
    desarrollo: ['320 / (2 · tan 45°) · 2,5 / 4', '160 · 0,625', '100'],
  },
  limites:
    'Supone píxeles cuadrados. En los de 320 × 200, que son más altos que anchos, hay que multiplicar por otro número para el alto. Y con la pared pegada al ojo no da ningún resultado, porque habría que dividir entre cero.',
  cita: {
    recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
    lugar: 'cap. 50, «Projection»',
  },
};

export default ecuacion;
