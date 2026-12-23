import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-pixeles-de-un-error',
  titulo: 'Los píxeles que se aparta una malla basta',
  tex: 'p = \\frac{e \\cdot a}{v}',
  seLee:
    'Lo que se aparta la malla, por los píxeles que tiene de alto la pantalla, entre los metros que caben en ese alto.',
  simbolos: [
    {
      id: 'e',
      tex: 'e',
      nombre: 'lo que se aparta',
      seLee: 'e',
      queEs: 'La distancia de la malla buena a la basta, donde más se separan.',
      unidad: 'm',
      minimo: 0.0001,
      maximo: 1,
      paso: 0.0001,
      inicial: 0.0721,
      escala: 'logaritmica',
    },
    {
      id: 'a',
      tex: 'a',
      nombre: 'el alto de la pantalla',
      seLee: 'a',
      queEs: 'Las filas de píxeles.',
      unidad: 'píxeles',
      minimo: 240,
      maximo: 4320,
      paso: 60,
      inicial: 1080,
      escala: 'lineal',
    },
    {
      id: 'v',
      tex: 'v',
      nombre: 'lo que cabe de arriba abajo',
      seLee: 'uve',
      queEs: 'Los metros que se ven a esa distancia. Crece al alejarse y mengua al mirar por un catalejo.',
      unidad: 'm',
      minimo: 0.1,
      maximo: 1000,
      paso: 0.1,
      inicial: 93.3,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'p',
    nombre: 'lo que se nota',
    seLee: 'pe',
    unidad: 'píxeles',
    queEs: 'Si no llega a uno, no se distingue de la buena.',
    escala: 'logaritmica',
  },
  calcular: ({ e = 0.0721, a = 1080, v = 93.3 }) => (e * a) / v,
  ejemplo: {
    valores: { e: 0.0721, a: 1080, v: 93.3 },
    desarrollo: ['0,0721 · 1080 / 93,3', '77,868 / 93,3', '0,83 píxeles'],
  },
  limites:
    'Supone que el sitio donde más se aparta está de cara y en el borde, que es el peor caso. No dice nada de la luz, que puede cambiar aunque la forma no lo haga.',
  cita: { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 63 y 67' },
};

export default ecuacion;
