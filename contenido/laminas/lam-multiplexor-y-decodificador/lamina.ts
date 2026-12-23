import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const dive = { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.1' };

const LADOS = [
  { letra: 'a', con: 0, negada: true },
  { letra: 'b', con: 1, negada: false },
] as const;

/** Las cuatro salidas del decodificador, con lo que pide cada una a los dos bits del número. */
const SALIDAS = [0, 1, 2, 3].map((numero) => ({
  numero,
  id: `decodificador/sale-${numero}`,
  binario: numero.toString(2).padStart(2, '0'),
}));

const lamina: Lamina = {
  id: 'lam-multiplexor-y-decodificador',
  titulo: 'Un multiplexor y un decodificador',
  pregunta: '¿Cómo se elige con un número qué entrada pasa o qué salida se enciende?',
  omite: [
    'El multiplexor es de dos entradas y el decodificador, de dos bits. Los de un procesador son mucho más grandes y se hacen por capas.',
    'En un chip, un multiplexor pequeño se puede hacer con menos transistores que estas cuatro puertas, usándolos como interruptores que dejan pasar la señal.',
    'No dibuja el momento en que cambia el número. Durante unas pocas puertas puede haber dos salidas encendidas, o ninguna.',
  ],
  fuentes: [dive],
  piezas: [
    {
      id: 'multiplexor',
      padre: null,
      nombre: 'Multiplexor de dos entradas',
      ingles: 'multiplexer',
      categoria: 'ilustracion',
      queEs: 'Un circuito que deja pasar una de sus dos entradas de datos y tapa la otra.',
      porQue:
        'Cuando dos partes de una máquina calculan a la vez, alguien tiene que elegir cuál de los dos resultados se usa.',
      termino: 'multiplexor',
      cita: dive,
    },
    {
      id: 'multiplexor/elige',
      padre: 'multiplexor',
      nombre: 'Entrada de selección',
      ingles: 'select',
      categoria: 'ilustracion',
      queEs: 'El bit que decide. Con un 0 pasa `a` y con un 1 pasa `b`.',
      porQue:
        'La decisión es un dato más. La puede escribir otro circuito, y así es como un cálculo gobierna a otro.',
      sinElla: 'Las dos puertas de paso no sabrían cuál tiene que callarse.',
    },
    {
      id: 'multiplexor/inversor',
      padre: 'multiplexor',
      nombre: 'Inversor',
      categoria: 'ilustracion',
      queEs: 'Un NO que da la vuelta al bit de selección para la puerta de `a`.',
      porQue:
        'Las dos puertas de paso tienen que recibir órdenes contrarias, para que siempre se abra una sola.',
      sinElla: 'Se abrirían las dos puertas a la vez y en la salida se mezclarían las dos entradas.',
      termino: 'puerta-logica',
    },
    ...LADOS.map(({ letra, con, negada }): Pieza => ({
      id: `multiplexor/paso-${letra}`,
      padre: 'multiplexor',
      nombre: `Puerta de paso de ${letra}`,
      categoria: 'ilustracion',
      queEs: `Una NAND que recibe \`${letra}\` y ${negada ? 'el bit de selección negado' : 'el bit de selección'}.`,
      porQue: `Con la selección a ${con} contesta lo contrario de \`${letra}\`. Con la otra, se queda en 1 haga lo que haga \`${letra}\`, y así deja de estorbar.`,
      sinElla: `La entrada \`${letra}\` no llegaría nunca a la salida.`,
    })),
    {
      id: 'multiplexor/junta',
      padre: 'multiplexor',
      nombre: 'Puerta que junta',
      categoria: 'ilustracion',
      queEs:
        'Una NAND que recibe a las otras dos. Una de ellas está siempre en 1, y la otra trae el dato negado.',
      porQue: 'Al negar por segunda vez, el dato sale como entró.',
      sinElla: 'Habría dos hilos con media respuesta cada uno, en lugar de una salida.',
    },
    {
      id: 'decodificador',
      padre: null,
      nombre: 'Decodificador de dos bits',
      ingles: 'decoder',
      categoria: 'ilustracion',
      queEs: 'Un circuito que recibe un número del 0 al 3 y enciende la salida que lleva ese número.',
      porQue:
        'Un número ocupa pocos hilos, pero para poner en marcha una pieza entre muchas hace falta un hilo solo para ella.',
      termino: 'decodificador',
    },
    {
      id: 'decodificador/numero',
      padre: 'decodificador',
      nombre: 'El número',
      categoria: 'ilustracion',
      queEs: 'Dos bits, `a1` y `a0`. Juntos se leen como un número en binario.',
      porQue: 'Con n bits se nombran 2ⁿ salidas, así que cada bit de más dobla las que se pueden alcanzar.',
      sinElla: 'Ninguna salida sabría si le toca.',
    },
    {
      id: 'decodificador/negados',
      padre: 'decodificador',
      nombre: 'Los bits negados',
      categoria: 'ilustracion',
      queEs: 'Dos inversores que dan los contrarios de `a1` y de `a0`.',
      porQue:
        'Una puerta Y solo contesta 1 cuando todo lo que le llega vale 1. Para reconocer un 0 hay que dárselo negado.',
      sinElla: 'Solo se podría reconocer el 3, que tiene los dos bits a 1.',
    },
    ...SALIDAS.map(({ numero, id, binario }): Pieza => ({
      id,
      padre: 'decodificador',
      nombre: `Salida ${numero}`,
      categoria: 'ilustracion',
      queEs: `Una puerta Y que solo da 1 cuando el número es ${binario}.`,
      porQue: `Es la fila ${binario} de la tabla de verdad convertida en puerta. En una memoria, este hilo abriría la fila ${numero}.`,
    })),
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'multiplexor/elige',
      hacia: 'multiplexor/inversor',
      explicacion: 'Le llega el bit tal cual, para que salga dado la vuelta.',
    },
    {
      tipo: 'controla',
      desde: 'multiplexor/inversor',
      hacia: 'multiplexor/paso-a',
      explicacion: 'La abre cuando la selección es 0.',
    },
    {
      tipo: 'controla',
      desde: 'multiplexor/elige',
      hacia: 'multiplexor/paso-b',
      explicacion: 'La abre cuando es 1.',
    },
    ...LADOS.map(({ letra }) => ({
      tipo: 'alimenta' as const,
      desde: `multiplexor/paso-${letra}`,
      hacia: 'multiplexor/junta',
      explicacion: `Le lleva \`${letra}\` negada, o un 1 si no le toca.`,
    })),
    {
      tipo: 'alimenta',
      desde: 'decodificador/numero',
      hacia: 'decodificador/negados',
      explicacion: 'Cada bit entra en su inversor.',
    },
    ...SALIDAS.flatMap(({ id, binario }) => [
      ...(binario.includes('1')
        ? [
            {
              tipo: 'alimenta' as const,
              desde: 'decodificador/numero',
              hacia: id,
              explicacion: `Le da sin negar los bits que en ${binario} valen 1.`,
            },
          ]
        : []),
      ...(binario.includes('0')
        ? [
            {
              tipo: 'alimenta' as const,
              desde: 'decodificador/negados',
              hacia: id,
              explicacion: `Le da negados los bits que en ${binario} valen 0.`,
            },
          ]
        : []),
    ]),
  ],
  recorridos: [
    {
      id: 'pasa-b',
      titulo: 'Se elige la entrada b',
      pasos: [
        { pieza: 'multiplexor/elige', texto: 'Llega un 1.' },
        { pieza: 'multiplexor/inversor', texto: 'Sale un 0 hacia la puerta de `a`.' },
        {
          pieza: 'multiplexor/paso-a',
          texto:
            'Con un 0 en una entrada, su salida es 1 valga lo que valga `a`. Aunque `a` pase un momento a 1, no se entera.',
        },
        { pieza: 'multiplexor/paso-b', texto: 'Con un 1 en una entrada, contesta lo contrario de `b`.' },
        { pieza: 'multiplexor/junta', texto: 'Recibe un 1 y el contrario de `b`, y al negar sale `b`.' },
      ],
    },
    {
      id: 'enciende-el-dos',
      titulo: 'Se enciende la salida 2',
      pasos: [
        { pieza: 'decodificador/numero', texto: 'Llega un 10, el 2 en binario.' },
        { pieza: 'decodificador/negados', texto: 'Sus contrarios son 01.' },
        {
          pieza: 'decodificador/sale-2',
          texto:
            'Recibe `a1`, que es 1, y el contrario de `a0`, que también. Da un 1, y por un momento hay dos salidas encendidas.',
        },
        {
          pieza: 'decodificador/sale-0',
          texto:
            'Era la encendida. Le llega el contrario de `a1`, que ahora es 0, y se apaga. La 1 y la 3 siguen como estaban.',
        },
      ],
    },
  ],
};

export default lamina;
