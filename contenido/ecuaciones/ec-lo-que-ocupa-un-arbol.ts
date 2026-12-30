import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-ocupa-un-arbol',
  titulo: 'Lo que ocupa una expresión',
  tex: 'M = n \\cdot h + (n - 1) \\cdot s',
  seLee:
    'Las hojas por lo que ocupa cada una, más los signos, que son uno menos, por lo que ocupa cada signo.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'las hojas',
      seLee: 'ene',
      queEs: 'Los números y las variables. Con dos lados por signo, siempre hay un signo menos que hojas.',
      unidad: null,
      minimo: 1,
      maximo: 100000,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
    {
      id: 'h',
      tex: 'h',
      nombre: 'lo que ocupa una hoja',
      seLee: 'hache',
      queEs: '16 con objetos, 32 con `std::variant`, 16 en el array y 9 como orden, si es un número.',
      unidad: 'bytes',
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 16,
      escala: 'lineal',
    },
    {
      id: 's',
      tex: 's',
      nombre: 'lo que ocupa un signo',
      seLee: 'ese',
      queEs: '32 con objetos, 32 con `std::variant`, 16 en el array y 1 como orden.',
      unidad: 'bytes',
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 32,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'la memoria de la expresión',
    seLee: 'eme',
    unidad: 'bytes',
    queEs: 'Lo que se pide, sin lo que añada el asignador.',
    escala: 'logaritmica',
  },
  calcular: ({ n = 4, h = 16, s = 32 }) => n * h + (n - 1) * s,
  ejemplo: {
    valores: { n: 4, h: 16, s: 32 },
    desarrollo: ['4 · 16 + 3 · 32', '64 + 96', '160 bytes'],
  },
  limites:
    'Vale si todos los signos tienen dos lados. Un menos delante de un número añade un nodo y no añade ninguna hoja. Para contar también lo que pone el asignador, en esta máquina son 32 bytes por hoja y 48 por signo.',
  cita: { recurso: '15_lib_2014_nystrom_gpp_bytecode', lugar: '«The Interpreter pattern»' },
};

export default ecuacion;
