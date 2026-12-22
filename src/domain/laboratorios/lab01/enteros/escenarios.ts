/** Ficha y escenas de la mesa `enteros` del laboratorio 1. */
import type { Escenario, FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { laQueSeCumple } from '../comun/apuestas.ts';
import { decimal, hexadecimal, leerConSigno, mascara, type Signo } from '../comun/bits.ts';
import type { AccionDeEnteros, ConfiguracionDeEnteros, EstadoDeEnteros } from './estado.ts';

export type EscenarioDeEnteros = Escenario<ConfiguracionDeEnteros, EstadoDeEnteros, AccionDeEnteros>;

export const fichaDeEnteros: FichaDeMesa = {
  id: 'lab01/enteros',
  titulo: 'Dos números en los mismos bits',
  resumen:
    'Un registro que se lee con signo y sin él a la vez, mientras el procesador opera con sus bits y C dice qué se puede dar por seguro.',
  representa: [
    'Veinte operaciones con registros de 8, 16, 32 y 64 bits. Todas las parejas de 8 bits y más de un millón de casos de las demás dan los mismos bits y las mismas banderas que un Ryzen 9 8945HS.',
    'Las cuatro banderas que un programa consulta después de una cuenta: acarreo (CF), desbordamiento (OF), signo (SF) y cero (ZF). Cuáles quedan sin definir sale de la tabla A-2 del manual de Intel y, al desplazar y al rotar, de las páginas de SHL y de ROL de su volumen 2B, que no está en la biblioteca.',
    'Lo que dice C23 de la misma cuenta con los tipos de Linux en x86-64: conversiones, valor y comportamiento indefinido, comprobado con GCC 15.2, Clang 21 y UBSan, el detector de comportamiento indefinido que traen los dos.',
  ],
  omite: [
    'Cómo lo hace el circuito y lo que tarda. Aquí las columnas van de una en una. Un Zen 4 suma en un ciclo, tiene la mitad baja de un producto en tres y divide 64 bits en entre 10 y 18, así que saca varios bits del cociente en cada uno.',
    'Las banderas de paridad (PF) y de acarreo auxiliar (AF), que no hacen falta para comparar números.',
    'Dividir un número del doble de bits que el divisor, que es lo que admite DIV. Aquí A siempre se ensancha antes, como hacen los compiladores con dos operandos del mismo tipo.',
    'Los números de 128 bits, los `_BitInt` de C23 y la suma que recoge el acarreo de otra (ADC), con la que se suman números más largos que un registro.',
  ],
  fuentes: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.2.6.2 ¶2, §6.3.1.1, §6.3.1.3, §6.3.1.8, §6.5.1 ¶5, §6.5.6 ¶6 y ¶7 y §6.5.8',
    },
    { recurso: 'intel-2026-sdm-vol1', lugar: 'apéndice A, tabla A-2' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: 'figura 3.1' },
    { recurso: 'agner-fog-2025-instruction-tables', lugar: 'p. 127, Zen 4' },
  ],
};

const conSignos = (
  signo: Signo,
  resto: Omit<ConfiguracionDeEnteros, 'signoA' | 'signoB'>,
): ConfiguracionDeEnteros => ({ ...resto, signoA: signo, signoB: signo });

const bits = (patron: bigint | null, anchura: number): string =>
  patron === null ? 'nada' : `\`${hexadecimal(patron, anchura)}\``;

const resultadoDe = ({ final }: EstadoDeEnteros): bigint | null => final?.resultado ?? null;

const conSigno = (patron: bigint | null, anchura: number): string =>
  patron === null ? 'nada' : decimal(leerConSigno(patron, anchura));

const sinSigno = (patron: bigint | null): string => (patron === null ? 'nada' : decimal(patron));

