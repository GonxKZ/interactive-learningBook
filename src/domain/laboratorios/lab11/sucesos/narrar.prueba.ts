/** Las frases, enteras, como las lee alguien. */
import { describe, expect, it } from 'vitest';
import { ElHilo, describir, enCifras, enLista, enTiempo, narrar } from './narrar.ts';
import { iniciar, reducir } from './reducir.ts';
import type { ConfiguracionDeSucesos, EstadoDeSucesos, SucesoDeSucesos } from './tipos.ts';

describe('los números y las listas', () => {
  it.each([
    [0, '0'],
    [1.5, '1,5'],
    [2.04, '2'],
    [9999, '9999'],
    [12_345, '12\u202f345'],
    [1_234_567.8, '1\u202f234\u202f567,8'],
  ])('%d', (numero, escrito) => {
    expect(enCifras(numero)).toBe(escrito);
  });

  it.each([
    [999, '999 µs'],
    [1000, '1 ms'],
    [4932, '4,9 ms'],
  ])('%d microsegundos', (micros, escrito) => {
    expect(enTiempo(micros)).toBe(escrito);
  });

  it('una lista se lee como una lista', () => {
    expect([[], ['1'], ['1', '14'], ['1', '14', '37']].map(enLista)).toEqual([
      '',
      '1',
      '1 y 14',
      '1, 14 y 37',
    ]);
  });

  it('cada hilo se llama por lo que hace', () => {
    expect([ElHilo(13, 'cliente'), ElHilo(0, 'avisos'), ElHilo(2, 'grupo')]).toEqual([
      'El hilo 14',
      'El hilo',
      'El trabajador 2',
    ]);
  });
});

const unico = { hilo: 0, papel: 'avisos' } as const;
const trabajador = { hilo: 1, papel: 'grupo' } as const;
const elDe14 = { hilo: 13, papel: 'cliente' } as const;

