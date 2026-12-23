/** Lo que se levanta del papel en «Una entrada de TLB, tres tamaños de página» tiene las entradas y los marcos de verdad. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-una-entrada-de-tlb-tres-tamanos/lamina.ts';
import {
  REPOSO,
  estadoDelPaso,
  montaje,
} from '#contenido/laminas/lam-una-entrada-de-tlb-tres-tamanos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-una-entrada-de-tlb-tres-tamanos/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const ESTADOS: readonly Estado[] = [{ pagina: '4k' }, { pagina: '2m' }, { pagina: '1g' }];
const buscar = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const cuantasCopias = (uno: Solido | undefined): number =>
  uno?.copias?.cuantas.reduce((producto, lado) => producto * lado, 1) ?? (uno === undefined ? 0 : 1);
/** Lo que queda por debajo de la cara de arriba del tablero no se ve, ni montado ni descompuesto. */
const estaGuardado = (estado: Estado, uno: Solido | undefined): boolean => {
  const tablero = buscar(estado, 'tablero');
  if (uno === undefined || tablero === undefined || !('mide' in uno) || !('mide' in tablero)) return false;
  return uno.en[1] + uno.mide[1] + (uno.aparte?.[1] ?? 0) < tablero.en[1] + tablero.mide[1];
};
const ancho = (uno: Solido | undefined): number => (uno !== undefined && 'mide' in uno ? uno.mide[0] : 0);

