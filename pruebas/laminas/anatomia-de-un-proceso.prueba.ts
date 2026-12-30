import { describe, expect, it } from 'vitest';
import type { Estado } from '../../contenido/laminas/lam-anatomia-de-un-proceso/casos.ts';
import lamina from '../../contenido/laminas/lam-anatomia-de-un-proceso/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  REPOSO,
} from '../../contenido/laminas/lam-anatomia-de-un-proceso/montaje.ts';
import { LETRAS, PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { medirTexto } from '#ui/dibujo/letra/tipografias.ts';
import { letrasQueSeSalen } from './solidos.ts';

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ pieza }, paso) => ({ recorrido: id, paso, pieza })),
);
const TODOS: readonly Estado[] = [
  REPOSO,
  ...PASOS.map(({ recorrido, paso }) => estadoDelPaso(recorrido, paso)),
];
/** Los pasos se cuentan desde 1, como en la lámina. */
const en = (recorrido: string, paso: number): Estado => estadoDelPaso(recorrido, paso - 1);
const pasosDe = (recorrido: string): readonly Estado[] =>
  PASOS.filter((uno) => uno.recorrido === recorrido).map(({ paso }) => estadoDelPaso(recorrido, paso));
const elUltimo = (recorrido: string): Estado => pasosDe(recorrido).at(-1) ?? REPOSO;

/** Lo que no está se queda en una mota de dos centésimas, metida en la base. */
const MOTA = 0.02;
const seVe = (uno: Solido): boolean =>
  uno.forma === 'hilo' ? uno.radio > MOTA : !('mide' in uno) || uno.mide[0] > MOTA;

const buscar = (estado: Estado, id: string): Solido => {
  const hallado = montaje(estado).solidos.find((solido) => solido.id === id);
  if (hallado === undefined) throw new Error(`No está ${id}`);
  return hallado;
};
const letrero = (estado: Estado, id: string): string =>
  (buscar(estado, id).impresos ?? []).map(({ texto }) => texto).join(' ');
/** Si un punto cae encima de algo, mirando desde arriba. */
const cae = ([x, , z]: readonly [number, number, number], encima: Solido): boolean =>
  seVe(encima) &&
  'mide' in encima &&
  Math.abs(x - encima.en[0]) <= encima.mide[0] / 2 &&
  Math.abs(z - encima.en[2]) <= encima.mide[2] / 2;
const esta = (estado: Estado, id: string, encima: string): boolean =>
  seVe(buscar(estado, id)) && cae(buscar(estado, id).en, buscar(estado, encima));
/** Adónde llega el hilo de una fila, entre los sitios que se le dan. */
const llevaA = (estado: Estado, fila: string, sitios: readonly string[]): string => {
  const hilo = buscar(estado, `hilo-${fila}`);
  if (hilo.forma !== 'hilo' || !seVe(hilo)) return 'a ningún sitio';
  return sitios.find((sitio) => cae(hilo.hasta, buscar(estado, sitio))) ?? 'a ningún sitio';
};
const DESTINOS = ['terminal', 'abierto-suyo', 'abierto-otro'] as const;
/** Lo que queda debajo de la punta de algún hilo, mirando desde arriba. */
const letrasConUnaPuntaEncima = (solidos: readonly Solido[]): readonly string[] => {
  const puntas = solidos.filter((uno) => uno.id.endsWith('-punta') && seVe(uno));
  return solidos.filter(seVe).flatMap(({ id, en: [x, , z], impresos = [] }) =>
    impresos.flatMap(({ texto, en: [dx, dz], cuerpo, letra = 'interfaz' }) => {
      const largo = medirTexto(texto, { letra, peso: LETRAS[letra].peso }, cuerpo) * PARTE_DE_LETRA;
      return puntas.flatMap((punta) => {
        const radio = 'mide' in punta ? punta.mide[0] / 2 : 0;
        // Una letra ocupa a lo alto unas siete décimas de su cuerpo.
        const tapa =
          Math.abs(punta.en[0] - x - dx) < largo / 2 + radio &&
          Math.abs(punta.en[2] - z - dz) < cuerpo * 0.35 + radio;
        return tapa ? [`${punta.id} sobre «${texto}», en ${id}`] : [];
      });
    }),
  );
};

