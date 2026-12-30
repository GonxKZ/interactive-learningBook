/**
 * Instrumento «Quién contesta»: una clase con unos operadores y no otros, y una comparación. El compilador prueba a escribirla
 * de dos o tres maneras, elige la primera que vale y hace la cuenta que falta.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { haCambiado, registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  FichaDeMesa,
  Invariante,
  Mesa,
  Motor,
  Narracion,
  PiezaViva,
} from '../../laboratorios/nucleo/motor.ts';
import { ALTURAS, comparar, cualVale, escribirForma, formasDe, FUNCIONES, responder } from './reescribir.ts';
import type { Forma, Funcion, Operando, Pega, Pregunta, Respuesta } from './reescribir.ts';

const ID = 'ins-candidatos-reescritos';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export type Configuracion = Pregunta;

export interface Estado {
  readonly pregunta: Pregunta;
  /** Cuántos pasos se han dado. */
  readonly dados: number;
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'cambiar'; readonly funcion: Funcion };

type Paso =
  | { readonly tipo: 'mirar'; readonly forma: Forma; readonly pega: Pega | null }
  | { readonly tipo: 'elegir'; readonly que: Forma['que']; readonly cuantas: number }
  | ({ readonly tipo: 'llamar' } & Respuesta)
  | ({ readonly tipo: 'acabar' } & Respuesta);

export type Suceso =
  | (Paso & {
      readonly pregunta: Pregunta;
      /** No vale ninguna, y ya se han mirado todas. */
      readonly nadie: boolean;
      readonly tocadas: readonly IdPieza[];
    })
  | {
      readonly tipo: 'cambiada';
      readonly funcion: Funcion;
      readonly esta: boolean;
      readonly pregunta: Pregunta;
      readonly final: Respuesta | 'nadie' | null;
      readonly tocadas: readonly IdPieza[];
    }
  | { readonly tipo: 'nada-mas' };

/* — Las cuentas ————————————————————————————————————————————————————————————————————————— */

function pasosDe(pregunta: Pregunta): readonly Paso[] {
  const formas = formasDe(pregunta).map((forma) => ({ forma, pega: cualVale(forma, pregunta) }));
  const dice = responder(pregunta);
  const mirar = formas.map(({ forma, pega }): Paso => ({ tipo: 'mirar', forma, pega }));
  if (dice === null) return mirar;
  const { que, llama } = dice.forma;
  // Lo que devuelve un `==`, tal cual o del revés, ya es la respuesta. En las otras falta una cuenta.
  const faltaUna = que !== 'escrita' && (llama === '<=>' || pregunta.operador === '!=');
  return [
    ...mirar,
    { tipo: 'elegir', que, cuantas: formas.filter(({ pega }) => pega === null).length },
    { tipo: 'llamar', ...dice },
    ...(faltaUna ? [{ tipo: 'acabar', ...dice } as const] : []),
  ];
}

export const haAcabado = ({ pregunta, dados }: Estado): boolean => dados >= pasosDe(pregunta).length;

const losDados = ({ pregunta, dados }: Estado): readonly Paso[] => pasosDe(pregunta).slice(0, dados);

/** Lo que contesta la comparación, o `null` si no se sabe todavía o si no compila. */
export const laRespuesta = (estado: Estado): boolean | null =>
  haAcabado(estado) ? (responder(estado.pregunta)?.respuesta ?? null) : null;

export type ComoEsta = 'sin-mirar' | 'vale' | 'no-vale' | 'elegida' | 'detras';

export function comoEsta(estado: Estado, que: Forma['que']): ComoEsta {
  const dados = losDados(estado);
  const mirada = dados.find((paso) => paso.tipo === 'mirar' && paso.forma.que === que);
  if (mirada?.tipo !== 'mirar') return 'sin-mirar';
  if (mirada.pega !== null) return 'no-vale';
  const elegida = dados.find((paso) => paso.tipo === 'elegir');
  if (elegida?.tipo !== 'elegir') return 'vale';
  return elegida.que === que ? 'elegida' : 'detras';
}

/** Lo que ha devuelto la función, si ya se la ha llamado. */
export function loDevuelto(estado: Estado): Respuesta | null {
  const llamada = losDados(estado).find((paso) => paso.tipo === 'llamar');
  return llamada?.tipo === 'llamar' ? llamada : null;
}

