import { describe, expect, it } from 'vitest';
import { MENSAJES } from '../../contenido/laminas/lam-donde-vive-cada-servicio/casos.ts';
import lamina from '../../contenido/laminas/lam-donde-vive-cada-servicio/lamina.ts';
import {
  CARTAS,
  estadoDelPaso,
  montaje,
  REPOSO,
} from '../../contenido/laminas/lam-donde-vive-cada-servicio/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-donde-vive-cada-servicio/casos.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { letrasQueSeSalen } from './solidos.ts';

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ pieza }, paso) => ({ recorrido: id, paso, pieza })),
);
const TODOS: readonly Estado[] = [
  REPOSO,
  ...PASOS.map(({ recorrido, paso }) => estadoDelPaso(recorrido, paso)),
];
const buscar = (estado: Estado, id: string): Solido => {
  const hallado = montaje(estado).solidos.find((solido) => solido.id === id);
  if (hallado === undefined) throw new Error(`No está ${id}`);
  return hallado;
};
/** Los pasos se cuentan desde 1, como en la lámina. */
const en = (recorrido: string, paso: number): Estado => estadoDelPaso(recorrido, paso - 1);
const pasosDe = (recorrido: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, i) =>
    estadoDelPaso(recorrido, i),
  );
/** Si lo que está en el centro de una pieza cae encima de otra. */
const encimaDe = (uno: Solido, otro: Solido): boolean =>
  'mide' in otro &&
  Math.abs(uno.en[0] - otro.en[0]) <= otro.mide[0] / 2 &&
  Math.abs(uno.en[2] - otro.en[2]) <= otro.mide[2] / 2;
const esta = (estado: Estado, id: string, encima: string): boolean =>
  encimaDe(buscar(estado, id), buscar(estado, encima));
const inclinada = (estado: Estado, id: string): boolean =>
  (buscar(estado, id).giro ?? [0, 0, 0]).some((grados) => grados !== 0);
const letrero = (estado: Estado, id: string): string => buscar(estado, id).impresos?.[0]?.texto ?? '';
const tendido = (estado: Estado, id: string): boolean => {
  const suyo = buscar(estado, id);
  return suyo.forma === 'hilo' && Math.hypot(...suyo.en.map((v, eje) => v - (suyo.hasta[eje] ?? 0))) > 0.5;
};
/** Por los hilos que están siempre a la vista pasa algo cuando se encienden. */
const encendido = (estado: Estado, id: string): boolean => (buscar(estado, id).luz ?? 0) > 0.5;
/** Quién tiene el procesador en una isla, por las banderas que están levantadas. */
const levantadas = (estado: Estado, isla: string): readonly string[] =>
  montaje(estado)
    .solidos.filter((uno) => uno.id.startsWith(`bandera-${isla}-`) && 'mide' in uno && uno.mide[0] > 1)
    .map(({ id }) => id.replace('bandera-', ''));

describe('el montaje de los tres núcleos', () => {
  it('conserva los mismos sólidos en todos los pasos, para que se muevan y no aparezcan', () => {
    const [reposo, ...otros] = TODOS.map((estado) => montaje(estado).solidos.map(({ id }) => id));
    expect(new Set(reposo).size).toBe(reposo?.length);
    for (const otro of otros) expect(otro).toEqual(reposo);
  });

  it('en cada paso se enciende la pieza de la que se habla', () => {
    for (const { recorrido, paso, pieza } of PASOS) {
      const suyos = montaje(estadoDelPaso(recorrido, paso)).solidos.filter((uno) => uno.pieza === pieza);
      expect(
        suyos.some(({ luz }) => (luz ?? 0) >= 0.8),
        `${recorrido} ${String(paso + 1)}`,
      ).toBe(true);
    }
  });

  it('en cada paso cambia de sitio, de tamaño o de texto algo más que la luz', () => {
    const sinLuz = (estado: Estado): string =>
      JSON.stringify(montaje(estado).solidos.map(({ luz: _, pieza: __, ...resto }) => resto));
    for (const { id, pasos } of lamina.recorridos)
      pasos.slice(1).forEach((_, i) => {
        expect(sinLuz(estadoDelPaso(id, i + 1)), `${id} ${String(i + 2)}`).not.toBe(
          sinLuz(estadoDelPaso(id, i)),
        );
      });
  });

  it('la letra cabe en su papel', () => {
    for (const estado of TODOS) expect(letrasQueSeSalen(montaje(estado).solidos)).toEqual([]);
  });

  it('en cada ordenador hay un procesador, y nunca lo tienen dos', () => {
    for (const estado of TODOS)
      for (const isla of ['mono', 'micro', 'exo'])
        expect(levantadas(estado, isla).length, `${String(estado.recorrido)} ${isla}`).toBeLessThanOrEqual(1);
  });
});

