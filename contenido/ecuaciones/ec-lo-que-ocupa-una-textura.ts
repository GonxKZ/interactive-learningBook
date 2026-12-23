import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-ocupa-una-textura',
  titulo: 'Lo que ocupa una textura del grafo',
  tex: 'M = 65536 \\cdot \\left\\lceil \\frac{w \\cdot h \\cdot b}{65536} \\right\\rceil',
  seLee: 'Sus píxeles por lo que ocupa cada uno, redondeado hacia arriba a trozos enteros de 65 536 bytes.',
  simbolos: [
    {
      id: 'w',
      tex: 'w',
      nombre: 'el ancho',
      seLee: 'uve doble',
      queEs: 'En píxeles. Con una pantalla 4K son 3840.',
      unidad: null,
      minimo: 1,
      maximo: 16384,
      paso: 1,
      inicial: 1920,
      escala: 'logaritmica',
    },
    {
      id: 'h',
      tex: 'h',
      nombre: 'el alto',
      seLee: 'hache',
      queEs: 'También en píxeles.',
      unidad: null,
      minimo: 1,
      maximo: 16384,
      paso: 1,
      inicial: 1080,
      escala: 'logaritmica',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'cada píxel',
      seLee: 'be',
      queEs: 'Uno para la oclusión, cuatro para un color y ocho para la luz, que se guarda con decimales.',
      unidad: 'bytes',
      minimo: 1,
      maximo: 16,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'lo que ocupa',
    seLee: 'eme',
    unidad: 'bytes',
    queEs: 'Lo que hay que buscarle en la memoria mientras viva.',
    escala: 'logaritmica',
  },
  calcular: ({ w = 1920, h = 1080, b = 4 }) => 65536 * Math.ceil((w * h * b) / 65536),
  ejemplo: {
    valores: { w: 1920, h: 1080, b: 4 },
    desarrollo: [
      '1920 · 1080 · 4 = 8 294 400',
      '8 294 400 / 65 536 = 126,56',
      '127 · 65 536',
      '8 323 072 bytes',
    ],
  },
  limites:
    'El trozo de 64 KiB lo ha elegido este programa. Lo que quiere de verdad una imagen lo dice el controlador, que puede añadir sitio para comprimirla.',
  cita: { recurso: '15_lib_2024_overvoorde_vulkan_tutorial_complete_book', lugar: 'p. 143' },
};

export default ecuacion;