/* — Los pasos ——————————————————————————————————————————————————————————————————————————— */

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function seguir(estado: Estado): Hecho {
  const { pregunta, dados } = estado;
  const paso = pasosDe(pregunta)[dados];
  if (paso === undefined) return { estado, sucesos: [{ tipo: 'nada-mas' }] };
  const despues = { pregunta, dados: dados + 1 };
  return {
    estado: despues,
    sucesos: [
      {
        ...paso,
        pregunta,
        nadie: haAcabado(despues) && responder(pregunta) === null,
        tocadas: cambiadas(estado, despues),
      },
    ],
  };
}

function cambiar(estado: Estado, funcion: Funcion): Hecho {
  const { pregunta, dados } = estado;
  const estaba = pregunta.tiene.includes(funcion);
  const tiene = FUNCIONES.filter((una) => (una === funcion ? !estaba : pregunta.tiene.includes(una)));
  const nueva: Pregunta = { ...pregunta, tiene };
  const [antes, ahora] = [pasosDe(pregunta), pasosDe(nueva)];
  const primero = ahora.findIndex((paso, i) => JSON.stringify(paso) !== JSON.stringify(antes[i]));
  const distinto = primero < 0 ? ahora.length : primero;
  // Lo que se había mirado antes del cambio vale. Si ya se había acabado, se acaba otra vez.
  const despues: Estado = {
    pregunta: nueva,
    dados: haAcabado(estado) ? ahora.length : distinto < dados ? distinto + 1 : Math.min(dados, ahora.length),
  };
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'cambiada',
        funcion,
        esta: !estaba,
        pregunta: nueva,
        final: haAcabado(despues) ? (responder(nueva) ?? 'nadie') : null,
        tocadas: cambiadas(estado, despues),
      },
    ],
  };
}

const reducir = (estado: Estado, accion: Accion): Hecho =>
  accion.tipo === 'seguir' ? seguir(estado) : cambiar(estado, accion.funcion);

/* — Lo que se cuenta ———————————————————————————————————————————————————————————————————— */

const enCodigo = (texto: string): string => `\`${texto}\``;
export const preguntaEscrita = ({ izquierda, operador, derecha }: Pregunta): string =>
  `${izquierda} ${operador} ${derecha}`;
const siONo = (respuesta: boolean): string => (respuesta ? 'verdadero' : 'falso');
const EN_INGLES = { menor: 'less', igual: 'equal', mayor: 'greater', true: 'true', false: 'false' } as const;
export const devueltoEnCodigo = ({ devuelve }: Respuesta): string => EN_INGLES[devuelve];

/** La cuenta que falta cuando ya ha contestado la función: `less < 0`. */
export function loQueFalta(dice: Respuesta, { operador }: Pregunta): string {
  const devuelto = devueltoEnCodigo(dice);
  if (operador === '!=') return `!${devuelto}`;
  return dice.forma.que === 'al-reves' ? `0 ${operador} ${devuelto}` : `${devuelto} ${operador} 0`;
}

const PORQUE_NO: Readonly<Record<Pega, (llama: Forma['llama']) => string>> = {
  'no-la-hay': (llama) => `No vale, porque en la clase no hay \`operator${llama}\`.`,
  'no-es-altura': () => 'No vale, porque un `int` no tiene métodos.',
  'hay-un-distinto': () =>
    'No vale, porque la clase tiene también un `operator!=`, y entonces el `==` no se usa para escribir otras.',
};

function loMirado(forma: Forma, pega: Pega | null, pregunta: Pregunta): string {
  const { que, llama, izquierda, derecha } = forma;
  const escrita = enCodigo(escribirForma(forma, pregunta.operador));
  const empieza =
    que === 'escrita'
      ? `Tal como está, ${escrita} llamaría a ${izquierda === '15' ? 'un método de `15`' : enCodigo(`${izquierda}.operator${llama}(${derecha})`)}`
      : que === 'reescrita'
        ? `Con \`${llama}\` se escribe ${escrita}`
        : `Dándole la vuelta queda ${escrita}`;
  return `${empieza}. ${pega === null ? 'Vale.' : PORQUE_NO[pega](llama)}`;
}

function loElegido(que: Forma['que'], cuantas: number): string {
  if (cuantas === 1) return 'Solo vale una, y es la que se usa.';
  return `Valen ${cuantas === 2 ? 'dos' : 'las tres'}, y gana la que ${que === 'escrita' ? 'está como se ha escrito' : 'deja los operandos en su sitio'}.`;
}

const RELACION = { menor: 'es menor que', igual: 'es igual que', mayor: 'es mayor que' } as const;

