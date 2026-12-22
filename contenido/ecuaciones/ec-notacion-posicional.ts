import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const cifra = (lugar: number, inicial: number): Ecuacion['simbolos'][0] => ({
  id: `a${String(lugar)}`,
  tex: `a_${String(lugar)}`,
  nombre: `cifra del lugar ${String(lugar)}`,
  seLee: `a sub ${String(lugar)}`,
  queEs:
    lugar === 0
      ? 'La cifra de la derecha. Pesa 1 en cualquier base.'
      : `La cifra que está ${String(lugar)} ${lugar === 1 ? 'puesto' : 'puestos'} a la izquierda de la última.`,
  unidad: null,
  minimo: 0,
  maximo: 1,
  paso: 1,
  inicial,
  escala: 'lineal',
});

const ecuacion: Ecuacion = {
  id: 'ec-notacion-posicional',
  titulo: 'Cuánto vale una fila de cuatro cifras',
  tex: 'N = a_3 \\cdot b^3 + a_2 \\cdot b^2 + a_1 \\cdot b + a_0',
  seLee:
    'El número es la cifra del lugar tres por la base al cubo, más la del lugar dos por la base al cuadrado, más la del lugar uno por la base, más la última.',
  simbolos: [
    {
      id: 'b',
      tex: 'b',
      nombre: 'base',
      seLee: 'be',
      queEs:
        'Cuántas cifras distintas hay. Es también lo que se multiplica el peso al pasar de un lugar al siguiente.',
      unidad: null,
      minimo: 2,
      maximo: 16,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    cifra(3, 1),
    cifra(2, 1),
    cifra(1, 0),
    cifra(0, 1),
  ],
  resultado: {
    tex: 'N',
    nombre: 'número',
    seLee: 'ene',
    unidad: null,
    queEs: 'El número que está escrito, dicho en decimal.',
  },
  calcular: ({ b = 2, a3 = 0, a2 = 0, a1 = 0, a0 = 0 }) => ((a3 * b + a2) * b + a1) * b + a0,
  ejemplo: {
    valores: { b: 2, a3: 1, a2: 1, a1: 0, a0: 1 },
    desarrollo: ['1 · 2³ + 1 · 2² + 0 · 2 + 1', '8 + 4 + 0 + 1', '13'],
  },
  limites:
    'Cada cifra tiene que ser menor que la base. Aquí solo se ponen ceros y unos, que son cifras en todas las bases, para que se vea cambiar el número sin cambiar lo escrito.',
  cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.4.4.2, párr. 5' },
};

export default ecuacion;
