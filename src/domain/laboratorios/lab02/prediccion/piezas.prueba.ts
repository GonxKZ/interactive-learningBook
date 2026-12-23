import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { APOSTAR, SALTO, configurar, programa, tras, varios, ver } from './_pruebas/predictor.ts';
import { motorDePrediccion } from './motor.ts';
import type { EstadoDePrediccion } from './tipos.ts';

const { iniciar } = motorDePrediccion;

const lazos = ({ relaciones }: PiezaViva): readonly string[] =>
  relaciones.map(({ tipo, hacia, explicacion }) => `${tipo} ${hacia}: ${explicacion}`);
const explica = (estado: EstadoDePrediccion, id: string): string => ver(estado, id).explicacion;
const cifras = ({ cifras: suyas = [] }: PiezaViva): readonly string[] =>
  suyas.map(({ nombre, valor, categoria }) => `${nombre}: ${valor} (${categoria})`);

const PILA = programa('jal a', 'j fin', 'a:', 'mv s1, ra', 'jal b', 'mv ra, s1', 'ret', 'b:', 'ret', 'fin:');
const conTage = tras(
  configurar({ tipo: 'escrita', filas: 'SSSN', repeticiones: 20 }, { tipo: 'tage', historias: [1, 4] }),
  varios(20),
  APOSTAR,
);

describe('las piezas grandes', () => {
  it('se llaman también como en los libros en inglés y enlazan con el glosario', () => {
    const enPila = tras(configurar(PILA, { tipo: 'gshare' }), varios(2), APOSTAR);
    const nombres = ['tira', 'programa', 'apuesta', 'cuentas', 'contadores', 'historia', 'pila', 'destinos'];
    expect(
      nombres.map((id) => {
        const { padre, nombre, ingles, termino } = ver(enPila, id);
        return [padre, nombre, ingles, termino];
      }),
    ).toEqual([
      [null, 'La tira de saltos', undefined, undefined],
      [null, 'Los saltos del programa', undefined, undefined],
      [null, 'La apuesta', 'branch prediction', 'prediccion-de-saltos'],
      [null, 'Las cuentas', undefined, 'fallo-de-prediccion'],
      [null, 'Tabla de contadores', 'pattern history table', 'contador-saturado'],
      [null, 'La historia', 'global history register', 'historia-de-saltos'],
      [null, 'Pila de direcciones de vuelta', 'return address stack', 'pila-de-direcciones-de-vuelta'],
      [null, 'Últimos destinos', 'branch target buffer', 'btb'],
    ]);
  });

  it('explican qué son y por qué están ahí', () => {
    const estado = tras(configurar(PILA), varios(2), APOSTAR);
    expect(explica(estado, 'tira')).toBe(
      'Los saltos en el orden en que se ejecutan. Los que faltan no se ven, y el predictor tampoco los conoce. Un predictor no lee el programa. Solo ve pasar saltos y sus resultados.',
    );
    expect(explica(estado, 'programa')).toBe(
      'Las instrucciones que saltan. Cada una pasa por la tira tantas veces como se ejecuta. Mirando los fallos de cada una se ve cuál es la difícil.',
    );
    expect(explica(estado, 'apuesta')).toBe(
      'Lo que dice el predictor antes de saber qué hará el salto. Dos bits por salto. Buscar la instrucción siguiente no puede esperar a que se resuelva el salto. Si la apuesta sale bien, no se pierde ni un ciclo.',
    );
    expect(explica(estado, 'cuentas')).toBe(
      'Cuántas veces se ha equivocado el predictor. Cada fallo cuesta 13 ciclos. Hay un salto cada pocas instrucciones, y un núcleo hace varias por ciclo. Por eso unos pocos fallos de más ya se notan en el tiempo.',
    );
    expect(explica(estado, 'pila')).toBe(
      'Cada llamada deja aquí la dirección de detrás, y cada vuelta se lleva la de arriba. Una función se llama desde muchos sitios, y su `ret` vuelve cada vez a uno distinto. Lo que hizo la última vez no sirve, pero la última llamada sin contestar sí.',
    );
    expect(explica(estado, 'destinos')).toBe(
      'Adónde fue la última vez cada salto que lee su destino de un registro. Cuando no hay nada mejor, repetir el último destino acierta si el salto va siempre al mismo sitio.',
    );
    expect(lazos(ver(estado, 'apuesta'))).toEqual([
      'copia pila: Es la dirección que había arriba en la pila.',
    ]);
    for (const id of ['tira', 'programa', 'cuentas', 'pila', 'destinos'])
      expect([id, lazos(ver(estado, id))]).toEqual([id, []]);
  });

  it('las cuentas escriben los números grandes como el libro', () => {
    const larga = tras(
      {
        ...configurar({ tipo: 'escrita', filas: 'SN', repeticiones: 40 }, { tipo: 'no-se-toma' }),
        ciclosPorFallo: 500,
      },
      varios(40),
    );
    expect(cifras(ver(larga, 'cuentas'))).toEqual([
      'Aciertos: 50 % (ilustracion)',
      'Ciclos perdidos: 10\u202F000 (ilustracion)',
    ]);
    expect(cifras(ver(tras(configurar('S'), SALTO), 'cuentas'))).toEqual([
      'Aciertos: 0 % (ilustracion)',
      'Ciclos perdidos: 13 (ilustracion)',
    ]);
  });
});