function loQueDevuelve(dice: Respuesta): string {
  const { forma, llamada, devuelve } = dice;
  const numero = (operando: Operando): string => `El ${ALTURAS[operando]}`;
  const [uno, otro] = [numero(forma.izquierda), numero(forma.derecha).toLowerCase()];
  const compara =
    devuelve === 'true' || devuelve === 'false'
      ? forma.llama === '<'
        ? `${uno} ${devuelve === 'true' ? '' : 'no '}es menor que ${otro}`
        : `${uno} y ${otro} ${ALTURAS[forma.izquierda] === ALTURAS[forma.derecha] ? '' : 'no '}son iguales`
      : `${uno} ${RELACION[devuelve]} ${otro}`;
  return `Se llama a ${enCodigo(llamada)}. ${compara}, y devuelve ${enCodigo(devueltoEnCodigo(dice))}.`;
}

function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'nada-mas') return { texto: 'Ya ha contestado. No queda nada por hacer.' };
  const { pregunta, tocadas: piezas } = suceso;
  const escrita = enCodigo(preguntaEscrita(pregunta));
  switch (suceso.tipo) {
    case 'mirar':
      return {
        texto: `${loMirado(suceso.forma, suceso.pega, pregunta)}${suceso.nadie ? ' No vale ninguna, y no compila.' : ''}`,
        piezas,
      };
    case 'elegir':
      return { texto: loElegido(suceso.que, suceso.cuantas), piezas };
    case 'llamar':
      return { texto: loQueDevuelve(suceso), piezas };
    case 'acabar':
      return {
        texto: `${enCodigo(loQueFalta(suceso, pregunta))} es ${siONo(suceso.respuesta)}, y esa es la respuesta de ${escrita}.`,
        piezas,
      };
    case 'cambiada': {
      const { funcion, esta, final } = suceso;
      const tiene = esta ? 'Ahora la clase tiene' : 'La clase ya no tiene';
      const fin =
        final === null
          ? ''
          : final === 'nadie'
            ? ` A ${escrita} no le contesta nadie, y no compila.`
            : ` A ${escrita} le contesta ${enCodigo(final.llamada)}, y es ${siONo(final.respuesta)}.`;
      return { texto: `${tiene} \`operator${funcion}\`.${fin}`, piezas };
    }
  }
}

function describir(accion: Accion, { pregunta, dados }: Estado): string {
  if (accion.tipo === 'cambiar')
    return `${pregunta.tiene.includes(accion.funcion) ? 'Quitar' : 'Poner'} \`operator${accion.funcion}\``;
  const paso = pasosDe(pregunta)[dados];
  switch (paso?.tipo) {
    case 'mirar':
      return `Probar con ${enCodigo(escribirForma(paso.forma, pregunta.operador))}`;
    case 'elegir':
      return 'Elegir una de las que valen';
    case 'llamar':
      return `Llamar a ${enCodigo(paso.llamada)}`;
    case 'acabar':
      return `Calcular ${enCodigo(loQueFalta(paso, pregunta))}`;
    case undefined:
      return 'Seguir, aunque ya ha contestado';
  }
}

/* — Las piezas ———————————————————————————————————————————————————————————————————————————— */

const NOMBRE_DE_FUNCION: Readonly<Record<Funcion, string>> = {
  '==': 'igual',
  '!=': 'distinto',
  '<': 'menor',
  '<=>': 'nave',
};
export const idDeFuncion = (funcion: Funcion): IdPieza => `clase/${NOMBRE_DE_FUNCION[funcion]}`;
export const idDeForma = (que: Forma['que']): IdPieza => `forma-${que}`;

const QUE_ES: Readonly<Record<Forma['que'], { nombre: string; que: string }>> = {
  escrita: { nombre: 'Como está escrita', que: 'Si vale, gana siempre a las otras.' },
  reescrita: {
    nombre: 'Con otro operador',
    que: 'La norma la llama candidata reescrita. Los operandos se quedan en su sitio.',
  },
  'al-reves': {
    nombre: 'Del revés',
    que: 'Se cambian los operandos de sitio, y así puede contestar un método del de la derecha.',
  },
};