const unoMasQueElMaximo: EscenarioDeEnteros = {
  id: 'uno-mas-que-el-maximo',
  titulo: 'Uno más que el máximo',
  invitacion:
    'Dos sumas de 8 bits que se pasan del final: 127 + 1 y 255 + 1. Avanza columna a columna y mira qué costura de la rueda cruza la aguja en cada una.',
  configuracion: conSignos('con-signo', { anchura: 8, operacion: 'add', a: 0x7fn, b: 1n }),
  comparar: {
    rotulos: ['127 + 1', '255 + 1'],
    configuracion: conSignos('con-signo', { anchura: 8, operacion: 'add', a: 0xffn, b: 1n }),
  },
  horizonte: 8,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿Qué bandera avisa de que algo no ha cabido en cada suma?',
    opciones: [
      'El acarreo en las dos, porque las dos se pasan del máximo',
      'El desbordamiento en 127 + 1 y el acarreo en 255 + 1',
      'Las dos banderas en las dos sumas',
    ],
    segun: 'las-dos-historias',
    correcta: ([una, otra]) => {
      const [p, s] = [una.estado.banderas, otra.estado.banderas];
      return laQueSeCumple(
        p.cf === 1 && p.of === 0 && s.cf === 1 && s.of === 0,
        p.cf === 0 && p.of === 1 && s.cf === 1 && s.of === 0,
        p.cf === 1 && p.of === 1 && s.cf === 1 && s.of === 1,
      );
    },
    explicacion: ([una, otra]) => {
      const [p, s] = [una.estado, otra.estado];
      const [rp, rs] = [resultadoDe(p), resultadoDe(s)];
      return `Las dos banderas contestan a preguntas distintas. 127 + 1 da ${bits(rp, 8)}, que sin signo es ${sinSigno(rp)} y cabe (CF = ${String(p.banderas.cf)}), y con signo es ${conSigno(rp, 8)}, que no es la suma (OF = ${String(p.banderas.of)}). 255 + 1 da ${bits(rs, 8)}: sin signo se ha perdido un 256 (CF = ${String(s.banderas.cf)}), pero con signo esos bits eran −1 + 1, y ${conSigno(rs, 8)} es correcto (OF = ${String(s.banderas.of)}).`;
    },
  },
};

const menosUno = (signoB: Signo): ConfiguracionDeEnteros => ({
  anchura: 32,
  operacion: 'cmp',
  a: mascara(32),
  b: 0n,
  signoA: 'con-signo',
  signoB,
});

const menosUnoFrenteACero: EscenarioDeEnteros = {
  id: 'menos-uno-frente-a-cero',
  titulo: 'Menos uno frente a cero',
  invitacion:
    'Un programa pregunta si −1 es menor que 0. En una historia el cero está escrito `0u`, sin signo, y en la otra `0`. El procesador hace la misma resta en las dos.',
  configuracion: menosUno('sin-signo'),
  comparar: { rotulos: ['-1 < 0u', '-1 < 0'], configuracion: menosUno('con-signo') },
  horizonte: 33,
  fotogramas: [0, 33],
  prediccion: {
    pregunta: '¿Qué contesta C en cada caso?',
    opciones: [
      'Que sí en los dos: −1 es menor que 0',
      'Que no con `0u` y que sí con `0`',
      'Con `0u` no se sabe, porque mezclar los dos tipos es comportamiento indefinido',
    ],
    segun: 'las-dos-historias',
    correcta: ([mezcla, iguales]) => {
      const [p, s] = [mezcla.estado.veredicto, iguales.estado.veredicto];
      return laQueSeCumple(
        p.valor === 1n && s.valor === 1n,
        p.valor === 0n && s.valor === 1n,
        p.veredicto === 'indefinida',
      );
    },
    explicacion: ([mezcla, iguales]) => {
      const { a, veredicto } = mezcla.estado;
      return `Al mezclar un \`int\` con un \`unsigned int\`, C convierte los dos en \`unsigned int\`. Los bits de −1 leídos sin signo son ${decimal(a)}, que no es menor que 0, y la comparación vale ${sinSigno(veredicto.valor)}. Entre dos \`int\` vale ${sinSigno(iguales.estado.veredicto.valor)}. La resta y las banderas son iguales en las dos historias. Lo que cambia es en cuáles se fija el programa: en SF y OF si hay signo, y en CF si no.`;
    },
  },
};

const restarEsGirar: EscenarioDeEnteros = {
  id: 'restar-es-girar',
  titulo: 'Restar es girar',
  invitacion:
    'Resta 3 − 5 con 8 bits. El procesador no sabe restar: le da la vuelta a los bits del 5, mete un 1 de acarreo y suma. Sigue la aguja.',
  configuracion: conSignos('sin-signo', { anchura: 8, operacion: 'sub', a: 3n, b: 5n }),
  horizonte: 9,
  fotogramas: [0, 1, 5, 9],
  prediccion: {
    pregunta: '¿Qué queda en el registro si 3 − 5 se hace con números sin signo de 8 bits?',
    opciones: [
      'Un 0, porque sin signo no hay nada más pequeño',
      'Un 2: se pierde el signo y queda la diferencia',
      'Los bits `0xFE`, que son 254 o −2 según quién los lea',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) =>
      laQueSeCumple(resultadoDe(estado) === 0n, resultadoDe(estado) === 2n, resultadoDe(estado) === 0xfen),
    explicacion: ([{ estado }]) => {
      const queda = resultadoDe(estado);
      return `Restar 5 es retroceder cinco marcas, y el procesador llega al mismo sitio por el otro lado. Avanza las 251 que le faltan al 5 para dar la vuelta entera, y se para en ${bits(queda, 8)}. Sin signo ahí pone ${sinSigno(queda)} y con signo, ${conSigno(queda, 8)}. Por el camino la aguja no ha cruzado el 0. En una resta eso quiere decir que ha habido que pedir prestado, y el acarreo queda encendido (CF = ${String(estado.banderas.cf)}) para quien quiera enterarse.`;
    },
  },
};