describe('un salto', () => {
  it('dice qué apostó el predictor y qué ha costado', () => {
    const estado = tras(configurar('SSN'), varios(2));
    expect(explica(estado, 'salto-1')).toBe(
      'Se toma. El predictor había dicho que no. Las instrucciones que entraron detrás no servían. Tirarlas y volver a empezar cuesta 13 ciclos.',
    );
    expect(explica(estado, 'salto-2')).toBe(
      'Se toma. El predictor había dicho que sí. Las instrucciones que entraron detrás eran las buenas y no se ha perdido nada.',
    );
    expect(explica(estado, 'salto-3')).toBe(
      'El salto que toca ahora. El núcleo ya necesita saber qué instrucción va detrás. El resultado se conocerá dentro de varios ciclos, y parar hasta entonces costaría esos ciclos en cada salto.',
    );
    expect(ver(estado, 'salto-3')).toMatchObject({ padre: 'tira', nombre: 'Salto 3: salto A', partes: [] });
    expect(lazos(ver(estado, 'salto-1'))).toEqual([
      'describe sitio-0: Es una de las veces que se ejecuta esta instrucción.',
    ]);
  });

  it('no hay más saltos que los que han pasado y el que toca', () => {
    const existe = (estado: EstadoDePrediccion, id: string) =>
      motorDePrediccion.examinar(estado, id) !== null;
    const enMedio = tras(configurar('SSN'), SALTO);
    expect(['salto-0', 'salto-1', 'salto-2', 'salto-3'].map((id) => existe(enMedio, id))).toEqual([
      false,
      true,
      true,
      false,
    ]);
    const alFinal = tras(configurar('SSN'), varios(3));
    expect(
      ['salto-3', 'salto-4', 'x-salto-1', 'salto-1-x', 'salto-1/2', 'nada'].map((id) => existe(alFinal, id)),
    ).toEqual([true, false, false, false, false, false]);
  });

  it('de una llamada por registro se dice que hay que acertar adónde', () => {
    const puntero = tras(configurar(programa('li a0, 0x100c', 'jalr a0', 'nop', 'ret')), SALTO);
    expect(ver(puntero, 'sitio-0')).toMatchObject({
      nombre: 'Salto de 0x1008: jalr a0',
      valor: '1 fallo en 1 vez',
      explicacion:
        'Salta a la función que diga un registro y guarda la dirección a la que hay que volver. Salta siempre. Lo que el predictor tiene que acertar es adónde, y no puede esperar a leer el registro.',
    });
    expect(ver(puntero, 'destinos').valor).toBe('0x1008 fue a 0x100c');
    // Sin nada que leer de un registro, la tabla de destinos no aparece.
    const directa = tras(configurar(programa('jal f', 'f:', 'nop')), SALTO);
    expect(motorDePrediccion.examinar(directa, 'destinos')).toBeNull();
  });

  it('los últimos destinos se leen en fila', () => {
    const dos = configurar(programa('li a0, 0x100c', 'jr a0', 'nop', 'li a1, 0x1018', 'jr a1', 'nop', 'nop'));
    expect(ver(tras(dos, varios(2)), 'destinos').valor).toMatch(/^0x\w+ fue a 0x\w+, 0x\w+ fue a 0x\w+$/u);
  });

  it('una vuelta se falla cuando nadie sabe adónde va', () => {
    const sinPila = tras(configurar(PILA, { pila: 0 }), varios(4));
    expect(ver(sinPila, 'salto-3')).toMatchObject({ valor: 'Va a 0x1010, fallado', nombre: 'Salto 3: ret' });
    expect(explica(sinPila, 'salto-3')).toBe(
      'Un salto que se toma siempre y va a 0x1010. Aquí no hay que acertar si salta. Hay que acertar adónde.',
    );
  });

  it('cada instrucción de salto cuenta lo que hace según su clase', () => {
    const adonde =
      'Salta siempre. Lo que el predictor tiene que acertar es adónde, y no puede esperar a leer el registro.';
    const deTodo = iniciar(
      configurar(programa('li a0, 0x1010', 'jal f', 'jr a0', 'beqz zero, fin', 'f:', 'ret', 'fin:')),
    );
    const lineas = ver(deTodo, 'programa').partes.map((id) => {
      const { padre, nombre, explicacion, relaciones } = ver(deTodo, id);
      expect([padre, relaciones]).toEqual(['programa', []]);
      return `${nombre}. ${explicacion}`;
    });
    expect(lineas.toSorted()).toEqual([
      `Salto de 0x1008: jal f. Salta a una función y guarda en un registro la dirección a la que hay que volver. Salta siempre al mismo sitio, que va escrito en el programa, así que no hay nada que adivinar.`,
      `Salto de 0x100c: jr a0. Salta a la dirección que hay en un registro. ${adonde}`,
      `Salto de 0x1010: beqz zero, fin. Compara dos registros y salta o sigue según lo que salga. El predictor no mira los registros. Reconoce el salto por su dirección y con ella busca lo que ha aprendido.`,
      `Salto de 0x1014: ret. Vuelve de una función a la dirección que guardó la llamada. ${adonde}`,
    ]);
    expect(cifras(ver(iniciar(configurar('S')), 'sitio-0'))).toEqual([]);
    expect(cifras(ver(tras(configurar('S'), SALTO), 'sitio-0'))).toEqual([
      'Veces que se ha tomado: 1 (ilustracion)',
    ]);
  });
});