/** Los casos se nombran con la frase que tienen que dar. */
const FRASES: readonly (readonly [string, SucesoDeSucesos])[] = [
  [
    'Llegan 300 bytes a la conexión 14. El sistema los guarda y la apunta en la lista de avisos.',
    { tipo: 'llega', conexion: 13, bytes: 300, faltan: 0, encuentra: 'aviso' },
  ],
  [
    'Llega 1 byte a la conexión 14. Ya estaba en la lista de avisos, y no se apunta dos veces. El cliente todavía tiene que mandar 20 más.',
    { tipo: 'llega', conexion: 13, bytes: 1, faltan: 20, encuentra: 'ya-avisado' },
  ],
  [
    'Llegan 300 bytes a la conexión 14. El sistema los deja en el búfer que el programa le había dado, y apunta que esa lectura está hecha.',
    { tipo: 'llega', conexion: 13, bytes: 300, faltan: 0, encuentra: 'bufer' },
  ],
  [
    'Llegan 300 bytes a la conexión 14. El sistema no tiene encargada ninguna lectura de esa conexión, así que se quedan en su búfer.',
    { tipo: 'llega', conexion: 13, bytes: 300, faltan: 0, encuentra: 'sin-bufer' },
  ],
  [
    'Llegan 300 bytes a la conexión 14. Era lo que esperaba el hilo que la atiende.',
    { tipo: 'llega', conexion: 13, bytes: 300, faltan: 0, encuentra: 'su-hilo' },
  ],
  [
    'Llegan 300 bytes a la conexión 14. Su hilo está con otra cosa y los leerá después.',
    { tipo: 'llega', conexion: 13, bytes: 300, faltan: 0, encuentra: 'su-hilo-ocupado' },
  ],
  [
    'Llegan 300 bytes a la conexión 14. Ningún hilo atiende todavía esa conexión: se quedan esperando en el sistema.',
    { tipo: 'llega', conexion: 13, bytes: 300, faltan: 0, encuentra: 'nadie' },
  ],
  [
    'El cliente de la conexión 14 cuelga. Para el sistema es una novedad como otra cualquiera.',
    { tipo: 'cuelga', conexion: 13 },
  ],
  [
    'El hilo 14 se pone en marcha. Llevaba dormido 100 µs.',
    { tipo: 'despierta', ...elDe14, espera: 'cliente', dormido: 100 },
  ],
  [
    'El hilo 14 ya tiene qué hacer, pero todos los núcleos están ocupados: espera turno.',
    { tipo: 'sin-nucleo', ...elDe14, delante: 0 },
  ],
  [
    'El hilo 14 ya tiene qué hacer, pero todos los núcleos están ocupados: espera turno, con 2 delante.',
    { tipo: 'sin-nucleo', ...elDe14, delante: 2 },
  ],
  [
    'El hilo pregunta y recoge 1 aviso, de la conexión 14.',
    { tipo: 'recoge-avisos', ...unico, avisos: [13], vuelven: true, quedan: 0 },
  ],
  [
    'El hilo pregunta y recoge 2 avisos, de las conexiones 14 y 1. Queda 1 conexión para la próxima vez.',
    { tipo: 'recoge-avisos', ...unico, avisos: [13, 0], vuelven: false, quedan: 1 },
  ],
  [
    'El hilo pregunta y recoge 2 avisos, de las conexiones 14 y 1. Quedan 3 conexiones para la próxima vez.',
    { tipo: 'recoge-avisos', ...unico, avisos: [13, 0], vuelven: false, quedan: 3 },
  ],
  [
    'El hilo llama al sistema y recoge 2 lecturas, 1 lectura de disco y 1 respuesta enviada.',
    {
      tipo: 'recoge-hechas',
      ...unico,
      sinLlamar: false,
      colaIgual: false,
      hechas: [
        { que: 'lectura', conexion: 0, bytes: 10 },
        { que: 'respuesta', conexion: 1, bytes: 0 },
        { que: 'lectura', conexion: 2, bytes: 10 },
        { que: 'disco', conexion: 3, bytes: 0 },
      ],
    },
  ],
  [
    'El hilo mira la cola, sin llamar al sistema, y encuentra 1 lectura.',
    {
      tipo: 'recoge-hechas',
      ...unico,
      sinLlamar: true,
      colaIgual: false,
      hechas: [{ que: 'lectura', conexion: 0, bytes: 10 }],
    },
  ],
  [
    'El programa pide otra lectura de la conexión 14. Ya había 300 bytes esperando, y el sistema los pasa a su búfer en el acto.',
    { tipo: 'lee-en-el-acto', conexion: 13, bytes: 300, quedan: 0, colaIgual: false },
  ],
  [
    'El programa pide otra lectura de la conexión 14. Ya había 1 byte esperando, y el sistema lo pasa a su búfer en el acto.',
    { tipo: 'lee-en-el-acto', conexion: 13, bytes: 1, quedan: 0, colaIgual: false },
  ],
  [
    'El programa pide otra lectura de la conexión 14. Ya había 512 bytes esperando, y el sistema los pasa a su búfer en el acto. En el búfer no cabía más, y quedan 88 en el sistema.',
    { tipo: 'lee-en-el-acto', conexion: 13, bytes: 512, quedan: 88, colaIgual: false },
  ],
  [
    'El programa pide otra lectura de la conexión 14. Ya había 512 bytes esperando, y el sistema los pasa a su búfer en el acto. En el búfer no cabía más, y queda 1 en el sistema.',
    { tipo: 'lee-en-el-acto', conexion: 13, bytes: 512, quedan: 1, colaIgual: false },
  ],
  [
    'El programa pide otra lectura de la conexión 14, y el sistema le contesta en el acto que el cliente ha colgado.',
    { tipo: 'lee-en-el-acto', conexion: 13, bytes: 0, quedan: 0, colaIgual: false },
  ],
  [
    'El hilo lee 300 bytes de la conexión 14. La petición está entera.',
    { tipo: 'lee', ...unico, conexion: 13, bytes: 300, faltan: 0, quedan: 0 },
  ],
  [
    'El hilo lee 300 bytes de la conexión 14. A la petición le faltan 20.',
    { tipo: 'lee', ...unico, conexion: 13, bytes: 300, faltan: 20, quedan: 0 },
  ],
  [
    'El hilo lee 512 bytes de la conexión 14. En el búfer no cabía más, y quedan 388 en el sistema.',
    { tipo: 'lee', ...unico, conexion: 13, bytes: 512, faltan: 388, quedan: 388 },
  ],
  [
    'El hilo lee 512 bytes de la conexión 14. En el búfer no cabía más, y queda 1 en el sistema.',
    { tipo: 'lee', ...unico, conexion: 13, bytes: 512, faltan: 1, quedan: 1 },
  ],
  ['El hilo intenta leer la conexión 14 y no hay nada.', { tipo: 'nada-que-leer', ...unico, conexion: 13 }],
  [
    'En el búfer de la conexión 14 ya están sus 300 bytes, la petición entera.',
    { tipo: 'ya-estaba', ...unico, conexion: 13, bytes: 300, faltan: 0 },
  ],
  [
    'En el búfer de la conexión 14 ya está su byte, y a la petición le faltan 20.',
    { tipo: 'ya-estaba', ...unico, conexion: 13, bytes: 1, faltan: 20 },
  ],
  [
    'El hilo necesita algo del disco para la conexión 14 y se duerme hasta tenerlo, dentro de 5 ms. Mientras duerme, nadie atiende a los demás.',
    { tipo: 'va-al-disco', ...unico, conexion: 13, tarda: 5000 },
  ],
  [
    'El trabajador 1 necesita algo del disco para la conexión 14 y se duerme hasta tenerlo, dentro de 5 ms.',
    { tipo: 'va-al-disco', ...trabajador, conexion: 13, tarda: 5000 },
  ],
  [
    'El programa le pide al sistema la lectura de disco que necesita la conexión 14. Tardará 5 ms, y nadie se para a esperarla.',
    { tipo: 'pide-al-disco', conexion: 13, tarda: 5000 },
  ],
  ['El disco termina la lectura para la conexión 14.', { tipo: 'trae-el-disco', conexion: 13, hilo: null }],
  [
    'El hilo se pone a calcular la respuesta para la conexión 14. Tardará 5 ms. Mientras tanto, nadie atiende a los demás.',
    { tipo: 'empieza-a-calcular', ...unico, conexion: 13, tarda: 5000 },
  ],
  [
    'El trabajador 1 se pone a calcular la respuesta para la conexión 14. Tardará 5 ms.',
    { tipo: 'empieza-a-calcular', ...trabajador, conexion: 13, tarda: 5000 },
  ],
  [
    'El trabajador 1 termina el cálculo para la conexión 14.',
    { tipo: 'calculado', ...trabajador, conexion: 13, tarda: 5000 },
  ],
  [
    'El hilo deja la conexión 14 en la cola del grupo de trabajo, y vuelve a lo suyo.',
    { tipo: 'encarga', ...unico, conexion: 13, delante: 0 },
  ],
  [
    'El hilo deja la conexión 14 en la cola del grupo de trabajo, con 3 delante, y vuelve a lo suyo.',
    { tipo: 'encarga', ...unico, conexion: 13, delante: 3 },
  ],
  ['El trabajador 1 coge el encargo de la conexión 14.', { tipo: 'coge', ...trabajador, conexion: 13 }],
  [
    'El hilo 14 contesta a la conexión 14. El cliente ha esperado 9 µs.',
    { tipo: 'contesta', ...elDe14, conexion: 13, tardo: 9, yaEnviada: false },
  ],
  [
    'El cliente de la conexión 14 tiene su respuesta a los 13 µs.',
    { tipo: 'contesta', ...unico, conexion: 13, tardo: 13, yaEnviada: true },
  ],
  [
    'El hilo se entera de que el cliente de la conexión 14 ha colgado, y la cierra.',
    { tipo: 'se-despide', ...unico, conexion: 13 },
  ],
  [
    'El hilo 14 se duerme hasta que diga algo el cliente de la conexión 2.',
    { tipo: 'se-duerme', ...elDe14, espera: 'cliente', conexion: 1 },
  ],
  [
    'El hilo no tiene nada que hacer y se duerme hasta que el sistema lo avise.',
    { tipo: 'se-duerme', ...unico, espera: 'avisos', conexion: null },
  ],
  [
    'El trabajador 1 se duerme hasta que haya otro encargo.',
    { tipo: 'se-duerme', ...trabajador, espera: 'encargos', conexion: null },
  ],
  [
    'El trabajador 1 se duerme hasta que conteste el disco.',
    { tipo: 'se-duerme', ...trabajador, espera: 'disco', conexion: null },
  ],
  ['El hilo 14 ya no tiene a quién atender y termina.', { tipo: 'acaba', ...elDe14 }],
  ['No se puede.', { tipo: 'no-procede', porque: 'No se puede.' }],
];

