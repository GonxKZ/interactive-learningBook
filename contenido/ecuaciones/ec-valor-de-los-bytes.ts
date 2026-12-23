import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const byte = (lugar: number, inicial: number): Ecuacion['simbolos'][0] => ({
  id: `b${String(lugar)}`,
  tex: `b_${String(lugar)}`,
  nombre: `byte ${String(lugar)}`,
  seLee: `be sub ${String(lugar)}`,
  queEs:
    lugar === 0
      ? 'El byte de la dirección más baja. En little-endian cuenta unidades.'
      : `El byte que está ${String(lugar)} ${lugar === 1 ? 'dirección' : 'direcciones'} más arriba que el primero.`,
  unidad: null,
  minimo: 0,
  maximo: 255,
  paso: 1,
  inicial,
  escala: 'lineal',
});

const ecuacion: Ecuacion = {
  id: 'ec-valor-de-los-bytes',
  titulo: 'Cuánto valen cuatro bytes leídos en little-endian',
  tex: 'N = b_0 + b_1 \\cdot 256 + b_2 \\cdot 256^2 + b_3 \\cdot 256^3',
  seLee:
    'El número es el byte cero, más el byte uno por doscientos cincuenta y seis, más el byte dos por doscientos cincuenta y seis al cuadrado, más el byte tres por doscientos cincuenta y seis al cubo.',
  simbolos: [byte(0, 80), byte(1, 0), byte(2, 0), byte(3, 0)],
  resultado: {
    tex: 'N',
    nombre: 'número',
    seLee: 'ene',
    unidad: null,
    queEs: 'El entero sin signo de 32 bits que lee la máquina.',
    escala: 'logaritmica',
  },
  calcular: ({ b0 = 0, b1 = 0, b2 = 0, b3 = 0 }) => ((b3 * 256 + b2) * 256 + b1) * 256 + b0,
  ejemplo: {
    valores: { b0: 103, b1: 69, b2: 35, b3: 1 },
    desarrollo: [
      '103 + 69 · 256 + 35 · 256² + 1 · 256³',
      '103 + 17 664 + 2 293 760 + 16 777 216',
      '19 088 743',
    ],
  },
  limites:
    'Es la lectura sin signo. En big-endian los pesos van al revés, y el que se multiplica por 256³ es el byte de la dirección más baja.',
  cita: { recurso: 'riscv-2026-isa-spec', lugar: '§2.1.6, pág. 37' },
};

export default ecuacion;