describe('en qué se fija el predictor', () => {
  it.each([
    ['se-toma', 'Este predictor dice lo mismo de todos los saltos.'],
    ['no-se-toma', 'Este predictor dice lo mismo de todos los saltos.'],
    ['hacia-atras', 'Este predictor solo mira si el destino queda detrás o delante.'],
    ['un-bit', 'con ella busca lo que ha aprendido.'],
    ['tage', 'con ella busca lo que ha aprendido.'],
  ] as const)('%s', (tipo, esperado) => {
    expect(explica(iniciar(configurar('S', { tipo })), 'sitio-0')).toContain(esperado);
  });
});

describe('lo que recuerda el predictor', () => {
  it('la tabla dice cómo se elige un contador', () => {
    const compartidos =
      'Los contadores no guardan de qué salto son. Si a dos saltos les toca el mismo, cada uno cambia lo que el otro ha aprendido.';
    expect(explica(iniciar(configurar('S')), 'contadores')).toBe(
      `Una memoria pequeña con 8 contadores. A cada salto le toca uno según su dirección. ${compartidos}`,
    );
    expect(explica(iniciar(configurar('S', { tipo: 'gshare' })), 'contadores')).toBe(
      `Una memoria pequeña con 8 contadores. Se elige uno mezclando la dirección del salto con los últimos resultados. ${compartidos}`,
    );
  });

  it('un contador de dos bits aguanta una sorpresa y uno de un bit no', () => {
    const dosBits = tras(configurar('NS'), APOSTAR);
    expect(ver(dosBits, 'contador-0')).toMatchObject({
      padre: 'contadores',
      nombre: 'Contador 0',
      termino: 'contador-saturado',
      explicacion:
        'Va de 0 a 3. Sube uno cuando el salto se toma y baja uno cuando no. Con 2 o 3 dice que sí. Cuando está en un extremo, hacen falta dos sorpresas seguidas para que cambie de opinión. Así la salida de un bucle no le hace olvidar las vueltas.',
    });
    expect(lazos(ver(dosBits, 'contador-0'))).toEqual([
      'controla apuesta: Es el contador que le toca al salto de ahora.',
    ]);
    const unBit = tras(configurar('NS', { tipo: 'un-bit' }), APOSTAR);
    expect(ver(unBit, 'contador-0').valor).toBe('0: no');
    expect(explica(unBit, 'contador-0')).toBe(
      'Un bit que guarda lo que hizo el salto la última vez. Una sola excepción basta para que cambie de opinión, y luego se equivoca otra vez al volver a lo normal.',
    );
  });

  it('la historia dice cuántos resultados guarda, también si es uno', () => {
    const porque =
      'Lo que hace un salto depende a menudo de lo que han hecho los anteriores. Con esto el predictor puede notarlo.';
    const conBits = (bitsDeHistoria: number): EstadoDePrediccion =>
      iniciar(configurar('S', { tipo: 'gshare', bitsDeHistoria }));
    expect(explica(conBits(3), 'historia')).toBe(
      `Los últimos 3 resultados de todos los saltos, sean del que sean, con el más reciente a la derecha. S es que se tomó y N que no. ${porque}`,
    );
    expect(explica(conBits(1), 'historia')).toBe(
      `El resultado del último salto, sea el que sea. S es que se tomó y N que no. ${porque}`,
    );
    expect(motorDePrediccion.examinar(conBits(0), 'historia')).toBeNull();
    expect(lazos(ver(conBits(3), 'historia'))).toEqual([
      'controla contadores: Mezclada con la dirección del salto, decide qué entrada se lee.',
    ]);
  });

  it('cada tabla de TAGE dice cuánto mira hacia atrás', () => {
    const porque =
      'Una historia larga ve más lejos, pero tarda más en aprender porque hay muchos más casos distintos. Con varias tablas, cada salto usa la que le hace falta.';
    expect(ver(conTage, 'tabla-1')).toMatchObject({
      padre: null,
      nombre: 'Tabla 1',
      explicacion: `Distingue los casos por el último resultado y guarda una etiqueta para reconocerlos. ${porque}`,
    });
    expect(explica(conTage, 'tabla-2')).toBe(
      `Distingue los casos por los últimos 4 resultados y guarda una etiqueta para reconocerlos. ${porque}`,
    );
    expect(lazos(ver(conTage, 'tabla-1'))).toEqual([
      'necesita historia: De ella salen el número de entrada y la etiqueta.',
    ]);
  });

  it('una entrada de TAGE enseña su etiqueta y dice si es la que manda', () => {
    const { decide } = conTage.apuesta ?? { decide: null };
    expect([decide?.tabla, decide?.entrada]).toEqual([1, 0]);
    const manda = ver(conTage, 'tabla-1/0');
    expect(manda).toMatchObject({
      nombre: 'Tabla 1, entrada 0',
      valor: '7: sí',
      explicacion:
        'Un caso apuntado: qué suele hacer un salto después de unos resultados concretos. El contador va de 0 a 7 y desde 4 dice que sí. La etiqueta evita casi siempre que otro salto se crea que este contador es suyo.',
    });
    expect(lazos(manda)).toEqual([
      'controla apuesta: De las que reconocen el caso, es la que mira más atrás.',
    ]);
    expect(cifras(ver(conTage, 'tabla-2/4'))).toEqual([
      'Etiqueta: 0x17 (ilustracion)',
      'Utilidad, de 0 a 3: 0 (ilustracion)',
    ]);
    expect(lazos(ver(conTage, 'tabla-2/4'))).toEqual([]);
    expect(lazos(ver(conTage, 'apuesta'))).toEqual([
      'copia tabla-1/0: Vale 7 y dice que sí.',
      'compite contador-0: Habría decidido si la otra no tuviera apuntado este caso. Dice que sí.',
    ]);
  });

  it('cada dirección de la pila dice cuándo se usará', () => {
    const llena = tras(configurar(PILA), varios(2));
    const que = 'La dirección de la instrucción que hay detrás de una llamada.';
    expect(ver(llena, 'pila/0')).toMatchObject({
      nombre: 'Dirección 1 de la pila',
      valor: '0x1004',
      explicacion: `${que} Espera a que vuelvan las funciones que se llamaron después.`,
      relaciones: [],
    });
    expect(explica(llena, 'pila/1')).toBe(`${que} Es la de arriba, y la usará la próxima vuelta.`);
  });
});
