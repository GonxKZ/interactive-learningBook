import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-cuando-preguntar',
  titulo: 'Los grupos que tienen que estar tapados para que preguntar compense',
  tex: 't = \\frac{q}{n \\cdot d}',
  seLee: 'Lo que cuesta preguntar por un grupo, entre lo que cuesta dibujarlo entero.',
  simbolos: [
    {
      id: 'q',
      tex: 'q',
      nombre: 'preguntar',
      seLee: 'cu',
      queEs: 'Lo que gasta la CPU en una consulta, sin contar la espera.',
      unidad: 'µs',
      minimo: 0.1,
      maximo: 20,
      paso: 0.1,
      inicial: 1.5,
      escala: 'logaritmica',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'los objetos del grupo',
      seLee: 'ene',
      queEs: 'Con una pregunta se decide sobre todos.',
      unidad: null,
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
    {
      id: 'd',
      tex: 'd',
      nombre: 'dibujar uno',
      seLee: 'de',
      queEs: 'Lo que se ahorra por cada objeto que está tapado.',
      unidad: 'µs',
      minimo: 0.1,
      maximo: 20,
      paso: 0.1,
      inicial: 1,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'la parte de los grupos que tiene que estar tapada',
    seLee: 'te',
    unidad: null,
    queEs: 'Si pasa de 1, preguntar no compensa nunca.',
    escala: 'logaritmica',
  },
  calcular: ({ q = 1.5, n = 4, d = 1 }) => q / (n * d),
  ejemplo: { valores: { q: 1.5, n: 4, d: 1 }, desarrollo: ['1,5 / (4 · 1)', '1,5 / 4', '0,375'] },
  limites:
    'Cuenta solo la CPU y supone que nadie espera la respuesta. Si se espera, a preguntar hay que sumarle el retraso de la GPU, que suele ser mucho mayor que todo lo demás. Tampoco cuenta los píxeles de la caja.',
  cita: { recurso: '15_lib_2005_nvidia_gpugems2_ch06_hardware_occlusion_queries', lugar: '§6.4.5' },
};

export default ecuacion;