describe('dónde vive cada servicio', () => {
  it('los archivos están en el oro en el monolítico, y fuera de él en los otros dos', () => {
    const sobreElOro = (isla: string): boolean => esta(REPOSO, `tarjeta-${isla}-archivos`, `oro-${isla}`);
    expect(['mono', 'micro', 'exo'].map(sobreElOro)).toEqual([true, false, false]);
  });

  it('en el exonúcleo van dentro del programa', () => {
    expect(esta(REPOSO, 'tarjeta-exo-archivos', 'tarjeta-exo-programa')).toBe(true);
    expect(esta(REPOSO, 'tarjeta-micro-archivos', 'tarjeta-micro-programa')).toBe(false);
  });

  it('el oro del monolítico es el mayor', () => {
    const [mono, micro, exo] = ['mono', 'micro', 'exo'].map((isla) => {
      const oro = buscar(REPOSO, `oro-${isla}`);
      return 'mide' in oro ? oro.mide[2] : 0;
    });
    expect(mono).toBeGreaterThan(exo ?? 0);
    expect(exo).toBeGreaterThan(micro ?? 0);
  });

  it('un servicio lleva el mismo dibujo en las tres islas', () => {
    const dibujo = (id: string): readonly string[] =>
      montaje(REPOSO)
        .solidos.filter((uno) => uno.id.startsWith(`${id}-carpeta`) || uno.id.startsWith(`${id}-pestana`))
        .map((uno) => `${uno.forma} ${uno.material} ${'mide' in uno ? uno.mide.join() : ''}`);
    expect(dibujo('mono-archivos')).toHaveLength(6);
    expect(dibujo('micro-archivos')).toEqual(dibujo('mono-archivos'));
    expect(dibujo('exo-archivos')).toEqual(dibujo('mono-archivos'));
  });
});