it.each(FRASES)('%s', (frase, suceso) => {
  expect(narrar(suceso).texto).toBe(frase);
});

const UNO: ConfiguracionDeSucesos = {
  modo: 'reactor',
  conexiones: 3,
  hilos: 1,
  grupo: 0,
  nucleos: 1,
  aviso: 'nivel',
  apurar: false,
  avisosPorVez: 8,
  bufer: 512,
  peticiones: [{ conexion: 1, trozos: [{ en: 10, bytes: 300 }], disco: 0, calculo: 0 }],
};

/** Lo que se anuncia antes de cada paso, hasta que no queda nada. */
function anuncios(cambios: Partial<ConfiguracionDeSucesos>): readonly string[] {
  let estado: EstadoDeSucesos = iniciar({ ...UNO, ...cambios });
  const dichos: string[] = [];
  for (let paso = 0; paso < 40; paso += 1) {
    const dicho = describir({ tipo: 'sigue' }, estado);
    dichos.push(dicho);
    if (dicho === 'No queda nada previsto') return dichos;
    ({ estado } = reducir(estado, { tipo: 'sigue' }));
  }
  throw new Error('no termina');
}

const LARGA = [{ conexion: 1, trozos: [{ en: 10, bytes: 1 }], disco: 100, calculo: 100 }] as const;