describe('el montaje de un proceso', () => {
  it('conserva los mismos sólidos en todos los pasos, para que se muevan y no aparezcan', () => {
    const [reposo, ...otros] = TODOS.map((estado) => montaje(estado).solidos.map(({ id }) => id));
    expect(new Set(reposo).size).toBe(reposo?.length);
    for (const otro of otros) expect(otro).toEqual(reposo);
  });

  it('en cada paso se enciende la pieza de la que se habla', () => {
    const aOscuras = PASOS.filter(({ recorrido, paso, pieza }) =>
      montaje(estadoDelPaso(recorrido, paso)).solidos.every(
        (uno) => uno.pieza !== pieza || !seVe(uno) || (uno.luz ?? 0) < 0.7,
      ),
    );
    expect(
      aOscuras.map(({ recorrido, paso, pieza }) => `${recorrido} ${String(paso + 1)}, ${pieza}`),
    ).toEqual([]);
  });

  it('en cada paso cambia de sitio, de tamaño o de texto algo que se ve', () => {
    const loQueSeVe = (estado: Estado): string =>
      JSON.stringify(
        montaje(estado)
          .solidos.filter(seVe)
          .map(({ luz: _, pieza: __, ...resto }) => resto),
      );
    for (const { id, pasos } of lamina.recorridos)
      pasos.slice(1).forEach((_, i) => {
        expect(loQueSeVe(estadoDelPaso(id, i + 1)), `${id} ${String(i + 2)}`).not.toBe(
          loQueSeVe(estadoDelPaso(id, i)),
        );
      });
  });

  it('lo que no está se guarda dentro de una base que no se mueve, y no asoma', () => {
    const { asoman } = TODOS.reduce<{ readonly asoman: ReadonlySet<string> }>(
      ({ asoman: antes }, estado) => {
        const { solidos } = montaje(estado);
        const bases = solidos.filter((uno) => uno.forma === 'caja' && seVe(uno) && uno.aparte === undefined);
        const fuera = solidos.filter(
          (uno) =>
            !seVe(uno) &&
            !bases.some(
              (base) =>
                'mide' in base &&
                cae(uno.en, base) &&
                uno.en[1] > base.en[1] &&
                uno.en[1] + MOTA < base.en[1] + base.mide[1],
            ),
        );
        return { asoman: new Set([...antes, ...fuera.map(({ id }) => id)]) };
      },
      { asoman: new Set() },
    );
    expect([...asoman]).toEqual([]);
  });

  it('la letra cabe en su papel', () => {
    const seSalen = TODOS.flatMap((estado) => letrasQueSeSalen(montaje(estado).solidos));
    expect([...new Set(seSalen)]).toEqual([]);
  });

  it('ningún hilo acaba encima de una letra', () => {
    const tapadas = PASOS.flatMap(({ recorrido, paso }) =>
      letrasConUnaPuntaEncima(montaje(estadoDelPaso(recorrido, paso)).solidos).map(
        (cual) => `${recorrido} ${String(paso + 1)}: ${cual}`,
      ),
    );
    expect([...letrasConUnaPuntaEncima(montaje(REPOSO).solidos), ...tapadas]).toEqual([]);
  });

  it('el procesador lo tiene uno, o nadie, y nunca los dos', () => {
    for (const estado of TODOS) {
      const suyos = ['rip-6', 'rip-7'].filter((id) => esta(estado, id, 'procesador'));
      expect(suyos.length, `${String(estado.recorrido)} ${String(estado.paso + 1)}`).toBeLessThanOrEqual(1);
    }
  });
});

