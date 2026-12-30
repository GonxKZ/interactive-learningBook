import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const dive = { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.1, figura 2' };
const valvano = { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.4' };

const CIFRAS = [0, 1, 2, 3] as const;

/** Las cinco piezas de una cifra. Las cuatro cifras son iguales y solo cambia de dónde les llega el acarreo. */
const cifra = (i: number): readonly Pieza[] => [
  {
    id: `cifra-${i}`,
    padre: null,
    nombre: `Cifra ${i}`,
    categoria: 'ilustracion',
    queEs: `Todo lo que hace falta para una columna de los dos números, la que vale ${2 ** i}.`,
    porQue:
      'Es la misma caja cuatro veces. Quien la diseña piensa en una sola columna, y para hacer una ALU de 64 bits pone 64.',
    sinElla: 'A partir de aquí no habría de dónde sacar el acarreo.',
  },
  {
    id: `cifra-${i}/invierte`,
    padre: `cifra-${i}`,
    nombre: `XOR de b${i}`,
    categoria: 'ilustracion',
    queEs: 'Deja pasar la cifra de `b` si se suma y le da la vuelta si se resta.',
    porQue:
      'Una O exclusiva con un 0 no cambia nada, y con un 1 niega. Es un NO que se puede encender y apagar.',
    sinElla: 'La ALU sabría sumar y no sabría restar.',
    termino: 'puerta-logica',
  },
  {
    id: `cifra-${i}/sumador`,
    padre: `cifra-${i}`,
    nombre: `Sumador completo ${i}`,
    ingles: 'full adder',
    categoria: 'ilustracion',
    queEs: 'Nueve NAND que suman la cifra de `a`, la de `b` y el acarreo que llega.',
    porQue: 'Sirve para sumar y para restar, según lo que le haya preparado la XOR.',
    sinElla: 'Solo quedarían las operaciones que miran cada columna por separado.',
    termino: 'sumador',
    cifras: [
      { nombre: 'Transistores', valor: '36', categoria: 'ilustracion', matiz: 'nueve NAND de cuatro' },
    ],
    cita: valvano,
  },
  {
    id: `cifra-${i}/hace-y`,
    padre: `cifra-${i}`,
    nombre: `Y de la cifra ${i}`,
    categoria: 'ilustracion',
    queEs: 'La Y de las dos cifras.',
    porQue: 'Con ella se pueden apagar los bits que no interesan de un número, y en C se escribe `a & b`.',
    sinElla: 'El multiplexor no tendría nada que enseñar cuando se pidiera una Y.',
  },
  {
    id: `cifra-${i}/hace-o`,
    padre: `cifra-${i}`,
    nombre: `O de la cifra ${i}`,
    categoria: 'ilustracion',
    queEs: 'La O de las dos cifras.',
    porQue: 'Sirve para encender bits, y en C se escribe `a | b`.',
    sinElla: 'El multiplexor no tendría nada que enseñar cuando se pidiera una O.',
  },
  {
    id: `cifra-${i}/elige`,
    padre: `cifra-${i}`,
    nombre: `Multiplexor de la cifra ${i}`,
    categoria: 'ilustracion',
    queEs: 'Deja salir uno de los resultados, el que dice el código de operación.',
    porQue:
      'Las cuentas ya están hechas cuando llega aquí. Elegir al final es más sencillo que encender y apagar cada circuito.',
    sinElla: 'Habría tres resultados y ninguna salida.',
    termino: 'multiplexor',
    cita: dive,
  },
];

const dentroDeUnaCifra = (i: number): readonly Relacion[] => [
  {
    tipo: 'alimenta',
    desde: `cifra-${i}/invierte`,
    hacia: `cifra-${i}/sumador`,
    explicacion: 'Le da `b` tal cual para sumar, o negada para restar.',
  },
  ...['sumador', 'hace-y', 'hace-o'].map((quien) => ({
    tipo: 'alimenta' as const,
    desde: `cifra-${i}/${quien}`,
    hacia: `cifra-${i}/elige`,
    explicacion: 'Le lleva su resultado, se lo haya pedido alguien o no.',
  })),
  {
    tipo: 'controla',
    desde: 'codigo-de-operacion',
    hacia: `cifra-${i}/invierte`,
    explicacion: 'Con `op0` a 1 le da la vuelta a `b`.',
  },
  {
    tipo: 'controla',
    desde: 'codigo-de-operacion',
    hacia: `cifra-${i}/elige`,
    explicacion: 'Dice cuál de los resultados sale.',
  },
  {
    tipo: 'alimenta',
    desde: `cifra-${i}/elige`,
    hacia: 'detector-de-cero',
    explicacion: 'Le lleva la cifra que ha salido.',
  },
];

const lamina: Lamina = {
  id: 'lam-alu-de-cuatro-bits',
  titulo: 'Una ALU de cuatro bits',
  pregunta: '¿Cómo hace un mismo circuito una suma, una resta, una Y o una O según lo que se le pida?',
  omite: [
    'Tiene cuatro operaciones. La de un procesador tiene bastantes más, y entre ellas los desplazamientos.',
    'El acarreo va en cascada. En una de 64 bits se anticipa, y el sumador deja de poderse partir en cifras iguales.',
    'Falta la bandera de signo, que es la cifra de la izquierda del resultado sin tocar nada.',
    'Cuando se pide una Y o una O, las banderas del acarreo y del desbordamiento siguen diciendo lo de la suma que nadie ha pedido. En un procesador x86, la Y y la O las ponen a 0.',
  ],
  fuentes: [dive, valvano, { recurso: 'intel-2026-sdm-vol1', lugar: 'apéndice A, tabla A-2' }],
  piezas: [
    {
      id: 'codigo-de-operacion',
      padre: null,
      nombre: 'Código de operación',
      ingles: 'opcode',
      categoria: 'ilustracion',
      queEs: 'Dos bits, `op1` y `op0`. 00 suma, 01 resta, 10 hace la Y y 11 hace la O.',
      porQue:
        'Convierte «qué hay que hacer» en un dato. En un procesador, estos bits salen de la instrucción que se está ejecutando.',
      sinElla: 'La ALU calcularía sin que nadie supiera cuál de los resultados mirar.',
      cita: dive,
    },
    ...CIFRAS.flatMap(cifra),
    {
      id: 'detector-de-cero',
      padre: null,
      nombre: 'Detector de cero',
      ingles: 'zero flag',
      categoria: 'ilustracion',
      queEs: 'Cuatro puertas que dan un 1 si las cuatro cifras del resultado son 0.',
      porQue:
        'Si se resta y sale cero, los dos números eran iguales. Con este bit se decide si un `if (a == b)` entra o no.',
      termino: 'bandera',
      cita: dive,
    },
    {
      id: 'aviso-de-desbordamiento',
      padre: null,
      nombre: 'Aviso de desbordamiento',
      ingles: 'overflow flag',
      categoria: 'ilustracion',
      queEs: 'Una O exclusiva entre el acarreo que entra en la última cifra y el que sale de ella.',
      porQue:
        'Si son distintos, el resultado con signo no cabía en cuatro bits y el signo que se lee es falso.',
      termino: 'bandera',
    },
    {
      id: 'acarreo-final',
      padre: null,
      nombre: 'Acarreo final',
      ingles: 'carry flag',
      categoria: 'ilustracion',
      queEs: 'El acarreo que saca la cifra 3, que ya no tiene a quién pasárselo.',
      porQue:
        'En una suma sin signo, si vale 1 el resultado no cabía. También sirve para seguir sumando los números que ocupan más de cuatro cifras.',
      termino: 'bandera',
      cita: valvano,
    },
  ],
  relaciones: [
    ...CIFRAS.flatMap(dentroDeUnaCifra),
    ...CIFRAS.slice(1).map((i) => ({
      tipo: 'alimenta' as const,
      desde: `cifra-${i - 1}/sumador`,
      hacia: `cifra-${i}/sumador`,
      explicacion: 'Le pasa el acarreo. Es la cadena que marca cuánto tarda la ALU entera.',
    })),
    {
      tipo: 'alimenta',
      desde: 'codigo-de-operacion',
      hacia: 'cifra-0/sumador',
      explicacion: 'El mismo `op0` entra como acarreo de la primera cifra. Es el uno que falta para restar.',
    },
    {
      tipo: 'alimenta',
      desde: 'cifra-3/sumador',
      hacia: 'acarreo-final',
      explicacion: 'Es el último acarreo de la cadena.',
    },
    {
      tipo: 'alimenta',
      desde: 'cifra-3/sumador',
      hacia: 'aviso-de-desbordamiento',
      explicacion: 'Le da el acarreo que sale de la última cifra.',
    },
    {
      tipo: 'alimenta',
      desde: 'cifra-2/sumador',
      hacia: 'aviso-de-desbordamiento',
      explicacion: 'Le da el que entra en ella.',
    },
  ],
  recorridos: [
    {
      id: 'cinco-menos-tres',
      titulo: 'Resta 5 − 3',
      pasos: [
        { pieza: 'codigo-de-operacion', texto: 'Llega 01. `op0` vale 1.' },
        {
          pieza: 'cifra-0/invierte',
          texto: 'El 3, que es 0011, se convierte en 1100 al pasar por las cuatro XOR.',
        },
        {
          pieza: 'cifra-3/sumador',
          texto: 'Entra también un 1 de acarreo. De 0101 + 1100 + 1 salen 0010 y un acarreo que sobra.',
        },
        { pieza: 'cifra-3/elige', texto: 'Los multiplexores dejan pasar lo que dicen los sumadores, un 2.' },
        {
          pieza: 'detector-de-cero',
          texto:
            'El resultado no es cero, así que 5 y 3 no son iguales. Y esta vez cabe, con lo que se apaga el aviso.',
        },
      ],
    },
    {
      id: 'y-de-seis-y-tres',
      titulo: 'Hace la Y de 6 y 3',
      pasos: [
        { pieza: 'codigo-de-operacion', texto: 'Llegan el 6, el 3 y el código 10.' },
        { pieza: 'cifra-1/hace-y', texto: 'La única columna con dos unos es esta, así que la Y es 0010.' },
        { pieza: 'cifra-1/sumador', texto: 'Los sumadores hacen 6 + 3 de todas formas, y les sale 9.' },
        { pieza: 'cifra-1/elige', texto: 'Sale el 2 y el 9 se queda dentro.' },
      ],
    },
  ],
};

export default lamina;
