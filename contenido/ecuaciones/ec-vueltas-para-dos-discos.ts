import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-vueltas-para-dos-discos',
  titulo: 'Cuántas vueltas necesitan dos discos',
  tex: 'k = \\frac{\\ln(100 / e)}{\\ln\\left((r + 1) / r\\right)}',
  seLee:
    'Las vueltas son las veces que hay que multiplicar por erre partido por erre más uno para que solo quede el error que admites.',
  simbolos: [
    {
      id: 'r',
      tex: 'r',
      nombre: 'cuántas veces pesa más el de arriba',
      seLee: 'erre',
      queEs: 'La masa del disco de arriba partida por la del de abajo. Con 0,1, el de arriba es el ligero.',
      unidad: 'veces',
      minimo: 0.1,
      maximo: 100,
      paso: 0.1,
      inicial: 10,
      escala: 'logaritmica',
    },
    {
      id: 'e',
      tex: 'e',
      nombre: 'el error que admites',
      seLee: 'e',
      queEs: 'Lo que le puede faltar a un contacto, en tanto por ciento de lo que tendría que empujar.',
      unidad: '%',
      minimo: 0.5,
      maximo: 50,
      paso: 0.5,
      inicial: 5,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'k',
    nombre: 'las vueltas que hacen falta',
    seLee: 'ka',
    unidad: 'vueltas',
    queEs: 'Las vueltas son enteras, así que se redondea hacia arriba.',
  },
  calcular: ({ r = 10, e = 5 }) => Math.log(100 / e) / Math.log((r + 1) / r),
  ejemplo: {
    valores: { r: 10, e: 5 },
    desarrollo: ['ln(100 / 5) / ln(11 / 10)', '2,996 / 0,0953', '31,4, que son 32 vueltas'],
  },
  limites:
    'Es exacta para dos discos, resolviendo primero el contacto del suelo y empezando desde cero. Con más discos hacen falta muchas más vueltas. Con el arranque en caliente no se empieza desde cero, y la cuenta es otra.',
  cita: { recurso: '15_pap_2014_catto_understanding_constraints_gdc', lugar: 'pp. 24 y 30' },
};

export default ecuacion;