function examinarForma(estado: Estado, forma: Forma): PiezaViva {
  const { pregunta } = estado;
  const como = comoEsta(estado, forma.que);
  const pega = cualVale(forma, pregunta);
  const funcion = FUNCIONES.find((una) => una === forma.llama);
  const vale = como === 'vale' || como === 'elegida' || como === 'detras';
  return {
    id: idDeForma(forma.que),
    padre: null,
    nombre: QUE_ES[forma.que].nombre,
    valor: `${enCodigo(escribirForma(forma, pregunta.operador))}, ${
      {
        'sin-mirar': 'sin mirar',
        vale: 'vale',
        'no-vale': 'no vale',
        elegida: 'la elegida',
        detras: 'vale, y va detrás de otra',
      }[como]
    }`,
    explicacion:
      como === 'no-vale' && pega !== null
        ? `${QUE_ES[forma.que].que} ${PORQUE_NO[pega](forma.llama)}`
        : QUE_ES[forma.que].que,
    partes: [],
    relaciones:
      vale && funcion !== undefined
        ? [{ tipo: 'apunta', hacia: idDeFuncion(funcion), explicacion: 'La función a la que llamaría.' }]
        : [],
  };
}

function examinarFuncion(estado: Estado, funcion: Funcion): PiezaViva {
  const esta = estado.pregunta.tiene.includes(funcion);
  const contesta = loDevuelto(estado)?.forma.llama === funcion;
  return {
    id: idDeFuncion(funcion),
    padre: 'clase',
    nombre: `\`operator${funcion}\``,
    valor: esta ? (contesta ? 'es quien ha contestado' : 'está') : 'no está',
    explicacion:
      funcion === '<=>'
        ? 'Dice si es menor, igual o mayor. Con él se contesta a `<`, `<=`, `>` y `>=`, y nunca a `==` ni a `!=`.'
        : funcion === '=='
          ? 'Con él se contesta también a `!=`, si no hay uno propio.'
          : `Contesta a \`${funcion}\` y a nada más.`,
    partes: [],
    relaciones: [],
  };
}

