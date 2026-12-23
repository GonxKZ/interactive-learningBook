import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-potencial-del-vector',
  titulo: 'Lo que hay guardado para la próxima mudanza',
  tex: '\\Phi = 2n - m',
  seLee: 'El potencial es el doble de los elementos que hay dentro menos las casillas que tiene el vector.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'elementos',
      seLee: 'ene',
      queEs: 'Cuántos elementos hay dentro. En C++ es lo que devuelve `size()`.',
      unidad: null,
      minimo: 0,
      maximo: 64,
      paso: 1,
      inicial: 32,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'casillas',
      seLee: 'eme',
      queEs:
        'Cuántos caben sin mudarse, lo que devuelve `capacity()`. Un vector no puede tener más elementos que casillas, aunque aquí puedas mover los dos por separado.',
      unidad: null,
      minimo: 0,
      maximo: 64,
      paso: 1,
      inicial: 64,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: '\\Phi',
    nombre: 'potencial',
    seLee: 'fi',
    unidad: null,
    queEs: 'Las copias que ya están pagadas. Con el vector lleno son justo las que hacen falta para mudarlo.',
  },
  calcular: ({ n = 32, m = 64 }) => 2 * n - m,
  ejemplo: {
    valores: { n: 48, m: 64 },
    desarrollo: ['2 · 48 − 64', '96 − 64', '32'],
  },
  limites:
    'Solo vale para un vector que dobla y que tiene ocupada por lo menos la mitad de sus casillas. Por debajo de la mitad sale negativa, que es como decir que la hucha debe dinero, y hay que usar otra.',
  cita: { recurso: 'mit-6046j-2015-lec05', lugar: 'p. 4' },
};

export default ecuacion;
