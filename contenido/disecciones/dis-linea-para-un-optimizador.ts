import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CLICK = {
  recurso: '06-1995-click-global-code-motion-global-value-numbering',
  lugar: '§1, págs. 246 y 247',
};

const LINEAS = `mitad.1 = div_e fuerza.1, 2
%13 = mul_e mitad.1, mitad.1 @11
`;

const en = (linea: number, columna: number, columnaFinal: number) =>
  [{ linea, columna, lineaFinal: linea, columnaFinal }] as const;

const diseccion: Diseccion = {
  id: 'dis-linea-para-un-optimizador',
  titulo: 'Lo que mira un optimizador en una línea',
  pregunta: '¿Qué hay que saber de una línea para poder quitarla o moverla?',
  gramatica: 'txt',
  texto: LINEAS,
  seLee:
    'La mitad es la fuerza entre dos. El resultado trece es la mitad por la mitad, y si no cabe, el programa falla en la línea once.',
  tramos: {
    sale: en(2, 1, 4),
    cuenta: en(2, 7, 29),
    'cuenta/operacion': en(2, 7, 12),
    'cuenta/datos': en(2, 13, 29),
    falla: en(2, 30, 33),
    division: en(1, 11, 28),
    'division/entre': en(1, 27, 28),
  },
  piezas: [
    {
      id: 'sale',
      padre: null,
      nombre: 'El nombre del resultado',
      categoria: 'implementacion',
      queEs: '`%13`, que solo se escribe aquí.',
      porQue: 'En forma SSA basta con buscarlo en las demás líneas para saber si alguien lo usa.',
      sinElla: 'No habría manera de usar el resultado.',
      termino: 'forma-ssa',
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: 'La cuenta',
      categoria: 'implementacion',
      queEs: 'La operación y sus datos, sin el nombre del resultado.',
      porQue: 'Dos líneas con la misma cuenta valen lo mismo, se llame como se llame lo que sale.',
      sinElla: 'La línea no haría nada.',
      termino: 'numeracion-de-valores',
      cita: CLICK,
    },
    {
      id: 'cuenta/operacion',
      padre: 'cuenta',
      nombre: 'La operación',
      categoria: 'implementacion',
      queEs: '`mul_e`, multiplicar dos enteros.',
      porQue: 'Dice si el orden de los datos importa y si puede fallar.',
    },
    {
      id: 'cuenta/datos',
      padre: 'cuenta',
      nombre: 'Los datos',
      categoria: 'implementacion',
      queEs: '`mitad.1`, dos veces.',
      porQue:
        'La línea tiene que ir detrás de la que los calcula. Si ninguno cambia en un bucle, ella tampoco.',
      sinElla: 'No habría nada que multiplicar.',
    },
    {
      id: 'falla',
      padre: null,
      nombre: 'La línea de L',
      categoria: 'norma',
      queEs: 'El 11 que habrá que enseñar si el producto no cabe en 64 bits.',
      porQue:
        'Con esta marca, la línea no se puede quitar aunque nadie use `%13`, ni subirla fuera de un bucle.',
      sinElla: 'El optimizador entendería que la cuenta nunca para el programa.',
    },
    {
      id: 'division',
      padre: null,
      nombre: 'Una división sin marca',
      categoria: 'implementacion',
      queEs: 'Dividir entre 2.',
      porQue: 'No hay ningún entero que al dividirlo entre 2 dé un error.',
    },
    {
      id: 'division/entre',
      padre: 'division',
      nombre: 'Entre qué se divide',
      categoria: 'implementacion',
      queEs: 'Un número que ya se sabe.',
      porQue:
        'Solo fallan el 0 y el −1. Con el −1, el menor de los enteros da uno que no cabe. Si aquí hubiera una variable, la línea llevaría la marca.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'division',
      hacia: 'cuenta/datos',
      explicacion: 'El resultado de la primera línea es el dato de la segunda.',
    },
    {
      tipo: 'controla',
      desde: 'division/entre',
      hacia: 'division',
      explicacion: 'Como es un 2, la división no lleva marca.',
    },
    {
      tipo: 'controla',
      desde: 'cuenta/operacion',
      hacia: 'falla',
      explicacion: 'Una comparación no llevaría la marca, porque siempre da un resultado.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuenta',
      hacia: 'sale',
      explicacion: 'Lo que da la cuenta se guarda con ese nombre.',
    },
  ],
  recorridos: [
    {
      id: 'tres-preguntas',
      titulo: 'Las preguntas de cada pase',
      pasos: [
        { pieza: 'cuenta', texto: 'Para no repetirla. ¿Se ha hecho ya esta cuenta con estos datos?' },
        { pieza: 'cuenta/datos', texto: 'Para sacarla de un bucle. ¿Cambia alguno dentro?' },
        { pieza: 'sale', texto: 'Para quitarla. ¿Lo usa alguien?' },
        { pieza: 'falla', texto: 'Y para las dos últimas, ¿se notaría si dejara de estar aquí?' },
      ],
    },
  ],
  fuentes: [CLICK],
};

export default diseccion;
