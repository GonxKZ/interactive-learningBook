import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-preguntas-por-cambio',
  titulo: 'Cuántas preguntas tiene que haber por cada cambio para que compense la tabla de totales',
  tex: 'q = \\frac{\\frac{n}{2} - \\left(\\frac{\\log_2 n}{2} + 1\\right)}{\\log_2 n - 2}',
  seLee:
    'Arriba, las casillas de más que toca la tabla de totales en cada cambio. Abajo, las que se ahorra en cada pregunta. Las dos son medias, comparando con un árbol de Fenwick.',
  simbolos: [
    {
      id: 'elementos',
      tex: 'n',
      nombre: 'los elementos',
      seLee: 'ene',
      queEs: 'Cuántos números hay en la lista.',
      unidad: 'elementos',
      minimo: 16,
      maximo: 1000000000,
      paso: 1,
      inicial: 525600,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'q',
    nombre: 'las preguntas',
    seLee: 'cu',
    unidad: 'preguntas por cambio',
    queEs: 'Con más preguntas que estas por cada cambio, la tabla de totales toca menos casillas.',
  },
  calcular: ({ elementos = 525600 }) =>
    (elementos / 2 - (Math.log2(elementos) / 2 + 1)) / (Math.log2(elementos) - 2),
  ejemplo: {
    valores: { elementos: 525600 },
    desarrollo: [
      'Un cambio en la tabla de totales toca la mitad de las casillas, 262 800. En el árbol, unas 10,5.',
      'Una pregunta en la tabla lee 2. En el árbol son dos sumas, unas 19 casillas.',
      'Cada cambio pierde 262 789,5 y cada pregunta gana 17.',
      'Hacen falta unas 15 455 preguntas por cada cambio.',
    ],
  },
  limites:
    'Cuenta casillas, y no tiempo. Las de la tabla están seguidas y se corrigen de ocho en ocho, así que en un procesador el cambio sale bastante más barato de lo que dice aquí.',
  cita: { recurso: 'fenwick-1993-bit-tr88', lugar: 'lo que cuesta leer y cambiar, pp. 3-4' },
};

export default ecuacion;
