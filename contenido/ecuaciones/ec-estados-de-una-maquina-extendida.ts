import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-estados-de-una-maquina-extendida',
  titulo: 'Cuántos estados caben en un dibujo pequeño',
  tex: 'E = n \\cdot p^{m}',
  seLee: 'El número de estados es el de burbujas por el de valores elevado al número de variables.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'burbujas',
      seLee: 'ene',
      queEs: 'Cuántas burbujas tiene el dibujo.',
      unidad: null,
      minimo: 1,
      maximo: 20,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'variables',
      seLee: 'eme',
      queEs: 'Cuántas variables acompañan al dibujo. Con 0 variables, los estados son las burbujas.',
      unidad: null,
      minimo: 0,
      maximo: 8,
      paso: 1,
      inicial: 1,
      escala: 'lineal',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'valores de cada variable',
      seLee: 'pe',
      queEs: 'Cuántos valores distintos puede tomar cada variable.',
      unidad: null,
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 61,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'estados',
    seLee: 'e',
    unidad: null,
    queEs: 'Cuántas combinaciones hay de una burbuja y un valor para cada variable.',
    escala: 'logaritmica',
  },
  calcular: ({ n = 0, m = 0, p = 0 }) => n * p ** m,
  ejemplo: {
    valores: { n: 4, m: 1, p: 61 },
    desarrollo: [
      'El semáforo de peatones tiene 4 burbujas y un contador que va de 0 a 60, que son 61 valores.',
      'En cada burbuja el contador puede valer cualquiera de los 61.',
      '4 × 61¹ = 4 × 61 = 244 estados.',
      'Con un segundo contador igual serían 4 × 61² = 4 × 3721 = 14\u202f884.',
    ],
  },
  limites:
    'Cuenta todas las combinaciones, se llegue a ellas o no. Al semáforo le salen 244 y solo pasa por 189. Si alguna variable no tiene tope, no hay un número finito que calcular. Y supone que todas las variables admiten los mismos valores; si no, se multiplican los de cada una.',
  cita: { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§3.4, p. 63' },
};

export default ecuacion;
