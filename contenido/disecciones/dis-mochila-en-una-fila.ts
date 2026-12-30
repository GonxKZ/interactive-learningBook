import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const DPV = 'dpv-2006-ch06';

/** Un trozo de una línea: de la primera columna a la que va justo detrás de la última. */
const de = (linea: number, columna: number, columnaFinal: number): Tramo => ({
  linea,
  columna,
  lineaFinal: linea,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-mochila-en-una-fila',
  titulo: 'Una cosa más en la mochila',
  pregunta: '¿Por qué hay que ir de más peso a menos?',
  gramatica: 'cpp',
  texto: 'for (int w = W; w >= pesa; w--)\n    mejor[w] = max(mejor[w], mejor[w - pesa] + vale);\n',
  seLee:
    'Para cada peso, desde el que cabe hasta el de la cosa y bajando de uno en uno, lo mejor es el mayor entre lo que ya había y lo que había con ese peso de menos, más lo que vale la cosa.',
  tramos: {
    bucle: [de(1, 1, 32)],
    'bucle/empieza': [de(1, 6, 15)],
    'bucle/acaba': [de(1, 17, 26)],
    'bucle/baja': [de(1, 28, 31)],
    cuenta: [de(2, 5, 54)],
    'cuenta/nuevo': [de(2, 5, 13)],
    'cuenta/sin': [de(2, 20, 28)],
    'cuenta/con': [de(2, 30, 52)],
    'cuenta/con/hueco': [de(2, 30, 45)],
    'cuenta/con/vale': [de(2, 48, 52)],
  },
  piezas: [
    {
      id: 'bucle',
      padre: null,
      nombre: 'El recorrido',
      categoria: 'ilustracion',
      queEs: 'Pasa por todos los pesos en los que la cosa cabe.',
      porQue: 'La fila tiene una casilla por cada peso, y hay que ver en cuáles compensa llevarla.',
      cita: { recurso: DPV, lugar: '§6.4, p. 14' },
    },
    {
      id: 'bucle/empieza',
      padre: 'bucle',
      nombre: 'Por el peso más grande',
      categoria: 'ilustracion',
      queEs: 'La última casilla, la de la mochila entera.',
      porQue: 'Ninguna otra casilla la necesita, así que se puede cambiar la primera.',
    },
    {
      id: 'bucle/acaba',
      padre: 'bucle',
      nombre: 'Hasta lo que pesa',
      categoria: 'ilustracion',
      queEs: 'Por debajo de ese peso la cosa no cabe, y la casilla se queda como estaba.',
      porQue: 'Sin parar aquí se leería delante del principio de la fila.',
    },
    {
      id: 'bucle/baja',
      padre: 'bucle',
      nombre: 'Bajando',
      categoria: 'ilustracion',
      queEs: 'De más peso a menos.',
      porQue:
        'La cuenta mira una casilla de la izquierda. Bajando, esa todavía no se ha tocado y dice lo que había sin esta cosa. Subiendo ya se habría cambiado, y la cosa entraría otra vez.',
      detalle: ['Con `w++` y empezando en `pesa` sale el otro problema, el de poder repetir.'],
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: 'La decisión',
      categoria: 'ilustracion',
      queEs: 'Llevarla o no llevarla.',
      porQue: 'La mejor mochila o la tiene o no la tiene. No hay una tercera manera.',
      cita: { recurso: DPV, lugar: '§6.4, p. 14' },
    },
    {
      id: 'cuenta/nuevo',
      padre: 'cuenta',
      nombre: 'Lo que queda apuntado',
      categoria: 'ilustracion',
      queEs: 'Lo mejor con `w` kilos, contando ya con esta cosa.',
      porQue: 'Se escribe encima de lo de antes, porque nadie lo va a volver a pedir.',
    },
    {
      id: 'cuenta/sin',
      padre: 'cuenta',
      nombre: 'Sin llevarla',
      categoria: 'ilustracion',
      queEs: 'Lo que ya había en esa casilla.',
      porQue: 'Es lo mejor con las cosas anteriores.',
    },
    {
      id: 'cuenta/con',
      padre: 'cuenta',
      nombre: 'Llevándola',
      categoria: 'ilustracion',
      queEs: 'Lo que vale, más lo mejor que se puede hacer con el peso que queda.',
      porQue: 'Si esta cosa va, el resto de la mochila es otra mochila más pequeña.',
    },
    {
      id: 'cuenta/con/hueco',
      padre: 'cuenta/con',
      nombre: 'El hueco que deja',
      categoria: 'ilustracion',
      queEs: 'Lo mejor con `pesa` kilos menos.',
      porQue: 'Es un problema más pequeño que ya está contestado, y se lee de la tabla.',
      termino: 'programacion-dinamica',
    },
    {
      id: 'cuenta/con/vale',
      padre: 'cuenta/con',
      nombre: 'Lo que vale',
      categoria: 'ilustracion',
      queEs: 'Los euros de esta cosa.',
      porQue: 'Se suman una vez, porque se lleva una.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'bucle/baja',
      hacia: 'cuenta/con/hueco',
      explicacion:
        'Bajando, el hueco se lee antes de que nadie lo cambie, y la cosa entra una vez como mucho.',
    },
    {
      tipo: 'precede',
      desde: 'bucle/empieza',
      hacia: 'bucle/baja',
      explicacion: 'De aquí se va restando de uno en uno.',
    },
    {
      tipo: 'protege',
      desde: 'bucle/acaba',
      hacia: 'cuenta/con/hueco',
      explicacion: 'Con menos peso que el de la cosa, el índice sería negativo.',
    },
    {
      tipo: 'compite',
      desde: 'cuenta/sin',
      hacia: 'cuenta/con',
      explicacion: 'Se queda la que más valga.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuenta/con/vale',
      hacia: 'cuenta/con',
      explicacion: 'Se suma a lo que ya se podía llevar en el hueco.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuenta',
      hacia: 'cuenta/nuevo',
      explicacion: 'El mayor de los dos es lo que se escribe.',
    },
  ],
  recorridos: [
    {
      id: 'meter-la-de-dos',
      titulo: 'Meter la cosa de 2 kilos y 9 euros en la casilla de 10',
      pasos: [
        { pieza: 'bucle/empieza', texto: 'Se empieza por la casilla de los 10 kilos.' },
        { pieza: 'cuenta/sin', texto: 'Con las otras tres cosas, lo mejor son 46 euros, la de 6 y la de 4.' },
        {
          pieza: 'cuenta/con/hueco',
          texto: 'Quitando 2 kilos quedan 8, y ahí lo mejor son 30, con la de 6 sola.',
        },
        { pieza: 'cuenta/con/vale', texto: 'Más 9 son 39.' },
        { pieza: 'cuenta/nuevo', texto: 'Se queda en 46. La de 2 kilos no va.' },
        { pieza: 'bucle/baja', texto: 'Y se pasa a la casilla de 9 kilos.' },
      ],
    },
  ],
  fuentes: [{ recurso: DPV, lugar: '§6.4, pp. 13-14' }],
};

export default diseccion;