describe('dónde está la palabra', () => {
  /** Las letras de un proceso que se ven encima de algo. */
  const letrasEn = (estado: Estado, quien: string, encima: string): number =>
    [0, 1, 2, 3, 4].filter((i) => esta(estado, `letra-${String(i)}-${quien}`, encima)).length;

  it('cuando `printf` ha vuelto está entera en el búfer, y el archivo mide cero bytes', () => {
    expect(letrasEn(REPOSO, '6', 'bufer-6')).toBe(5);
    expect(letrero(REPOSO, 'archivo')).toContain('0 bytes');
  });

  it('sin `fork` sale una vez, y con él, dos', () => {
    const solo = elUltimo('si-acabara-ahora');
    expect([letrasEn(solo, '6', 'archivo'), letrasEn(solo, '7', 'archivo')]).toEqual([5, 0]);
    expect(letrero(solo, 'archivo')).toContain('5 bytes');
    const conHijo = elUltimo('lo-que-copia-fork');
    expect([letrasEn(conHijo, '6', 'archivo'), letrasEn(conHijo, '7', 'archivo')]).toEqual([5, 5]);
    expect(letrero(conHijo, 'archivo')).toContain('10 bytes');
    expect(buscar(conHijo, 'letra-0-6').en).not.toEqual(buscar(conHijo, 'letra-0-7').en);
  });

  it('si cada uno abre el archivo, la segunda tapa a la primera', () => {
    const ultimo = elUltimo('cada-uno-abre');
    expect([letrasEn(ultimo, '6', 'archivo'), letrasEn(ultimo, '7', 'archivo')]).toEqual([5, 0]);
    expect(letrero(ultimo, 'archivo')).toContain('5 bytes');
  });

  it('en la pantalla sale antes de copiar el proceso, y el búfer del hijo llega vacío', () => {
    const ultimo = elUltimo('con-la-pantalla');
    expect(letrero(ultimo, 'terminal')).toBe('$ ./hola hola');
    expect(letrasEn(ultimo, '7', 'bufer-7')).toBe(0);
    expect(letrero(ultimo, 'cuenta-del-bufer-7')).toContain('0 de 1024');
  });

  it('si una señal acaba con el proceso, o carga otro programa, no llega al archivo', () => {
    for (const recorrido of ['ctrl-c', 'tocar-su-ficha', 'la-pila-se-llena']) {
      const ultimo = elUltimo(recorrido);
      expect(letrero(ultimo, 'archivo'), recorrido).toContain('0 bytes');
      expect(letrasEn(ultimo, '6', 'escalon-6'), recorrido).toBe(0);
    }
    const [, sinMemoria] = pasosDe('lo-que-tira-exec');
    expect(letrasEn(sinMemoria ?? REPOSO, '6', 'escalon-6')).toBe(0);
  });

  it('mil palabras son 5000 bytes en dos viajes, de 4096 y de 904', () => {
    const cuentas = pasosDe('mil-veces').map((estado) => [
      letrero(estado, 'cuenta-del-bufer-6').replace('búfer ', ''),
      /\d+ bytes/u.exec(letrero(estado, 'archivo'))?.[0],
      letrero(estado, 'posicion-suyo'),
    ]);
    expect(cuentas).toEqual([
      ['0 de 4096', '0 bytes', '0'],
      ['4096 de 4096', '0 bytes', '0'],
      ['4096 de 4096', '0 bytes', '0'],
      ['4 de 4096', '4096 bytes', '4096'],
      ['904 de 4096', '4096 bytes', '4096'],
      ['0 de 4096', '5000 bytes', '5000'],
    ]);
  });
});

describe('las filas de la tabla', () => {
  it('de partida, la 1 lleva al archivo abierto, y la 0 y la 2 a la terminal', () => {
    expect(['0-6', '1-6', '2-6'].map((fila) => llevaA(REPOSO, fila, DESTINOS))).toEqual([
      'terminal',
      'abierto-suyo',
      'terminal',
    ]);
  });

  it('las de los dos procesos llevan a la misma ficha, y a dos si el hijo abre por su cuenta', () => {
    const adonde = (estado: Estado): readonly string[] =>
      ['1-6', '1-7'].map((fila) => llevaA(estado, fila, DESTINOS));
    expect(adonde(en('lo-que-copia-fork', 5))).toEqual(['abierto-suyo', 'abierto-suyo']);
    expect(adonde(en('cada-uno-abre', 1))).toEqual(['abierto-suyo', 'abierto-otro']);
  });

  it('con una sola ficha la posición sigue donde la dejó el otro, y con dos empieza cada una en el 0', () => {
    expect(pasosDe('lo-que-copia-fork').map((estado) => letrero(estado, 'posicion-suyo'))).toEqual([
      '0',
      '0',
      '0',
      '0',
      '0',
      '5',
      '10',
    ]);
    expect(
      pasosDe('cada-uno-abre').map((estado) => [
        letrero(estado, 'posicion-suyo'),
        letrero(estado, 'posicion-otro'),
      ]),
    ).toEqual([
      ['0', '0'],
      ['0', '5'],
      ['5', '5'],
    ]);
  });

  it('lo que se abre va siempre a la primera fila libre', () => {
    const LIBRE = /^\d$/u;
    const filasDe = (estado: Estado): readonly string[] =>
      [0, 1, 2, 3, 4, 5].map((fila) => letrero(estado, `fila-${String(fila)}-6`));
    for (const [recorrido, paso, fila] of [
      ['como-llego-aqui', 2, 3],
      ['sin-entrada', 2, 0],
      ['no-caben-mas', 2, 3],
      ['cambiar-de-carpeta', 2, 3],
      ['abrir-lo-de-otro', 4, 3],
    ] as const) {
      const [antes, despues] = [paso - 1, paso].map((cual) => filasDe(en(recorrido, cual)));
      const libre = antes?.findIndex((texto) => LIBRE.test(texto));
      expect(libre, recorrido).toBe(fila);
      expect(despues?.[fila], recorrido).not.toMatch(LIBRE);
    }
  });

  it('`2>&1` copia lo que haya en la 1 en ese momento', () => {
    const adonde = (paso: number): readonly string[] =>
      ['1-6', '2-6'].map((fila) => llevaA(en('el-orden-importa', paso), fila, DESTINOS));
    expect(adonde(2)).toEqual(['abierto-suyo', 'abierto-suyo']);
    expect(adonde(4)).toEqual(['abierto-suyo', 'terminal']);
  });
});

