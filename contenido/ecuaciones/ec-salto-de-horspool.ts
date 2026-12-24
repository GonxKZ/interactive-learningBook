import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-salto-de-horspool',
  titulo: 'Cuánto avanza Horspool de media',
  tex: 's = A \\cdot \\left(1 - \\left(1 - \\frac{1}{A}\\right)^{m}\\right)',
  seLee:
    'Se busca la letra del texto hacia atrás en el patrón. Cada letra del patrón es la buena una de cada A veces, y si no lo es ninguna se avanza el patrón entero.',
  simbolos: [
    {
      id: 'alfabeto',
      tex: 'A',
      nombre: 'las letras distintas',
      seLee: 'a',
      queEs: 'Cuántas letras hay para elegir, en el texto y en el patrón, todas por igual.',
      unidad: 'letras',
      minimo: 2,
      maximo: 256,
      paso: 1,
      inicial: 26,
      escala: 'logaritmica',
    },
    {
      id: 'patron',
      tex: 'm',
      nombre: 'lo que mide el patrón',
      seLee: 'eme',
      queEs: 'Las letras que tiene lo que se busca. Es lo más que se puede avanzar de una vez.',
      unidad: 'letras',
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 16,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 's',
    nombre: 'el salto',
    seLee: 'ese',
    unidad: 'sitios',
    queEs: 'Los sitios que se avanzan de media cada vez que se mira la última letra.',
  },
  calcular: ({ alfabeto = 26, patron = 16 }) => alfabeto * (1 - (1 - 1 / alfabeto) ** patron),
  ejemplo: {
    valores: { alfabeto: 26, patron: 16 },
    desarrollo: [
      '1 − 1/26 es 0,962. Es lo que hay de que una letra del patrón no sea la buscada.',
      'Que no lo sea ninguna de las 16 es 0,962 elevado a 16, 0,534.',
      '26 por 1 − 0,534 son 12,1 sitios.',
    ],
  },
  limites:
    'Es la media entre todos los patrones. Uno concreto puede tener cerca del final justo las letras que más salen, y entonces avanza mucho menos.',
  cita: { recurso: 'wirth-2012-ad', lugar: '§1.9.3, pp. 45-46' },
};

export default ecuacion;
