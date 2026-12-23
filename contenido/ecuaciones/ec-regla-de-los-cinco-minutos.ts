import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-regla-de-los-cinco-minutos',
  titulo: 'Cada cuánto tiene que usarse una página para merecer la memoria',
  tex: '\\tau = \\frac{A}{m \\cdot p}',
  seLee:
    'El tiempo es lo que cuesta dar un acceso por segundo, dividido por lo que cuesta un megabyte de memoria y por lo que mide la página.',
  simbolos: [
    {
      id: 'A',
      tex: 'A',
      nombre: 'precio de un acceso por segundo',
      seLee: 'a',
      queEs:
        'Lo que vale un disco, repartido entre los accesos sueltos que da por segundo. Uno de 1000 dólares que da 40 sale a 25 dólares cada uno.',
      unidad: '$',
      minimo: 0.001,
      maximo: 100,
      paso: 0.001,
      inicial: 25,
      escala: 'logaritmica',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'precio de la memoria',
      seLee: 'eme',
      queEs: 'Lo que cuesta un megabyte de memoria. Si baja, compensa guardar páginas que se usan menos.',
      unidad: '$/MB',
      minimo: 0.001,
      maximo: 1000,
      paso: 0.001,
      inicial: 100,
      escala: 'logaritmica',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'tamaño de la página',
      seLee: 'pe',
      queEs: 'Lo que ocupa en la memoria aquello que se trae del disco en un acceso.',
      unidad: 'MB',
      minimo: 0.001,
      maximo: 0.064,
      paso: 0.001,
      inicial: 0.004,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: '\\tau',
    nombre: 'tiempo entre dos usos',
    seLee: 'tau',
    unidad: 's',
    queEs:
      'El tiempo entre dos usos con el que da igual tenerla en la memoria que en el disco. Si se usa más a menudo, sale más barata en la memoria.',
  },
  calcular: ({ A = 25, m = 100, p = 0.004 }) => A / (m * p),
  ejemplo: {
    valores: { A: 25, m: 100, p: 0.004 },
    desarrollo: [
      'Una página de 4 kB son 0,004 MB, y en la memoria de 1995 costaba 100 · 0,004 = 0,4 dólares.',
      'Pedirla al disco una vez por segundo costaba 25 dólares. Pedirla cada τ segundos, 25 / τ.',
      'Las dos cosas cuestan lo mismo cuando 25 / τ = 0,4, o sea, τ = 62,5 segundos.',
    ],
  },
  limites:
    'Solo compara precios de compra. No cuenta la electricidad, ni lo que tarda en contestar cada uno, y supone que al disco le faltan accesos y le sobra sitio. Si lo que se llena es el disco, los accesos salen gratis.',
  cita: { recurso: '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree', lugar: '§3.1, p. 12' },
};

export default ecuacion;
