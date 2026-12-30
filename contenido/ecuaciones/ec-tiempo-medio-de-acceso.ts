import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-medio-de-acceso',
  titulo: 'Lo que cuesta un acceso, de media',
  tex: 't = a + f \\cdot p',
  seLee:
    'El tiempo medio es lo que cuesta un acierto más la parte de los accesos que falla, multiplicada por lo que se pierde en cada fallo.',
  simbolos: [
    {
      id: 'a',
      tex: 'a',
      nombre: 'tiempo de un acierto',
      seLee: 'a',
      queEs:
        'Lo que tarda la caché en mirar si tiene la línea y entregar el dato. Se paga siempre, también cuando se falla, porque primero hay que mirar.',
      unidad: ['ciclo', 'ciclos'],
      minimo: 1,
      maximo: 20,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'tasa de fallos',
      seLee: 'efe',
      queEs: 'Fallos divididos entre accesos. Un 3 % es 0,03. Lo que falta hasta 1 es la tasa de aciertos.',
      unidad: null,
      minimo: 0,
      maximo: 1,
      paso: 0.001,
      inicial: 0.03,
      escala: 'lineal',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'penalización por fallo',
      seLee: 'pe',
      queEs: 'Lo que se espera de más cuando la línea no está y hay que traerla de la memoria de detrás.',
      unidad: ['ciclo', 'ciclos'],
      minimo: 1,
      maximo: 500,
      paso: 1,
      inicial: 400,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo medio de acceso',
    seLee: 'te',
    unidad: ['ciclo', 'ciclos'],
    queEs: 'Lo que cuesta un acceso cualquiera, si se reparten los fallos entre todos.',
  },
  calcular: ({ a = 4, f = 0.03, p = 400 }) => a + f * p,
  ejemplo: {
    valores: { a: 4, f: 0.05, p: 14 },
    desarrollo: ['4 + 0,05 · 14', '4 + 0,7', '4,7'],
  },
  limites:
    'Es una media, y hace como si los accesos fueran uno detrás de otro. Un núcleo fuera de orden pide varias líneas a la vez y sigue trabajando mientras llegan, así que el programa puede perder mucho menos. Si cada acceso depende del anterior, como en el círculo de los nueve datos, la cuenta se acerca mucho más, aunque el noveno dato, como verás, cuesta algo de más.',
  cita: { recurso: 'cmu-15213-2015-12-cache-memories', lugar: 'pp. 18 y 19' },
};

export default ecuacion;
