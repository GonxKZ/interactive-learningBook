import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-paquetes-por-segundo',
  titulo: 'Cada cuánto llega un paquete',
  tex: 't = \\frac{8 \\cdot (b + 38)}{v}',
  seLee:
    'Los bytes del paquete más los 38 que le añade Ethernet, por ocho para tenerlos en bits, entre los bits que pasan cada nanosegundo.',
  simbolos: [
    {
      id: 'bytes',
      tex: 'b',
      nombre: 'lo que ocupa el paquete',
      seLee: 'be',
      queEs: 'El paquete de IP entero, con su cabecera.',
      unidad: ['byte', 'bytes'],
      minimo: 46,
      maximo: 9000,
      paso: 1,
      inicial: 100,
      escala: 'logaritmica',
    },
    {
      id: 'enlace',
      tex: 'v',
      nombre: 'la velocidad del enlace',
      seLee: 'uve',
      queEs: 'Un gigabit por segundo es un bit cada nanosegundo.',
      unidad: 'Gb/s',
      minimo: 1,
      maximo: 400,
      paso: 1,
      inicial: 10,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo entre dos paquetes',
    seLee: 'te',
    unidad: 'ns',
    queEs:
      'Con el enlace lleno, lo que hay para decidir qué se hace con uno antes de que llegue el siguiente.',
  },
  calcular: ({ bytes = 100, enlace = 10 }) => (8 * (bytes + 38)) / enlace,
  ejemplo: {
    valores: { bytes: 100, enlace: 10 },
    desarrollo: ['100 + 38 = 138 bytes', '138 × 8 = 1104 bits', '1104 / 10 = 110,4 ns'],
  },
  limites:
    'Los 38 bytes son la pausa entre tramas, el preámbulo, las dos direcciones de Ethernet y la comprobación del final. Por debajo de 46 bytes Ethernet rellena, y el tiempo ya no baja.',
  cita: {
    recurso: '16_pap_2016_eisenbud_maglev_software_load_balancer_nsdi',
    lugar: '§3.2, p. 5',
  },
};

export default ecuacion;