describe.each(ESTADOS)('con páginas de $pagina', (estado) => {
  const { solidos } = montaje(estado);

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('están todas las piezas de la lámina y ninguna otra', () => {
    const levantadas = new Set(solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });
});

describe('las cantidades', () => {
  it('cada tabla tiene 512 entradas y la elegida se enseña aparte', () => {
    for (const tabla of ['raiz', 'segunda', 'directorio', 'ultima']) {
      expect(cuantasCopias(buscar(REPOSO, `${tabla}-entradas`))).toBe(512);
      expect(buscar(REPOSO, `${tabla}-entradas`)?.copias?.menos).toBeDefined();
    }
  });

  it('la entrada elegida es la 255, la 501, la 241 y la 449', () => {
    const elegida = (tabla: string): number => {
      const [columna = 0, , fila = 0] = buscar(REPOSO, `${tabla}-entradas`)?.copias?.menos ?? [];
      return fila * 16 + columna;
    };
    expect(['raiz', 'segunda', 'directorio', 'ultima'].map(elegida)).toEqual([255, 501, 241, 449]);
  });

  it('los marcos son 1, 512 y 262 144', () => {
    expect(['marco-4k', 'marcos-2m', 'marcos-1g'].map((id) => cuantasCopias(buscar(REPOSO, id)))).toEqual([
      1, 512, 262_144,
    ]);
  });
});

describe('lo que cambia con el tamaño', () => {
  it('el desplazamiento crece de 12 a 21 y a 30 bits, y la tira mide siempre 48', () => {
    const anchos = ESTADOS.map((estado) => Math.round(100 * ancho(buscar(estado, 'desplazamiento'))));
    expect(anchos.map((uno) => uno / (anchos[0] ?? 1))).toEqual([1, 21 / 12, 30 / 12]);
  });

  it('las tablas que ya no se recorren se guardan enteras dentro del tablero', () => {
    const guardadas = (estado: Estado, parte: string): readonly boolean[] =>
      ['raiz', 'segunda', 'directorio', 'ultima'].map((id) =>
        estaGuardado(estado, buscar(estado, `${id}-${parte}`)),
      );
    const hojas = ESTADOS.map((estado) => guardadas(estado, 'hoja'));
    expect(ESTADOS.map((estado) => guardadas(estado, 'elegida'))).toEqual(hojas);
    expect(ESTADOS.map((estado) => guardadas(estado, 'entradas'))).toEqual(hojas);
    expect(hojas).toEqual([
      [false, false, false, false],
      [false, false, false, true],
      [false, false, true, true],
    ]);
  });

  it('la entrada ampliada enseña el bit PS a 1 solo si la página es de 2 MiB', () => {
    const bits = ESTADOS.map((estado) => buscar(estado, 'campo-bit-ps'));
    expect(bits.map((bit) => bit?.impresos?.[0]?.texto)).toEqual(['PS 0', 'PS 1', undefined]);
    expect(bits.map((bit) => bit?.luz)).toEqual([0, 1, 0]);
    const ampliada = [
      'entrada-ampliada',
      'campo-marco',
      'campo-bit-ps',
      'campo-accedida-y-sucia',
      'campo-permisos',
    ];
    const guardada = ESTADOS.map((estado) => ampliada.map((id) => estaGuardado(estado, buscar(estado, id))));
    expect(guardada[2]).toEqual([true, true, true, true, true]);
    expect(bits.map((bit) => (bit?.en[2] ?? 0) > 0)).toEqual([false, false, true]);
  });

  it('el hilo acaba en el marco del tamaño que toca', () => {
    const final = (estado: Estado): number => {
      const hilo = buscar(estado, 'al-marco');
      return hilo?.forma === 'hilo' ? hilo.hasta[0] : 0;
    };
    const [pequena = 0, grande = 0, enorme = 0] = ESTADOS.map(final);
    expect(new Set([pequena, grande, enorme]).size).toBe(3);
  });
});

describe.each(ESTADOS)('al descomponerlo con páginas de $pagina', (estado) => {
  const { solidos } = montaje(estado);
  const enlaces = solidos.filter((uno) => uno.forma === 'hilo');
  const seLeen = ['raiz', 'segunda', 'directorio', 'ultima'].slice(0, enlaces.length);
  const marco = { '4k': 'marco-4k', '2m': 'marcos-2m', '1g': 'marcos-1g' }[estado.pagina];
  const seAparta = (id: string) => {
    const uno = buscar(estado, id);
    return { aparte: uno?.aparte, turno: uno?.turno };
  };

  it('cada hilo se levanta con la entrada de la que sale y con aquello a lo que llega', () => {
    expect(enlaces).toHaveLength(seLeen.length);
    for (const { id, aparte, turno } of enlaces) {
      const llega = id === 'al-marco' ? marco : `${id.replace('hacia-', '')}-entradas`;
      const sale = id === 'al-marco' ? seLeen.at(-1) : seLeen[seLeen.indexOf(id.replace('hacia-', '')) - 1];
      expect(aparte).toBeDefined();
      expect(seAparta(`${sale}-elegida`)).toEqual({ aparte, turno });
      expect(seAparta(llega)).toEqual({ aparte, turno });
    }
  });
});

describe('los recorridos', () => {
  const encendidos = (recorrido: string): readonly (readonly string[])[] =>
    (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, paso) =>
      montaje(estadoDelPaso(recorrido, paso)).solidos.flatMap(({ id, luz = 0 }) =>
        luz > 0 && id !== 'desplazamiento' ? [id] : [],
      ),
    );

  it('con páginas de 4 KiB se leen las cuatro tablas, una por paso, y al final se guarda la traducción', () => {
    const leidas = ['raiz-elegida', 'segunda-elegida', 'directorio-elegida', 'ultima-elegida'];
    expect(encendidos('con-paginas-de-4-kib')).toEqual([
      [],
      leidas.slice(0, 1),
      [...leidas.slice(0, 2), 'hacia-segunda'],
      [...leidas.slice(0, 3), 'hacia-directorio'],
      [...leidas, 'hacia-ultima'],
      [...leidas, 'al-marco'],
      [...leidas, 'tlb-entrada-4k', 'al-marco'],
    ]);
  });

  it('con una de 2 MiB, el bit PS se ve al leer el directorio y la última tabla no se lee', () => {
    const leidas = ['raiz-elegida', 'segunda-elegida', 'directorio-elegida', 'campo-bit-ps'];
    expect(encendidos('con-una-pagina-de-2-mib')).toEqual([
      leidas.slice(0, 1),
      [...leidas.slice(0, 2), 'hacia-segunda'],
      [...leidas, 'hacia-directorio'],
      ['indice-ultima', ...leidas],
      [...leidas, 'al-marco'],
      [...leidas, 'tlb-entrada-2m', 'al-marco'],
    ]);
  });

  it('con una de 2 MiB, los nueve bits se unen al desplazamiento cuando ya se ha visto el bit PS', () => {
    const anchos = [0, 1, 2, 3, 4, 5].map((paso) => {
      const { solidos } = montaje(estadoDelPaso('con-una-pagina-de-2-mib', paso));
      const suyo = solidos.find(({ id }) => id === 'desplazamiento');
      return suyo?.forma === 'caja' ? suyo.mide[0] / 0.6 : 0;
    });
    expect(anchos.map(Math.round)).toEqual([12, 12, 12, 21, 21, 21]);
  });

  it('en el paso en que se unen, el índice se ve encima del desplazamiento, y después son un solo número', () => {
    const [antes, uniendose, unidos] = [2, 3, 4].map((paso) => {
      const { solidos } = montaje(estadoDelPaso('con-una-pagina-de-2-mib', paso));
      return ['indice-ultima', 'desplazamiento'].map((id) => {
        const suyo = solidos.find((uno) => uno.id === id);
        return { alto: suyo?.en[1] ?? 0, dice: suyo?.impresos?.[0]?.texto };
      });
    });
    expect(antes?.map(({ dice }) => dice)).toEqual(['449', '0xa48']);
    expect(uniendose?.map(({ dice }) => dice)).toEqual(['449', '0xa48']);
    expect(unidos?.map(({ dice }) => dice)).toEqual([undefined, '0x1c1a48']);
    expect((449 << 12) | 0xa48).toBe(0x1c1a48);
    const loTapa = (paso: typeof antes): boolean => (paso?.[1]?.alto ?? 0) > (paso?.[0]?.alto ?? 0);
    expect([loTapa(uniendose), loTapa(unidos)]).toEqual([false, true]);
  });
});

