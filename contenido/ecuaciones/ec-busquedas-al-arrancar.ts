import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-busquedas-al-arrancar',
  titulo: 'El trabajo de unir un programa con sus bibliotecas',
  tex: 'w = R + n \\, r',
  seLee:
    'El trabajo es el número de casillas a las que solo hay que sumar una dirección, más el número de archivos cargados por el número de nombres que hay que buscar.',
  simbolos: [
    {
      id: 'R',
      tex: 'R',
      nombre: 'relativas',
      seLee: 'erre mayúscula',
      queEs: 'Las relocalizaciones sin nombre, que solo suman la dirección de carga.',
      unidad: ['relocalización', 'relocalizaciones'],
      minimo: 1,
      maximo: 1_000_000,
      paso: 1,
      inicial: 319_774,
      escala: 'logaritmica',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'archivos',
      seLee: 'ene',
      queEs: 'El ejecutable y las bibliotecas compartidas que se cargan con él.',
      unidad: ['archivo', 'archivos'],
      minimo: 1,
      maximo: 200,
      paso: 1,
      inicial: 17,
      escala: 'lineal',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'con nombre',
      seLee: 'erre minúscula',
      queEs: 'Las relocalizaciones que piden buscar un símbolo.',
      unidad: ['nombre', 'nombres'],
      minimo: 1,
      maximo: 100_000,
      paso: 1,
      inicial: 20_516,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'w',
    nombre: 'operaciones',
    seLee: 'uve doble',
    unidad: ['operación', 'operaciones'],
    queEs:
      'Cuántas sumas y cuántas búsquedas en una tabla se harían si cada nombre se buscara en todos los archivos.',
    escala: 'logaritmica',
  },
  calcular: ({ R = 0, n = 0, r = 0 }) => R + n * r,
  ejemplo: {
    valores: { R: 319_774, n: 17, r: 20_516 },
    desarrollo: [
      '`clang --version` tiene 319 774 relativas y 20 516 con nombre.',
      'Se cargan el ejecutable y otros 16 archivos, 17 en total.',
      '17 · 20 516 = 348 772.',
      '319 774 + 348 772 = 668 546.',
    ],
  },
  limites:
    'Es una cuenta por arriba. La búsqueda se para en el primer archivo que tenga el nombre, y glibc recuerda las últimas respuestas. Tampoco todas las operaciones cuestan lo mismo. Una búsqueda en una tabla hash son varias lecturas, y una relativa, una suma. Sirve para ver que el número de archivos multiplica solo a los nombres.',
  cita: { recurso: '03-especificacion-2011-drepper-dsohowto', lugar: '§1.5, p. 5' },
};

export default ecuacion;
