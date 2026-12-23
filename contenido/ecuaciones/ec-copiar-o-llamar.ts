import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-copiar-o-llamar',
  titulo: 'Las celdas que se ahorran al llamar en vez de copiar',
  tex: 'A = n \\cdot c - (c + 2 + 3 \\cdot n)',
  seLee:
    'Lo que se ahorra es lo que ocuparían todas las copias, menos lo que ocupa una sola con su manera de volver y con las tres celdas de cada llamada.',
  simbolos: [
    {
      id: 'ordenes',
      tex: 'c',
      nombre: 'órdenes del trabajo',
      seLee: 'ce',
      queEs:
        'Las celdas que ocupa el trabajo que se repite, sin contar la vuelta. Doblar un número son tres.',
      unidad: 'celdas',
      minimo: 1,
      maximo: 40,
      paso: 1,
      inicial: 3,
      escala: 'lineal',
    },
    {
      id: 'veces',
      tex: 'n',
      nombre: 'sitios desde los que se usa',
      seLee: 'ene',
      queEs: 'En cuántos sitios del programa hace falta ese trabajo.',
      unidad: 'sitios',
      minimo: 1,
      maximo: 30,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'A',
    nombre: 'celdas que se ahorran',
    seLee: 'a mayúscula',
    unidad: 'celdas',
    queEs: 'Si sale negativo, copiar ocupa menos que llamar.',
  },
  calcular: ({ ordenes = 0, veces = 0 }) => veces * ordenes - (ordenes + 2 + 3 * veces),
  ejemplo: {
    valores: { ordenes: 3, veces: 2 },
    desarrollo: ['2 · 3 − (3 + 2 + 3 · 2)', '6 − 11', '−5 celdas'],
  },
  limites:
    'Es la cuenta de la máquina de dieciséis celdas, que no tiene una orden de llamar. Los dos de la vuelta son el STORE del principio y la celda en la que se escribe el salto. Los tres de cada llamada son LOAD, JUMP y la celda que guarda el salto de vuelta ya hecho. Solo cuenta celdas. En tiempo la copia gana siempre en esta máquina, porque se ahorra cuatro órdenes cada vez.',
  cita: { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§3.5' },
};

export default ecuacion;