function examinarRespuesta(estado: Estado): PiezaViva {
  const dice = loDevuelto(estado);
  const respuesta = laRespuesta(estado);
  return {
    id: 'respuesta',
    padre: null,
    nombre: 'La respuesta',
    valor:
      respuesta !== null
        ? siONo(respuesta)
        : haAcabado(estado)
          ? 'no compila'
          : dice === null
            ? 'todavía no se sabe'
            : `falta ${enCodigo(loQueFalta(dice, estado.pregunta))}`,
    explicacion:
      'Con un operador reescrito, lo que devuelve la función no es todavía la respuesta. La cuenta que falta también la pone el compilador.',
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { pregunta } = estado;
  const forma = formasDe(pregunta).find((una) => idDeForma(una.que) === id);
  if (forma !== undefined) return examinarForma(estado, forma);
  const funcion = FUNCIONES.find((una) => idDeFuncion(una) === id);
  if (funcion !== undefined) return examinarFuncion(estado, funcion);
  if (id === 'respuesta') return examinarRespuesta(estado);
  if (id === 'pregunta')
    return {
      id,
      padre: null,
      nombre: 'La comparación',
      valor: enCodigo(preguntaEscrita(pregunta)),
      explicacion: '`a` es una `Altura` de 10 metros y `b`, una de 20. El 15 es un `int`.',
      partes: [],
      relaciones: [],
    };
  if (id === 'clase')
    return {
      id,
      padre: null,
      nombre: '`struct Altura`',
      valor:
        pregunta.tiene.length === 0
          ? 'sin ningún operador'
          : `con ${pregunta.tiene.map((una) => `\`${una}\``).join(', ')}`,
      explicacion: 'Sus operadores son métodos, y se puede construir con un `int`.',
      partes: FUNCIONES.map(idDeFuncion),
      relaciones: [],
    };
  return null;
}

const primeras = ({ pregunta }: Pick<Estado, 'pregunta'>): readonly IdPieza[] => [
  'pregunta',
  'clase',
  ...formasDe(pregunta).map(({ que }) => idDeForma(que)),
  'respuesta',
];

/** Las piezas que no están como estaban. */
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...primeras(ahora), ...FUNCIONES.map(idDeFuncion)].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'se escriba como se escriba, la respuesta es la de los números',
    seCumple: (estado) => {
      const { operador, izquierda, derecha } = estado.pregunta;
      const respuesta = laRespuesta(estado);
      return respuesta === null || respuesta === comparar(operador, ALTURAS[izquierda], ALTURAS[derecha]);
    },
  },
  {
    nombre: 'solo contesta un operador que esté en la clase',
    seCumple: ({ pregunta, dados }) => {
      const llama = loDevuelto({ pregunta, dados })?.forma.llama;
      const loTiene = llama === undefined || pregunta.tiene.some((una) => una === llama);
      return loTiene && dados >= 0 && dados <= pasosDe(pregunta).length;
    },
  },
];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: ID,
  iniciar: (pregunta) => ({ pregunta, dados: 0 }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas: primeras,
  examinar,
  invariantes,
};

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Quién contesta',
  resumen: 'De cuántas maneras prueba el compilador a escribir una comparación, y con cuál se queda.',
  representa: [
    'Las maneras de escribirla que añadió C++20, y en qué orden se prefieren.',
    'Se ha comparado con GCC 15.2 y Clang 21 en 576 comparaciones, con todas las clases que se pueden montar aquí. Los dos contestan lo mismo.',
  ],
  omite: [
    'Los operadores que están fuera de la clase, y los que se escriben con `= default`.',
    'Que una comparación de orden puede no tener respuesta, como con un `double` que no es un número.',
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§12.2.2.3, párrs. 3 y 4' },
    { recurso: CPP23, lugar: '§12.2.4.1, párr. 2' },
  ],
};

const escenarios: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  {
    id: 'un-menor-que-no-esta',
    titulo: 'Un menor que no está',
    invitacion:
      '`a` mide 10 metros, y `b`, 20. En la clase no hay ningún `operator<`. Avanza y mira de qué maneras prueba a escribirlo.',
    configuracion: { tiene: ['==', '<=>'], operador: '<', izquierda: 'a', derecha: 'b' },
    horizonte: 8,
    fotogramas: [0, 3, 6],
    prediccion: {
      pregunta: '¿Qué pasa con `a < b`?',
      opciones: ['No compila', 'Se llama a `operator<=>`', 'Se llama a `operator==`'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => ['<=>', '=='].indexOf(loDevuelto(estado)?.forma.llama ?? '') + 1,
      explicacion: ([{ estado }]) =>
        `${haAcabado(estado) && laRespuesta(estado) === null ? 'No compila.' : `Contesta ${enCodigo(loDevuelto(estado)?.llamada ?? '')}.`} Desde C++20, si falta un operador de orden se prueba con \`<=>\`, y lo que devuelve se compara con 0. Hay dos maneras que valen, y se queda con la que no cambia nada de sitio.`,
    },
  },
  {
    id: 'el-numero-delante',
    titulo: 'El número delante',
    invitacion:
      'A la izquierda hay un 15, que es un `int`. Los operadores son métodos de `Altura`. Mira cuál de las tres maneras vale.',
    configuracion: { tiene: ['==', '<=>'], operador: '<', izquierda: '15', derecha: 'b' },
    horizonte: 8,
    fotogramas: [0, 3, 6],
    prediccion: {
      pregunta: '¿Qué pasa con `15 < b`?',
      opciones: ['No compila', 'Se llama a un método de `b`', 'Se compara como si `b` fuera un `int`'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => (loDevuelto(estado)?.forma.izquierda === 'b' ? 1 : 0),
      explicacion: ([{ estado }]) =>
        `Contesta ${enCodigo(loDevuelto(estado)?.llamada ?? 'nadie')}. Un \`int\` no tiene métodos, y por eso las dos primeras no valen. Con los operandos al revés sí, porque \`b\` es una \`Altura\` y el 15 se puede convertir en otra. Con una suma no habría funcionado, porque a esas no se les da la vuelta.`,
    },
  },
  {
    id: 'solo-el-orden',
    titulo: 'Solo el orden',
    invitacion:
      'Ahora la clase solo tiene `<=>`, que sabe si dos alturas son iguales. Mira si sirve para un `==`, y al acabar toca `operator==` para ponerlo.',
    configuracion: { tiene: ['<=>'], operador: '==', izquierda: 'a', derecha: 'b' },
    horizonte: 8,
    fotogramas: [0, 2],
    prediccion: {
      pregunta: '¿Compila `a == b`?',
      opciones: ['Sí', 'No'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => (laRespuesta(estado) === null ? 1 : 0),
      explicacion: ([{ estado }]) =>
        `${laRespuesta(estado) === null ? 'No compila.' : 'Compila.'} Para \`==\` y \`!=\` nunca se prueba con \`<=>\`, que podría salir más caro. Hace falta un \`operator==\`.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Tu clase',
    invitacion:
      'Toca un operador de la clase para ponerlo o quitarlo, y cambia la comparación. Prueba a tener a la vez `==` y `!=`, y a preguntar con el 15 delante.',
    configuracion: { tiene: ['==', '<', '<=>'], operador: '>=', izquierda: 'a', derecha: 'b' },
    horizonte: 16,
    fotogramas: [0, 6],
  },
];

export const candidatosReescritos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios,
};

export default registrar(candidatosReescritos);