describe('los mensajes del micronúcleo', () => {
  const sellos = (estado: Estado): number => {
    const buzon = buscar(estado, 'tarjeta-mensajes');
    const cara = buzon.en[1] + ('mide' in buzon ? buzon.mide[1] : 0);
    return MENSAJES.filter((id) => buscar(estado, `sello-${id}`).en[1] >= cara).length;
  };

  it('cada uno para en el núcleo antes de llegar, y allí deja un sello', () => {
    const { pasos = [] } = lamina.recorridos.find(({ id }) => id === 'leer-en-el-micronucleo') ?? {};
    for (const id of MENSAJES) {
      const suyo = pasos.findIndex(({ pieza }) => pieza === id) + 1;
      const donde = [suyo - 1, suyo, suyo + 1].map((paso) =>
        esta(en('leer-en-el-micronucleo', paso), `sobre-${id}`, 'tarjeta-mensajes'),
      );
      expect(donde, id).toEqual([false, true, false]);
    }
  });

  it('al final hay cinco sellos: cuatro mensajes y un aviso', () => {
    expect(sellos(REPOSO)).toBe(0);
    expect(sellos(en('leer-en-el-micronucleo', 10))).toBe(5);
    expect(MENSAJES.filter((id) => CARTAS[id].de !== 'disco')).toHaveLength(4);
  });

  it('un hilo no se tiende hasta que se manda su mensaje', () => {
    expect(tendido(REPOSO, 'mensaje-1-sale')).toBe(false);
    expect(tendido(en('leer-en-el-micronucleo', 2), 'mensaje-1-sale')).toBe(true);
    expect(tendido(en('leer-en-el-micronucleo', 2), 'mensaje-2-sale')).toBe(false);
  });

  it('con una cola son ocho cruces y cuatro copias, y como lo hace L4, cuatro y ninguna', () => {
    expect(
      pasosDe('un-mensaje').map((estado) => [
        letrero(estado, 'cuenta-de-cruces'),
        letrero(estado, 'cuenta-de-copias'),
      ]),
    ).toEqual([
      ['2 cruces', '1 copia'],
      ['4 cruces', '2 copias'],
      ['6 cruces', '3 copias'],
      ['8 cruces', '4 copias'],
      ['0 cruces', '0 copias'],
      ['2 cruces', '0 copias'],
      ['4 cruces', '0 copias'],
    ]);
  });

  it('mientras el disco lee no tiene nadie el procesador', () => {
    expect(levantadas(en('leer-en-el-micronucleo', 6), 'micro')).toEqual([]);
  });

  it('la aguja de los turnos señala la bandera levantada', () => {
    for (const estado of TODOS) {
      const [quien] = levantadas(estado, 'micro');
      const { en: aguja, giro = [0, 0, 0] } = buscar(estado, 'aguja-de-turnos');
      const eje = buscar(estado, 'rueda-de-turnos').en;
      if (quien === undefined) expect([aguja[0], aguja[2]]).toEqual([eje[0], eje[2]]);
      else {
        const palo = buscar(estado, `tarjeta-${quien}`).en;
        const [suya, debida] = [
          Math.atan2(aguja[0] - eje[0], aguja[2] - eje[2]),
          Math.atan2(palo[0] - eje[0], palo[2] - eje[2]),
        ];
        expect(suya, String(estado.recorrido)).toBeCloseTo(debida, 1);
        expect((giro[1] * Math.PI) / 180).toBeCloseTo(suya, 5);
      }
    }
  });
});

describe('dónde acaba lo que se lee', () => {
  it('el bloque se queda en quien lo guarda, y los cien bytes, en tu programa', () => {
    for (const [recorrido, isla, conElBloque] of [
      ['leer-en-el-monolitico', 'mono', 'tarjeta-mono-memoria'],
      ['leer-en-el-micronucleo', 'micro', 'tarjeta-micro-archivos'],
      ['leer-en-el-exonucleo', 'exo', 'tarjeta-exo-archivos'],
    ] as const) {
      const ultimo = pasosDe(recorrido).at(-1) ?? REPOSO;
      expect(esta(ultimo, `${isla}-copia`, conElBloque), recorrido).toBe(true);
      expect(esta(ultimo, `${isla}-trozo`, `tarjeta-${isla}-programa`), recorrido).toBe(true);
    }
  });

  it('la segunda vez no se le pide nada al disco en ninguno de los tres', () => {
    for (const estado of pasosDe('leer-otra-vez'))
      for (const orden of ['mono-ordena', 'micro-ordena', 'exo-lee'])
        expect(encendido(estado, orden), orden).toBe(false);
  });

  it('la segunda vez, en el exonúcleo ni siquiera se le pregunta al núcleo', () => {
    const ultimo = pasosDe('leer-otra-vez').at(-1) ?? REPOSO;
    expect(['exo-pide', 'exo-mira'].map((id) => encendido(ultimo, id))).toEqual([false, false]);
    expect(esta(ultimo, 'exo-trozo', 'tarjeta-exo-programa')).toBe(true);
  });
});

