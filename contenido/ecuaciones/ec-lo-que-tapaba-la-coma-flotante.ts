import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-tapaba-la-coma-flotante',
  titulo: 'Cuánto se nota organizarse mal',
  tex: 'R = \\frac{k \\cdot h + f}{h + f}',
  seLee:
    'Cuántas veces más tarda el programa del sistema automático que el escrito a mano, si los dos hacen las mismas cuentas con coma flotante y el automático tarda ka veces más en todo lo demás.',
  simbolos: [
    {
      id: 'demas',
      tex: 'h',
      nombre: 'lo demás, a mano',
      seLee: 'hache',
      queEs:
        'Lo que se tarda en llevar la cuenta de los bucles y en calcular direcciones, si lo escribe una persona.',
      unidad: 'unidades de tiempo',
      minimo: 1,
      maximo: 20,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'torpeza',
      tex: 'k',
      nombre: 'torpeza del sistema',
      seLee: 'ka',
      queEs: 'Cuántas veces más tarda el sistema automático en hacer eso mismo.',
      unidad: 'veces',
      minimo: 1,
      maximo: 10,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'flotante',
      tex: 'f',
      nombre: 'las cuentas con coma flotante',
      seLee: 'efe',
      queEs:
        'Lo que se tarda en las operaciones con coma. Es lo mismo para los dos, porque usan las mismas rutinas o las mismas órdenes.',
      unidad: 'unidades de tiempo',
      minimo: 1,
      maximo: 100,
      paso: 1,
      inicial: 20,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'R',
    nombre: 'cuántas veces más tarda',
    seLee: 'erre',
    unidad: 'veces',
    queEs: 'Con un 1, el programa automático va igual que el escrito a mano.',
  },
  calcular: ({ demas = 1, torpeza = 1, flotante = 1 }) => (torpeza * demas + flotante) / (demas + flotante),
  ejemplo: {
    valores: { demas: 2, torpeza: 4, flotante: 20 },
    desarrollo: ['(4 · 2 + 20) / (2 + 20)', '28 / 22', '1,27 veces'],
  },
  limites:
    'Los números del ejemplo son inventados, para ver la forma de la cuenta. El artículo de 1978 solo dice que la coma flotante de la 704 era unas diez veces más rápida que la hecha con rutinas. Aquí se supone que los dos programas hacen las mismas operaciones con coma, y FORTRAN también intentaba ahorrar algunas de esas.',
  cita: { recurso: '05-1978-backus-hopl1-history-of-fortran', lugar: 'p. 167' },
};

export default ecuacion;
