import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-alguna-lenta',
  titulo: 'Peticiones que se topan con algún servidor lento',
  tex: 'P = 1 - (1 - p)^n',
  seLee: 'Uno menos la probabilidad de que ninguno de los ene servidores vaya lento.',
  simbolos: [
    {
      id: 'p',
      tex: 'p',
      nombre: 'veces que un servidor va lento',
      seLee: 'pe',
      queEs: 'Con 0,01, una de cada cien.',
      unidad: null,
      minimo: 0.0001,
      maximo: 0.1,
      paso: 0.0001,
      inicial: 0.01,
      escala: 'logaritmica',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'servidores',
      seLee: 'ene',
      queEs: 'A cuántos hay que preguntar antes de poder contestar.',
      unidad: null,
      minimo: 1,
      maximo: 2000,
      paso: 1,
      inicial: 100,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'P',
    nombre: 'respuestas lentas',
    seLee: 'pe mayúscula',
    unidad: null,
    queEs: 'La parte de las peticiones que esperan a alguno que va lento.',
  },
  calcular: ({ p = 0.01, n = 100 }) => 1 - (1 - p) ** n,
  ejemplo: {
    valores: { p: 0.01, n: 100 },
    desarrollo: ['1 − (1 − 0,01)¹⁰⁰', '1 − 0,37', '0,63'],
  },
  limites:
    'Supone que cada servidor va lento por su cuenta. Si se atascan todos a la vez, porque comparten la red o porque hacen la copia de seguridad a la misma hora, la cuenta sale distinta.',
  cita: { recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm', lugar: 'p. 76' },
};

export default ecuacion;
