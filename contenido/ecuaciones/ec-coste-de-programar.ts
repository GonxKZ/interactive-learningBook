import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-coste-de-programar',
  titulo: 'Qué parte del dinero se va en programar',
  tex: 'F = \\frac{p + d}{p + 1}',
  seLee:
    'La parte del gasto que se lleva programar es lo que cuestan los programadores más el rato de máquina gastado en depurar, entre los programadores y la máquina entera.',
  simbolos: [
    {
      id: 'programadores',
      tex: 'p',
      nombre: 'lo que cuestan los programadores',
      seLee: 'pe',
      queEs: 'Sus sueldos y sus gastos, contados en máquinas. Con un 1 cuestan lo mismo que el ordenador.',
      unidad: 'máquinas',
      minimo: 0.1,
      maximo: 5,
      paso: 0.1,
      inicial: 1,
      escala: 'lineal',
    },
    {
      id: 'depurar',
      tex: 'd',
      nombre: 'máquina gastada en depurar',
      seLee: 'de',
      queEs: 'Qué parte del tiempo del ordenador se usa para buscar errores.',
      unidad: 'parte del tiempo',
      minimo: 0,
      maximo: 1,
      paso: 0.05,
      inicial: 0.5,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'F',
    nombre: 'parte que se va en programar',
    seLee: 'efe mayúscula',
    unidad: 'parte del gasto',
    queEs: 'Con 0,75, de cada cuatro dólares, tres se van en escribir programas y en arreglarlos.',
  },
  calcular: ({ programadores = 0, depurar = 0 }) => (programadores + depurar) / (programadores + 1),
  ejemplo: {
    valores: { programadores: 1, depurar: 0.5 },
    desarrollo: ['(1 + 0,5) / (1 + 1)', '1,5 / 2', '0,75'],
  },
  limites:
    'Solo cuenta los programadores y el ordenador. Deja fuera a los operadores, el local y la electricidad. Backus da los márgenes, los programadores al menos tanto como la máquina y depurar de un cuarto a la mitad del tiempo, y de ahí saca que se llegaba a las tres cuartas partes.',
  cita: { recurso: '05-1978-backus-hopl1-history-of-fortran', lugar: '§1.2, p. 166' },
};

export default ecuacion;
