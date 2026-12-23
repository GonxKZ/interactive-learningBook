import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-comprobar-solo-al-final',
  titulo: 'Cuántos paquetes hay que mandar si solo se comprueba al final',
  tex: 'E = \\frac{N}{\\left(1 - p\\right)^{N}}',
  seLee:
    'Los paquetes que se mandan de media son los que tiene el archivo, divididos entre la probabilidad de que lleguen todos.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'paquetes del archivo',
      seLee: 'ene',
      queEs: 'En cuántos paquetes va partido. Con unos 1400 bytes en cada uno, un megabyte son unos 700.',
      unidad: null,
      minimo: 1,
      maximo: 2000,
      paso: 1,
      inicial: 300,
      escala: 'logaritmica',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'pérdida',
      seLee: 'pe',
      queEs: 'Qué parte de los paquetes se pierde. 0,01 es uno de cada cien.',
      unidad: null,
      minimo: 0.0001,
      maximo: 0.1,
      paso: 0.0001,
      inicial: 0.01,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'paquetes enviados',
    seLee: 'e',
    unidad: null,
    queEs: 'La media de los que se mandan hasta que una copia llega entera.',
  },
  calcular: ({ N = 1, p = 0 }) => N / (1 - p) ** N,
  ejemplo: {
    valores: { N: 300, p: 0.01 },
    desarrollo: [
      'Un paquete llega 99 veces de cada 100.',
      'Trescientos seguidos, 0,99 elevado a 300, que es 0,049. Una copia de cada veinte.',
      'Hacen falta unas veinte copias de 300 paquetes. La cuenta exacta da 6117.',
    ],
  },
  limites:
    'Supone que cada paquete se pierde por su cuenta y que cada vez se manda el archivo entero, sin parar al primer fallo. Repitiendo solo el que falta serían N / (1 − p), que con uno de cada cien son 303.',
  cita: {
    recurso: '16_pap_1984_saltzer_reed_clark_end_to_end_arguments_system_design',
    lugar: 'p. 4',
  },
};

export default ecuacion;
