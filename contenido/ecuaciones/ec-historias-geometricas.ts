import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-historias-geometricas',
  titulo: 'Cuánto mira hacia atrás cada tabla',
  tex: 'L(i) = \\left\\lfloor \\alpha^{\\,i-1} \\cdot L(1) + \\frac{1}{2} \\right\\rfloor',
  seLee:
    'La historia de la tabla i es alfa elevado a i menos uno, por la historia de la primera tabla, redondeado al entero más cercano.',
  simbolos: [
    {
      id: 'alfa',
      tex: '\\alpha',
      nombre: 'razón',
      seLee: 'alfa',
      queEs: 'Por cuánto se multiplica la longitud al pasar de una tabla a la siguiente.',
      unidad: null,
      minimo: 1.1,
      maximo: 3,
      paso: 0.1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'i',
      tex: 'i',
      nombre: 'número de tabla',
      seLee: 'i',
      queEs: 'Qué tabla es, empezando en 1. La tabla 0 no usa historia y no entra en la fórmula.',
      unidad: null,
      minimo: 1,
      maximo: 12,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'primera',
      tex: 'L(1)',
      nombre: 'historia de la primera',
      seLee: 'ele de uno',
      queEs: 'Cuántos resultados mira la tabla de historia más corta.',
      unidad: 'resultados',
      minimo: 1,
      maximo: 8,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'L(i)',
    nombre: 'historia de la tabla',
    seLee: 'ele de i',
    unidad: 'resultados',
    queEs:
      'Cuántos de los últimos resultados usa esa tabla. Sumar un medio y quitar los decimales es redondear, porque no hay medios resultados.',
  },
  calcular: ({ alfa = 2, i = 4, primera = 2 }) => Math.floor(alfa ** (i - 1) * primera + 0.5),
  ejemplo: {
    valores: { alfa: 2, i: 7, primera: 2 },
    desarrollo: ['⌊2⁶ · 2 + 1/2⌋', '⌊128,5⌋', '128'],
  },
  limites:
    'Solo dice cuánta historia mira cada tabla, y no cuántas entradas tiene ni si acertará. Añadir tablas deja de servir pronto. En las pruebas de los autores, con más de ocho no se ganaba nada apreciable.',
  cita: { recurso: 'seznec-michaud-2006-tage', lugar: '§3.1, p. 5' },
};

export default ecuacion;
