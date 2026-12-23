import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-entradas-para-cubrir',
  titulo: 'Cuántas traducciones hacen falta para cubrir una región',
  tex: 'E = \\left\\lceil \\dfrac{M \\cdot 2^{20}}{2^{p}} \\right\\rceil',
  seLee:
    'Las entradas son los bytes de la región divididos entre los bytes de una página, redondeando hacia arriba.',
  simbolos: [
    {
      id: 'M',
      tex: 'M',
      nombre: 'Memoria que se recorre',
      seLee: 'eme',
      queEs: 'El tamaño de la región que el programa toca una y otra vez, empezando en un límite de página.',
      unidad: 'MiB',
      minimo: 1,
      maximo: 65_536,
      paso: 1,
      inicial: 1024,
      escala: 'logaritmica',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'Bits de desplazamiento',
      seLee: 'pe',
      queEs:
        'Cuántos bits de la dirección se quedan dentro de la página. En x86-64 son 12 con páginas de 4 KiB, 21 con las de 2 MiB y 30 con las de 1 GiB. Los valores intermedios enseñan la forma de la curva y no son páginas de x86-64.',
      unidad: ['bit', 'bits'],
      minimo: 12,
      maximo: 30,
      paso: 1,
      inicial: 12,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'Entradas de TLB',
    seLee: 'e',
    unidad: null,
    queEs: 'Las traducciones distintas que hay que recordar para no volver a recorrer las tablas.',
    escala: 'logaritmica',
  },
  calcular: ({ M = 0, p = 12 }) => Math.ceil((M * 2 ** 20) / 2 ** p),
  ejemplo: {
    valores: { M: 32, p: 12 },
    desarrollo: [
      '32 MiB son 2^5 · 2^20 = 2^25 bytes.',
      'Una página de 4 KiB son 2^12 bytes.',
      '2^25 / 2^12 = 2^13 = 8192 entradas.',
      'La TLB de segundo nivel de un Zen 4 tiene 3072. No caben.',
      'Con p = 21 serían 2^25 / 2^21 = 2^4 = 16.',
    ],
  },
  limites:
    'Cuenta una entrada por página. Un procesador que junta varias páginas seguidas en una entrada, como Zen 4 o AArch64 con el bit de entradas contiguas, necesita menos. Y que haya sitio para todas no basta si la TLB no es totalmente asociativa, porque entonces pueden chocar en el mismo conjunto.',
  cita: { recurso: '03-paper-2002-navarro-superpages-2002', lugar: '§1, definición de TLB coverage' },
};

export default ecuacion;
