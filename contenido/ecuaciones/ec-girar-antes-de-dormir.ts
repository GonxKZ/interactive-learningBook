import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-girar-antes-de-dormir',
  titulo: 'Cuántas veces más se paga que sabiendo lo que iba a durar',
  tex: 'R = \\frac{\\min(e, g) + [e > g]\\, c}{\\min(e, c)}',
  seLee:
    'Arriba, lo que se paga. Se gira hasta que se suelta o hasta cansarse, lo que llegue antes, y si se ha llegado a dormir se suma lo que cuesta. El corchete vale 1 cuando lo de dentro es verdad y 0 cuando no. Abajo, lo mejor que se podría haber hecho.',
  simbolos: [
    {
      id: 'e',
      tex: 'e',
      nombre: 'espera',
      seLee: 'e',
      queEs: 'Lo que tarda en soltarse el cerrojo desde que se llega. Al llegar no se sabe.',
      unidad: 'µs',
      minimo: 0.1,
      maximo: 1000,
      paso: 0.1,
      inicial: 6,
      escala: 'logaritmica',
    },
    {
      id: 'g',
      tex: 'g',
      nombre: 'giro',
      seLee: 'ge',
      queEs: 'Lo que se está dispuesto a girar antes de dormirse. Es lo único que se puede elegir.',
      unidad: 'µs',
      minimo: 0.1,
      maximo: 1000,
      paso: 0.1,
      inicial: 5,
      escala: 'logaritmica',
    },
    {
      id: 'c',
      tex: 'c',
      nombre: 'dormir y despertar',
      seLee: 'ce',
      queEs: 'Lo que se pierde en dejar el procesador y volver a tenerlo.',
      unidad: 'µs',
      minimo: 0.1,
      maximo: 100,
      paso: 0.1,
      inicial: 5,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'R',
    nombre: 'veces lo mejor posible',
    seLee: 'erre',
    unidad: null,
    queEs: 'Con un 1 se ha acertado. Con un 2 se ha pagado el doble que quien lo hubiera sabido.',
  },
  calcular: ({ e = 1, g = 1, c = 1 }) => (e <= g ? e : g + c) / Math.min(e, c),
  ejemplo: {
    valores: { e: 6, g: 5, c: 5 },
    desarrollo: ['6 > 5, y se paga 5 + 5 = 10', 'mín(6, 5) = 5', '10 / 5 = 2'],
  },
  limites:
    'Cuenta lo que pierde quien espera. No cuenta que, mientras gira, ocupa un procesador que otro podría estar usando, ni que dormir cuesta unas veces más y otras menos.',
  cita: { recurso: 'mit-6172-2018-lec16', lugar: 'diapositiva 19' },
};

export default ecuacion;