describe('la ficha', () => {
  it('`fork` rellena la del hijo de una cosa en una, y la del archivo abierto no la copia', () => {
    const LLEGAN = ['numero-7', 'rip-7', 'escalon-7', 'fila-1-7', 'hilo-1-7'];
    const pasos = pasosDe('lo-que-copia-fork');
    const llegadas = pasos.map((estado) => LLEGAN.filter((id) => seVe(buscar(estado, id))));
    expect(llegadas.slice(0, 5)).toEqual(LLEGAN.map((_, i) => LLEGAN.slice(0, i + 1)));
    expect(pasos.filter((estado) => seVe(buscar(estado, 'abierto-otro')))).toEqual([]);
  });

  it('cargar otro programa cambia la memoria, y de la ficha solo las señales y las tablas', () => {
    const [antes, , despues] = pasosDe('lo-que-tira-exec');
    const SE_QUEDA = ['numero-6', 'padre-6', 'dueno-6', 'carpeta-6', 'limites-6', 'fila-0-6', 'fila-1-6'];
    const escrito = (estado: Estado | undefined, ids: readonly string[]): readonly string[] =>
      ids.map((id) => letrero(estado ?? REPOSO, id));
    expect(escrito(despues, SE_QUEDA)).toEqual(escrito(antes, SE_QUEDA));
    expect(letrero(antes ?? REPOSO, 'instrucciones-6')).toContain('execve');
    expect(letrero(despues ?? REPOSO, 'instrucciones-6')).toContain('getcwd');
    expect(['manejador-6'].map((id) => seVe(buscar(en('lo-que-tira-exec', 3), id)))).toEqual([true]);
    expect(['manejador-6'].map((id) => seVe(buscar(en('lo-que-tira-exec', 4), id)))).toEqual([false]);
  });

  it('la del hijo queda libre cuando alguien recoge su código, y no antes', () => {
    const nombres = (recorrido: string): readonly string[] =>
      pasosDe(recorrido).map((estado) => letrero(estado, 'tablero-7'));
    const [suya, libre] = ['ficha del 7', 'ficha libre'];
    expect(nombres('esperar-al-hijo')).toEqual([suya, suya, suya, suya, libre, libre, libre]);
    expect(nombres('se-queda-sin-padre')).toEqual([suya, suya, suya, libre]);
  });

  it('el que se queda sin padre pasa a ser hijo del 1', () => {
    const padres = pasosDe('se-queda-sin-padre').map((estado) => letrero(estado, 'padre-7'));
    expect(padres.slice(0, 2)).toEqual(['6 padre', '1 padre']);
  });

  it('mientras uno espera el turno, sus registros están en su ficha', () => {
    for (const [paso, enElProcesador, enSuFicha] of [
      [1, 'rip-6', 'rip-7'],
      [4, 'rip-7', 'rip-6'],
      [5, 'rip-6', 'rip-7'],
    ] as const) {
      const estado = en('le-quitan-el-turno', paso);
      const suya = `registros-guardados-${enSuFicha.slice(-1)}`;
      expect(esta(estado, enElProcesador, 'procesador')).toBe(true);
      expect(esta(estado, enSuFicha, suya)).toBe(true);
    }
  });

  it('se enciende la casilla del número de la señal, contando de diez en diez', () => {
    const NUMERADAS = TODOS.filter((estado) => seVe(buscar(estado, 'bit-puesto-6')));
    expect(NUMERADAS.length).toBeGreaterThan(5);
    for (const estado of NUMERADAS) {
      const casillas = buscar(estado, 'bits-6');
      const puesto = buscar(estado, 'bit-puesto-6');
      const [dx, , dz] = casillas.copias?.paso ?? [1, 0, 1];
      const columna = Math.round((puesto.en[0] - casillas.en[0]) / dx);
      const fila = Math.round((puesto.en[2] - casillas.en[2]) / dz);
      expect(letrero(estado, 'senal-6')).toMatch(new RegExp(`^${String(fila * 10 + columna + 1)} SIG`, 'u'));
    }
  });
});