describe('un programa que hace lo que no puede', () => {
  it('sin permiso para el archivo, al disco no se le llega a pedir', () => {
    for (const estado of pasosDe('tocar-el-disco')) expect(encendido(estado, 'mono-ordena')).toBe(false);
  });

  it('al que se cierra se le quitan las páginas, y el otro conserva las suyas', () => {
    const cerrado = en('tocar-el-disco', 5);
    expect(letrero(cerrado, 'cerrado-mono')).toBe('cerrado');
    for (const cual of ['1', '2', '3']) {
      expect(esta(cerrado, `mono-pagina-${cual}`, 'tarjeta-mono-memoria')).toBe(true);
      expect(buscar(cerrado, `mono-pagina-del-otro-${cual}`).en).toEqual(
        buscar(REPOSO, `mono-pagina-del-otro-${cual}`).en,
      );
    }
  });

  it('el que quiere escribir en el servidor acaba cerrado, y el servidor ni se mueve', () => {
    const ultimo = pasosDe('tocar-la-memoria-del-otro').at(-1) ?? REPOSO;
    expect(letrero(ultimo, 'cerrado-micro')).toBe('cerrado');
    expect(buscar(ultimo, 'tarjeta-micro-archivos').en).toEqual(buscar(REPOSO, 'tarjeta-micro-archivos').en);
  });
});

describe('las páginas que cambian de manos', () => {
  it('en el monolítico, lo que tenía la tuya se guarda en el disco antes de dársela al otro', () => {
    const elegida = en('repartir-la-memoria', 4);
    const guardada = en('repartir-la-memoria', 5);
    const dada = en('repartir-la-memoria', 6);
    expect(esta(elegida, 'mono-guardada', 'mono-placa-del-disco')).toBe(false);
    expect(esta(guardada, 'mono-guardada', 'mono-placa-del-disco')).toBe(true);
    expect(esta(guardada, 'mono-pagina-1', 'tarjeta-mono-otro')).toBe(false);
    expect(esta(dada, 'mono-pagina-1', 'tarjeta-mono-otro')).toBe(true);
    expect(letrero(dada, 'mono-pagina-1')).toBe('000');
  });

  it('la página que presta el paginador la tienen después los dos', () => {
    const ultimo = pasosDe('pagina-en-el-micronucleo').at(-1) ?? REPOSO;
    expect(esta(ultimo, 'micro-prestada', 'tarjeta-micro-programa')).toBe(true);
    expect(esta(ultimo, 'micro-pagina-del-paginador-4', 'tarjeta-micro-paginador')).toBe(true);
  });

  it('en el exonúcleo, lo que tenía la que se retira acaba en un bloque que es tuyo', () => {
    for (const recorrido of ['retirar-una-pagina', 'retirar-a-la-fuerza']) {
      const ultimo = pasosDe(recorrido).at(-1) ?? REPOSO;
      expect(esta(ultimo, 'exo-guardada', 'exo-bloque-14'), recorrido).toBe(true);
      expect(buscar(ultimo, 'dueno-14').material, recorrido).toBe('papel');
      expect(esta(ultimo, 'exo-pagina-2', 'tarjeta-exo-otro'), recorrido).toBe(true);
      expect(buscar(ultimo, 'dueno-de-la-pagina-2').material, recorrido).toBe('cobre');
    }
  });
});

