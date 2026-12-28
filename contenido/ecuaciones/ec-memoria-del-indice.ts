import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-memoria-del-indice',
  titulo: 'Lo que ocupa el índice de un genoma',
  tex: 'M = n \\cdot \\left(\\frac{2}{8} + \\frac{4}{s} + \\frac{4 \\cdot 4}{r}\\right)',
  seLee:
    'Por cada letra hay dos bits de la última columna, una parte de un número de cuatro bytes que dice dónde empieza la fila y una parte de cuatro cuentas, una por letra del alfabeto.',
  simbolos: [
    {
      id: 'letras',
      tex: 'n',
      nombre: 'las letras del texto',
      seLee: 'ene',
      queEs: 'Lo que mide el texto, en miles de millones de letras. El genoma humano tiene unos tres.',
      unidad: 'miles de millones',
      minimo: 0.1,
      maximo: 4,
      paso: 0.1,
      inicial: 3,
      escala: 'lineal',
    },
    {
      id: 'sitios',
      tex: 's',
      nombre: 'de cada cuántos sitios se guarda uno',
      seLee: 'ese',
      queEs: 'De cada cuántas filas se guarda el sitio de una. Las demás lo buscan saltando.',
      unidad: 'letras',
      minimo: 1,
      maximo: 256,
      paso: 1,
      inicial: 32,
      escala: 'logaritmica',
    },
    {
      id: 'cuentas',
      tex: 'r',
      nombre: 'cada cuántas filas se guarda la cuenta',
      seLee: 'erre',
      queEs: 'De cada cuántas filas se apunta cuántas letras de cada una van.',
      unidad: 'filas',
      minimo: 32,
      maximo: 1024,
      paso: 32,
      inicial: 128,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'la memoria',
    seLee: 'eme',
    unidad: 'GB',
    queEs: 'Lo que ocupa el índice entero, en miles de millones de bytes.',
  },
  calcular: ({ letras = 3, sitios = 32, cuentas = 128 }) => letras * (2 / 8 + 4 / sitios + (4 * 4) / cuentas),
  ejemplo: {
    valores: { letras: 3, sitios: 32, cuentas: 128 },
    desarrollo: [
      'La última columna son 2/8 de byte por letra, 0,25.',
      'Los sitios, 4/32, que son 0,125.',
      'Las cuentas, 16/128, otros 0,125.',
      'Medio byte por letra, y con 3 mil millones de letras, 1,5 GB.',
    ],
  },
  limites:
    'Con más de 4 294 967 296 letras, cuatro bytes ya no bastan para decir un sitio. Y dos bits por letra solo valen con cuatro letras.',
  cita: { recurso: 'jhu-langmead-2015-bwt', lugar: 'p. 41' },
};

export default ecuacion;