describe('lo que se anuncia antes de cada paso', () => {
  it('en un reactor', () => {
    expect(anuncios({})).toEqual([
      'Llegan 300 bytes a la conexión 2',
      'El hilo se pone en marcha',
      'El hilo recoge lo que tiene el sistema para él',
      'El hilo lee la conexión 2',
      'El hilo contesta a la conexión 2',
      'No queda nada previsto',
    ]);
  });

  it('con el disco y un cálculo en manos de un trabajador', () => {
    expect(anuncios({ grupo: 1, peticiones: LARGA })).toEqual([
      'Llega 1 byte a la conexión 2',
      'El hilo se pone en marcha',
      'El hilo recoge lo que tiene el sistema para él',
      'El hilo lee la conexión 2',
      'El hilo pasa la conexión 2 al grupo de trabajo',
      'El trabajador 1 se pone en marcha',
      'El disco termina la lectura para la conexión 2',
      'El trabajador 1 se pone en marcha',
      'El trabajador 1 termina el cálculo para la conexión 2',
      'El trabajador 1 contesta a la conexión 2',
      'No queda nada previsto',
    ]);
  });

  it('con el disco pedido por adelantado', () => {
    expect(anuncios({ modo: 'proactor', peticiones: LARGA })).toContain(
      'El disco termina la lectura para la conexión 2',
    );
  });

  it('lo que hace el lector', () => {
    const estado = iniciar(UNO);
    const dicho = (clase: 'corta' | 'con-disco' | 'con-calculo' | 'a-medias'): string =>
      describir({ tipo: 'habla', conexion: 0, clase }, estado);
    expect([dicho('corta'), dicho('con-disco'), dicho('con-calculo'), dicho('a-medias')]).toEqual([
      'El cliente de la conexión 1 pide algo sencillo',
      'El cliente de la conexión 1 pide algo que está en el disco',
      'El cliente de la conexión 1 pide algo que hay que calcular',
      'El cliente de la conexión 1 manda media petición y se calla',
    ]);
    expect(describir({ tipo: 'cuelga', conexion: 2 }, estado)).toBe('El cliente de la conexión 3 cuelga');
    const aMedias = reducir(estado, { tipo: 'habla', conexion: 2, clase: 'a-medias' }).estado;
    expect(describir({ tipo: 'habla', conexion: 2, clase: 'corta' }, aMedias)).toBe(
      'El cliente de la conexión 3 manda lo que le faltaba',
    );
    const entera = reducir(aMedias, { tipo: 'habla', conexion: 2, clase: 'corta' }).estado;
    expect(describir({ tipo: 'habla', conexion: 2, clase: 'corta' }, entera)).toBe(
      'El cliente de la conexión 3 pide algo sencillo',
    );
  });
});