describe('la barrera del exonúcleo', () => {
  it('solo se levanta con un bloque tuyo o con permiso de su dueño', () => {
    const subidas = TODOS.filter((estado) => inclinada(estado, 'barrera'));
    expect(subidas.length).toBeGreaterThan(0);
    for (const estado of subidas) {
      const { bloque, permiso } = estado.exo;
      expect(
        permiso || buscar(estado, `dueno-${String(bloque)}`).material === 'papel',
        `${String(estado.recorrido)}: ${String(bloque)}`,
      ).toBe(true);
    }
  });

  it('con el bloque del otro no se mueve, y al disco no se le pide', () => {
    const negado = en('pedir-un-bloque-ajeno', 3);
    expect(inclinada(negado, 'barrera')).toBe(false);
    expect(letrero(negado, 'exo-no')).toBe('no');
    expect(encendido(negado, 'exo-lee')).toBe(false);
  });

  it('un bloque lleva el mismo color en la lista y en el disco', () => {
    for (const estado of TODOS) {
      // Se monta una vez por paso, porque montarla para cada bloque tarda más de lo que se le deja a la prueba.
      const colores = new Map(montaje(estado).solidos.map(({ id, material }) => [id, material]));
      for (let i = 0; i < 16; i += 1) {
        const enElDisco = colores.get(`exo-bloque-${String(i)}`);
        expect(enElDisco).toBeDefined();
        expect(enElDisco).toBe(colores.get(`dueno-${String(i)}`));
      }
    }
  });

  it('siete bloques son tuyos, seis del otro y tres de nadie', () => {
    const de = (material: string): number =>
      montaje(REPOSO).solidos.filter((uno) => /^dueno-\d+$/.test(uno.id) && uno.material === material).length;
    expect(['papel', 'cobre', 'plastico'].map(de)).toEqual([7, 6, 3]);
  });
});

describe('un error en el código de los archivos', () => {
  const averia = (paso: number): Estado => en('se-estrella-el-de-los-archivos', paso);
  it('en el monolítico mancha la memoria de al lado y tira el núcleo entero', () => {
    expect(esta(averia(1), 'mancha-mono', 'tarjeta-mono-memoria')).toBe(true);
    for (const id of ['mono-archivos', 'mono-memoria', 'mono-red', 'mono-disco'])
      expect(inclinada(averia(2), `tarjeta-${id}`), id).toBe(true);
    expect(letrero(averia(2), 'parado')).toBe('parado');
  });

  it('en el micronúcleo solo cae él, y hay otro en su sitio', () => {
    for (const id of ['micro-programa', 'micro-paginador', 'micro-disco'])
      expect(inclinada(averia(4), `tarjeta-${id}`), id).toBe(false);
    expect(inclinada(averia(3), 'tarjeta-micro-archivos')).toBe(true);
    const sitio = buscar(REPOSO, 'tarjeta-micro-archivos').en;
    expect(buscar(averia(4), 'tarjeta-micro-archivos').en).not.toEqual(sitio);
    expect(buscar(averia(4), 'tarjeta-micro-archivos-nuevo').en).toEqual(sitio);
  });

  it('en el exonúcleo se cierra un programa, y la biblioteca del otro sigue en pie', () => {
    expect(letrero(averia(6), 'cerrado-exo')).toBe('cerrado');
    expect(esta(averia(6), 'cerrado-exo', 'tarjeta-exo-programa')).toBe(true);
    expect(esta(averia(6), 'cerrado-exo', 'tarjeta-exo-otro')).toBe(false);
    expect(buscar(averia(6), 'otro-archivos-carpeta-0').en).toEqual(
      buscar(REPOSO, 'otro-archivos-carpeta-0').en,
    );
  });
});

describe('el controlador del micronúcleo', () => {
  it('si se estrella, otro ocupa su sitio y el disco acaba leyendo', () => {
    const sitio = buscar(REPOSO, 'tarjeta-micro-disco').en;
    expect(inclinada(en('falla-el-controlador', 1), 'tarjeta-micro-disco')).toBe(true);
    expect(buscar(en('falla-el-controlador', 3), 'tarjeta-micro-disco-nuevo').en).toEqual(sitio);
    expect(encendido(en('falla-el-controlador', 4), 'micro-ordena')).toBe(false);
    expect(encendido(en('falla-el-controlador', 5), 'micro-ordena')).toBe(true);
  });

  it('con una dirección equivocada, el disco escribe en tu programa, y con la pared no llega', () => {
    expect(esta(en('el-disco-escribe-solo', 3), 'micro-copia', 'tarjeta-micro-programa')).toBe(true);
    expect(esta(en('el-disco-escribe-solo', 4), 'micro-copia', 'tarjeta-micro-programa')).toBe(false);
  });
});
