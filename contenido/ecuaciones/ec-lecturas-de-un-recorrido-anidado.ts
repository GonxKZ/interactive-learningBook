import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lecturas-de-un-recorrido-anidado',
  titulo: 'Lo que hay que leer antes de llegar al dato',
  tex: 'L = (g + 1)(h + 1) - 1',
  seLee: 'Las lecturas son ge más uno por hache más uno, menos uno.',
  simbolos: [
    {
      id: 'g',
      tex: 'g',
      nombre: 'niveles del invitado',
      seLee: 'ge',
      queEs:
        'Cuántas tablas suyas hay que bajar. Son 4 en x86-64 con páginas de 4 KiB, 5 con direcciones de 57 bits y 3 con páginas de 2 MiB. El 1 que se le suma es la dirección del dato, que también es «física».',
      unidad: null,
      minimo: 1,
      maximo: 5,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'h',
      tex: 'h',
      nombre: 'niveles del anfitrión',
      seLee: 'hache',
      queEs:
        'Cuántas tablas del hipervisor hay que bajar para saber dónde está una página «física». El 1 que se le suma es la lectura que se quería hacer.',
      unidad: null,
      minimo: 0,
      maximo: 5,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'L',
    nombre: 'lecturas de tablas',
    seLee: 'ele',
    unidad: null,
    queEs:
      'Entradas que hay que leer si no hay ninguna guardada. El menos uno es la lectura del propio dato.',
  },
  calcular: ({ g = 4, h = 4 }) => (g + 1) * (h + 1) - 1,
  ejemplo: {
    valores: { g: 2, h: 1 },
    desarrollo: [
      'Un invitado con dos niveles y un hipervisor con uno solo.',
      'La primera tabla del invitado: una lectura para saber dónde está y otra para leerla. Van 2.',
      'La segunda tabla, lo mismo. Van 4.',
      'La dirección del dato: una lectura para traducirla. Van 5.',
      '(2 + 1) × (1 + 1) − 1 = 5.',
    ],
  },
  limites:
    'Es el peor caso, con la TLB y todas las demás cachés de traducción vacías. Si `h` es 0 no hay hipervisor y queda `g`, el recorrido de siempre.',
  cita: { recurso: '03-especificacion-2017-intel-5level-wp', lugar: '§1.3, pág. 14' },
};

export default ecuacion;
