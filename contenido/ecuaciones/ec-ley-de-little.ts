import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-ley-de-little',
  titulo: 'La ley de Little',
  tex: 'L = \\lambda \\, W',
  seLee: 'Los que hay dentro, de media, son los que llegan por segundo por los segundos que está cada uno.',
  simbolos: [
    {
      id: 'llegan',
      tex: '\\lambda',
      nombre: 'los que llegan',
      seLee: 'lambda',
      queEs: 'Cuántos entran por segundo, de media. A la larga son los mismos que salen.',
      unidad: 'por segundo',
      minimo: 1,
      maximo: 10000,
      paso: 1,
      inicial: 300,
      escala: 'logaritmica',
    },
    {
      id: 'tarda',
      tex: 'W',
      nombre: 'lo que está dentro cada uno',
      seLee: 'uve doble',
      queEs: 'Desde que entra hasta que sale, de media, contando la espera.',
      unidad: ['segundo', 'segundos'],
      minimo: 0.001,
      maximo: 10,
      paso: 0.001,
      inicial: 0.04,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'L',
    nombre: 'los que hay dentro',
    seLee: 'ele',
    unidad: null,
    queEs: 'Cuántos te encontrarías dentro si miraras en un momento cualquiera, de media.',
    escala: 'logaritmica',
  },
  calcular: ({ llegan = 1, tarda = 1 }) => llegan * tarda,
  ejemplo: {
    valores: { llegan: 200, tarda: 0.05 },
    desarrollo: [
      'Llegan 200 peticiones por segundo y cada una está 0,05 segundos dentro.',
      '200 por 0,05 son 10.',
      'De media hay 10 a la vez, y si cada una ocupa un hilo hacen falta 10 hilos.',
    ],
  },
  limites:
    'Vale para medias y para un rato largo, en el que lo que entra acaba saliendo. Si la cola no para de crecer no hay media que valga. No dice cómo se reparten las esperas, ni si alguien está esperando mucho más que los demás.',
  cita: { recurso: '09-2023-jep-444-virtual-threads', lugar: '«The thread-per-request style»' },
};

export default ecuacion;