describe('en la hoja', () => {
  /** Las esquinas de cada sólido con cuerpo, y la de su última copia. */
  const esquinas = (uno: Solido, despiece: 0 | 1): readonly V3[] => {
    if (!('mide' in uno)) return [];
    const [ancho, alto, fondo] = uno.mide;
    const { cuantas = [1, 1, 1], paso = [0, 0, 0] } = uno.copias ?? {};
    const [ax, ay, az] = uno.aparte ?? [0, 0, 0];
    const [x, y, z] = [uno.en[0] + despiece * ax, uno.en[1] + despiece * ay, uno.en[2] + despiece * az];
    return [0, 1].flatMap((i) =>
      [0, 1].flatMap((j) =>
        [0, 1].map((k): V3 => [
          x + i * (cuantas[0] - 1) * paso[0] + (i - 0.5) * ancho,
          y + j * alto,
          z + k * (cuantas[2] - 1) * paso[2] + (k - 0.5) * fondo,
        ]),
      ),
    );
  };

  it.each(ESTADOS)('cabe entero, montado y descompuesto, con %o', (estado) => {
    const { pose, solidos } = montaje(estado);
    const camara = camaraDe(pose, { ancho: 4, alto: 3 });
    const fuera = solidos.filter((uno) =>
      [...esquinas(uno, 0), ...esquinas(uno, 1)].some((esquina) => {
        const { x, y } = proyectar(camara, esquina);
        return Math.min(x, y) < 0.03 || Math.max(x, y) > 0.97;
      }),
    );
    expect(fuera.map(({ id }) => id)).toEqual([]);
  });
});
