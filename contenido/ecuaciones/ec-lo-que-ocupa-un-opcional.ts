import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-ocupa-un-opcional',
  titulo: 'Un vector de opcionales en C++',
  tex: 'M = n \\cdot \\left( t + a \\right)',
  seLee: 'El número de elementos por lo que ocupa cada uno, que es lo del valor más una vez su alineación.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'los elementos',
      seLee: 'ene',
      queEs: 'Cuántos opcionales hay en el vector, tengan algo o no.',
      unidad: ['opcional', 'opcionales'],
      minimo: 1,
      maximo: 1000000,
      paso: 1,
      inicial: 1000000,
      escala: 'logaritmica',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'lo que ocupa el valor',
      seLee: 'te',
      queEs: 'El `sizeof` de lo que se guarda. 8 en un `double` y 32 en un `std::string`.',
      unidad: ['byte', 'bytes'],
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
    {
      id: 'a',
      tex: 'a',
      nombre: 'su alineación',
      seLee: 'a',
      queEs:
        'De cuánto tiene que ser múltiplo su dirección. 1 en un `bool`, 4 en un `int` y 8 en un `double`.',
      unidad: ['byte', 'bytes'],
      minimo: 1,
      maximo: 16,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'la memoria del vector',
    seLee: 'eme',
    unidad: ['byte', 'bytes'],
    queEs: 'Lo que ocupan los elementos. Sin opcionales serían n · t.',
    escala: 'logaritmica',
  },
  calcular: ({ n = 1000000, t = 8, a = 8 }) => n * (t + a),
  ejemplo: {
    valores: { n: 1000, t: 8, a: 8 },
    desarrollo: ['1000 · (8 + 8)', '1000 · 16', '16\u202f000 bytes'],
  },
  limites:
    'El `bool` ocupa un byte, y el resto de la alineación es relleno. Sale una alineación justa porque el tamaño de un tipo es siempre múltiplo de la suya, así que la alineación solo puede ser 1, 2, 4, 8 o 16, y tiene que dividir a t. Un tipo hecho a mano puede esconder la marca en un valor que no use. En Rust lo hace el compilador cuando el tipo lo permite.',
  cita: { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2, «Aggregates and Unions», p. 19' },
};

export default ecuacion;