const alEnsanchar: EscenarioDeEnteros = {
  id: 'al-ensanchar',
  titulo: 'Al ensanchar',
  invitacion:
    'El byte `0xFB` pasa de 8 a 32 bits con dos instrucciones distintas. Mira qué ponen en los 24 bits nuevos.',
  configuracion: conSignos('con-signo', { anchura: 8, hasta: 32, operacion: 'movsx', a: 0xfbn, b: 0n }),
  comparar: {
    rotulos: ['MOVSX', 'MOVZX'],
    configuracion: conSignos('sin-signo', { anchura: 8, hasta: 32, operacion: 'movzx', a: 0xfbn, b: 0n }),
  },
  horizonte: 1,
  fotogramas: [0, 1],
  prediccion: {
    pregunta: '¿Con qué se rellenan los bits nuevos?',
    opciones: [
      'Con ceros en los dos casos, que es como no añadir nada',
      'Con unos en el primero y con ceros en el segundo',
      'Con unos en los dos, porque el bit más alto de `0xFB` es 1',
    ],
    segun: 'las-dos-historias',
    correcta: ([copia, ceros]) => {
      const altos = (estado: EstadoDeEnteros): bigint => (resultadoDe(estado) ?? 0n) >> 8n;
      const [p, s] = [altos(copia.estado), altos(ceros.estado)];
      return laQueSeCumple(
        p === 0n && s === 0n,
        p === mascara(24) && s === 0n,
        p === mascara(24) && s === mascara(24),
      );
    },
    explicacion: ([copia, ceros]) => {
      const [p, s] = [resultadoDe(copia.estado), resultadoDe(ceros.estado)];
      return `\`0xFB\` puede ser −5 o 251, y cada instrucción conserva uno de los dos. MOVSX copia el bit de signo y da ${bits(p, 32)}, que sigue siendo ${conSigno(p, 32)}. MOVZX mete ceros y da ${bits(s, 32)}, que sigue siendo ${sinSigno(s)}. Poner ceros a un número negativo lo convertiría en positivo.`;
    },
  },
};

const multiplicarSinSitio: EscenarioDeEnteros = {
  id: 'multiplicar-sin-sitio',
  titulo: 'Multiplicar sin sitio',
  invitacion:
    'Los mismos dos bytes, `0xF0` y `0xFE`, se multiplican sin signo (240 × 254) y con signo (−16 × −2). El producto puede necesitar el doble de bits, así que se reparte en dos registros. Cuenta las vueltas que da la aguja.',
  configuracion: conSignos('sin-signo', { anchura: 8, operacion: 'mul', a: 0xf0n, b: 0xfen }),
  comparar: {
    rotulos: ['240 × 254 con MUL', '−16 × −2 con IMUL'],
    configuracion: conSignos('con-signo', { anchura: 8, operacion: 'imul', a: 0xf0n, b: 0xfen }),
  },
  horizonte: 8,
  fotogramas: [0, 2, 7, 8],
  prediccion: {
    pregunta: '¿En qué se distinguen los dos productos?',
    opciones: [
      'En los dos registros: 60\u202F960 y 32 no se parecen en nada',
      'Solo en la mitad alta; la baja es la misma',
      'En nada: con los mismos bits sale lo mismo',
    ],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => {
      const [p, s] = [sin.estado.final, con.estado.final];
      const [baja, alta] = [p?.resultado === s?.resultado, p?.otraMitad === s?.otraMitad];
      return laQueSeCumple(!baja && !alta, baja && !alta, baja && alta);
    },
    explicacion: ([sin, con]) => {
      const [p, s] = [sin.estado.final, con.estado.final];
      return `La mitad alta cuenta las vueltas completas de la aguja: ${sinSigno(p?.otraMitad ?? null)} con MUL y ${conSigno(s?.otraMitad ?? null, 8)} con IMUL, porque la última copia se resta y deshace todas las demás. La baja dice dónde se para, y es la misma marca, ${bits(p?.resultado ?? null, 8)}. Por eso, cuando un compilador solo quiere la mitad baja, usa la misma instrucción con signo y sin él.`;
    },
  },
};

const dividirNoEsDesplazar: EscenarioDeEnteros = {
  id: 'dividir-no-es-desplazar',
  titulo: 'Dividir entre dos no es desplazar',
  invitacion:
    'Mover los bits una posición a la derecha es dividir entre dos, o eso se dice. Pruébalo con −7: a un lado se divide y al otro se desplaza.',
  configuracion: conSignos('con-signo', { anchura: 8, operacion: 'idiv', a: 0xf9n, b: 2n }),
  comparar: {
    rotulos: ['-7 / 2', '-7 >> 1'],
    configuracion: conSignos('con-signo', { anchura: 8, operacion: 'sar', a: 0xf9n, b: 1n }),
  },
  horizonte: 10,
  fotogramas: [0, 1, 10],
  prediccion: {
    pregunta: '¿Cuánto da cada una?',
    opciones: ['−3 las dos', '−4 las dos', '−3 la división y −4 el desplazamiento'],
    segun: 'las-dos-historias',
    correcta: ([division, desplazamiento]) => {
      const valor = (estado: EstadoDeEnteros): bigint => leerConSigno(resultadoDe(estado) ?? 0n, 8);
      const [p, s] = [valor(division.estado), valor(desplazamiento.estado)];
      return laQueSeCumple(p === -3n && s === -3n, p === -4n && s === -4n, p === -3n && s === -4n);
    },
    explicacion: ([division, desplazamiento]) => {
      const [p, s] = [division.estado.final, desplazamiento.estado.final];
      return `−7 entre 2 es −3,5 y hay que redondear. La división se acerca al cero y da ${conSigno(p?.resultado ?? null, 8)}, con ${conSigno(p?.otraMitad ?? null, 8)} de resto. Al desplazar se pierde el bit de las unidades. Ese bit suma 1 o no suma nada, así que quitarlo nunca hace subir el número: da ${conSigno(s?.resultado ?? null, 8)}. Con números positivos coinciden, y de ahí viene la costumbre. Un compilador que cambia la división por un desplazamiento tiene que sumar antes 1 a los negativos.`;
    },
  },
};

const menosElMinimo: EscenarioDeEnteros = {
  id: 'menos-el-minimo',
  titulo: 'El número que no tiene opuesto',
  invitacion:
    'El menor `int` es −2\u202F147\u202F483\u202F648 y no hay ningún +2\u202F147\u202F483\u202F648. Cámbiale el signo. Al lado, lo mismo con el menor `signed char`, −128.',
  configuracion: conSignos('con-signo', { anchura: 32, operacion: 'neg', a: 0x8000_0000n, b: 0n }),
  comparar: {
    rotulos: ['El menor int', 'El menor signed char'],
    configuracion: conSignos('con-signo', { anchura: 8, operacion: 'neg', a: 0x80n, b: 0n }),
  },
  horizonte: 33,
  fotogramas: [0, 1, 33],
  prediccion: {
    pregunta: '¿En cuál de los dos puede confiar un programa de C?',
    opciones: [
      'En ninguno: los dos se quedan como estaban',
      'En el `int`, que es más ancho',
      'En el `signed char`',
    ],
    segun: 'las-dos-historias',
    correcta: ([entero, caracter]) => {
      const [p, s] = [
        entero.estado.veredicto.veredicto === 'definida',
        caracter.estado.veredicto.veredicto === 'definida',
      ];
      return laQueSeCumple(!p && !s, p && !s, !p && s);
    },
    explicacion: ([entero, caracter]) => {
      const [p, s] = [entero.estado, caracter.estado];
      return `En el procesador los dos se quedan como estaban, ${bits(resultadoDe(p), 32)} y ${bits(resultadoDe(s), 8)}, con el desbordamiento encendido. C es otra cosa. Antes de cambiar de signo un \`signed char\` lo convierte en \`int\`, donde ${sinSigno(s.veredicto.valor)} cabe de sobra. Con un \`int\` no hay conversión que lo salve, y el resultado es comportamiento indefinido.`;
    },
  },
};

const libre: EscenarioDeEnteros = {
  id: 'libre',
  titulo: 'A tu aire',
  invitacion:
    'Pulsa cualquier bit, escribe un número, cambia la operación, la anchura o el tipo que tiene en C cada operando. Prueba a encender el acarreo sin encender el desbordamiento, y al revés.',
  configuracion: conSignos('con-signo', { anchura: 8, operacion: 'add', a: 5n, b: 0xfbn }),
  horizonte: 400,
  fotogramas: [0, 8],
};

export const escenariosDeEnteros: readonly [EscenarioDeEnteros, ...EscenarioDeEnteros[]] = [
  unoMasQueElMaximo,
  menosUnoFrenteACero,
  restarEsGirar,
  alEnsanchar,
  multiplicarSinSitio,
  dividirNoEsDesplazar,
  menosElMinimo,
  libre,
];
