import { describe, expect, it } from 'vitest';
import { apagada, iniciar, loQueVe, pedir, seguir } from './archivo.ts';
import type { Acceso, Estado, Paso, Quien } from './archivo.ts';

const empezar = (a: Acceso, b: Acceso, guion: readonly Paso[] = []): Estado =>
  iniciar({ a, b, guion, opciones: [] });

/** Pide algo y sigue hasta que acaba. Devuelve también los nombres de lo que ha ido pasando. */
function hacer(estado: Estado, ...pasos: readonly Paso[]): { estado: Estado; que: readonly string[] } {
  const que: string[] = [];
  let ahora = estado;
  for (const paso of pasos) {
    let transicion = pedir(ahora, paso);
    que.push(transicion.hecho.tipo);
    while (transicion.estado.enCurso !== null) {
      transicion = seguir(transicion.estado);
      que.push(transicion.hecho.tipo);
    }
    ahora = transicion.estado;
  }
  return { estado: ahora, que };
}

const leer = (quien: Quien, pagina: number): Paso => ({ tipo: 'leer', quien, pagina });
const escribir = (quien: Quien, pagina: number, valor: string): Paso => ({
  tipo: 'escribir',
  quien,
  pagina,
  valor,
});
const guardar = (quien: Quien): Paso => ({ tipo: 'guardar', quien });

describe('leer con read', () => {
  it('trae la página del disco la primera vez y la copia en el programa', () => {
    const { estado, que } = hacer(empezar('read', 'read'), leer('a', 0));
    expect(que).toEqual(['trae', 'copia-al-programa']);
    expect(estado.cuentas).toEqual({ lecturas: 1, escrituras: 0, fallos: 0 });
    expect(loQueVe(estado, 'a', 0)).toBe('a');
  });

  it('no vuelve al disco cuando la página ya está, aunque la trajera otro que ya ha terminado', () => {
    const antes = hacer(empezar('read', 'read'), leer('a', 0), { tipo: 'terminar', quien: 'a' }).estado;
    const { estado, que } = hacer(antes, leer('b', 0));
    expect(que).toEqual(['copia-al-programa']);
    expect(estado.cuentas.lecturas).toBe(1);
  });
});

describe('escribir', () => {
  it('con write cambia la caché, la ensucia y deja el disco como estaba', () => {
    const { estado, que } = hacer(empezar('read', 'read'), escribir('a', 1, 'A'));
    expect(que).toEqual(['trae', 'write']);
    expect(estado.cache[1]).toEqual({ valor: 'A', sucia: true });
    expect(estado.disco[1]).toBe('b');
  });

  it('en una compartida que ya se ha leído provoca un fallo que da el permiso', () => {
    const leida = hacer(empezar('compartida', 'privada'), leer('a', 0));
    expect(leida.que).toEqual(['falla', 'trae', 'proyecta', 'lee']);
    const primera = hacer(leida.estado, escribir('a', 0, 'A'));
    expect(primera.que).toEqual(['falla', 'da-permiso', 'escribe']);
    const segunda = hacer(primera.estado, escribir('a', 0, 'Z'));
    expect(segunda.que).toEqual(['escribe']);
    expect(segunda.estado.cuentas.fallos).toBe(2);
    expect(segunda.estado.cache[0]).toEqual({ valor: 'Z', sucia: true });
  });

  it('en una privada copia la página y no toca la caché', () => {
    const { estado, que } = hacer(empezar('compartida', 'privada'), escribir('b', 0, 'B'));
    expect(que).toEqual(['falla', 'trae', 'copia-la-pagina', 'escribe']);
    expect(estado.cache[0]).toEqual({ valor: 'a', sucia: false });
    expect(loQueVe(estado, 'b', 0)).toBe('B');
    expect(loQueVe(hacer(estado, leer('a', 0)).estado, 'a', 0)).toBe('a');
    expect(hacer(estado, escribir('b', 0, 'Z')).que).toEqual(['escribe']);
  });

  it('la privada ve lo que escribe la compartida mientras no tenga su copia', () => {
    const { estado } = hacer(
      empezar('compartida', 'privada'),
      leer('b', 1),
      escribir('b', 0, 'B'),
      escribir('a', 0, 'A'),
      escribir('a', 1, 'A'),
    );
    expect([loQueVe(estado, 'b', 0), loQueVe(estado, 'b', 1)]).toEqual(['B', 'A']);
  });

  it('la copia sale de lo que haya en la caché, no de lo que haya en el disco', () => {
    const antes = hacer(empezar('compartida', 'privada'), escribir('a', 0, 'A')).estado;
    const falla = pedir(antes, escribir('b', 0, 'B')).estado;
    const copiada = seguir(falla);
    expect(copiada.hecho.tipo).toBe('copia-la-pagina');
    expect(loQueVe(copiada.estado, 'b', 0)).toBe('A');
  });
});

describe('guardar', () => {
  it('lleva al disco las sucias, de una en una, y les quita el permiso de escritura', () => {
    const antes = hacer(
      empezar('compartida', 'privada'),
      escribir('a', 0, 'A'),
      escribir('a', 2, 'A'),
    ).estado;
    const { estado, que } = hacer(antes, guardar('a'));
    expect(que).toEqual(['guarda', 'guarda']);
    expect(estado.disco).toEqual(['A', 'b', 'A', 'd']);
    expect(estado.cuentas.escrituras).toBe(2);
    expect(hacer(estado, escribir('a', 0, 'Z')).que).toEqual(['falla', 'da-permiso', 'escribe']);
  });

  it('no hace nada si no hay sucias o si quien lo pide tiene una proyección privada', () => {
    const limpia = empezar('compartida', 'privada');
    expect(pedir(limpia, guardar('a'))).toEqual({ estado: limpia, hecho: { tipo: 'nada-que-guardar' } });
    const sucia = hacer(limpia, escribir('a', 0, 'A'), escribir('b', 0, 'B')).estado;
    expect(pedir(sucia, guardar('b'))).toEqual({
      estado: sucia,
      hecho: { tipo: 'privada-no-guarda', quien: 'b' },
    });
  });
});

describe('lo que se pierde', () => {
  it('al terminar un proceso se van sus copias y la caché se queda', () => {
    const antes = hacer(
      empezar('compartida', 'privada'),
      escribir('a', 0, 'A'),
      escribir('b', 1, 'B'),
    ).estado;
    const { estado } = hacer(antes, { tipo: 'terminar', quien: 'a' }, { tipo: 'terminar', quien: 'b' });
    expect(estado.cache.slice(0, 2)).toEqual([
      { valor: 'A', sucia: true },
      { valor: 'b', sucia: false },
    ]);
    expect(loQueVe(estado, 'b', 1)).toBeNull();
  });

  it('con un apagón se va todo menos el disco, también a mitad de una escritura', () => {
    const antes = hacer(empezar('read', 'read'), escribir('a', 0, 'A'), guardar('a'), escribir('a', 1, 'A'));
    const aMedias = pedir(antes.estado, leer('b', 3)).estado;
    expect(aMedias.enCurso).not.toBeNull();
    const { estado, hecho } = pedir(aMedias, { tipo: 'apagon' });
    expect(hecho).toEqual({ tipo: 'apagon', perdidas: [1] });
    expect(estado.disco).toEqual(['A', 'b', 'c', 'd']);
    expect(estado.cache).toEqual([null, null, null, null]);
    expect(estado.enCurso).toBeNull();
    expect(apagada(estado)).toBe(true);
  });
});

describe('lo que no procede deja el estado como estaba y dice por qué', () => {
  const nada = empezar('read', 'read');
  const terminado = hacer(nada, { tipo: 'terminar', quien: 'a' }).estado;
  const sinLuz = hacer(nada, { tipo: 'apagon' }).estado;
  const aMedias = pedir(nada, leer('a', 0)).estado;

  it.each<[string, Estado, Paso]>([
    ['fuera-del-archivo', nada, leer('a', 4)],
    ['fuera-del-archivo', nada, leer('a', -1)],
    ['fuera-del-archivo', nada, escribir('a', 0.5, 'A')],
    ['valor-raro', nada, escribir('a', 0, 'hola')],
    ['valor-raro', nada, escribir('a', 0, '')],
    ['ya-terminado', terminado, leer('a', 0)],
    ['ya-terminado', terminado, { tipo: 'terminar', quien: 'a' }],
    ['sin-luz', sinLuz, leer('b', 0)],
    ['sin-luz', sinLuz, { tipo: 'apagon' }],
    ['ocupado', aMedias, leer('b', 0)],
  ])('%s', (tipo, estado, paso) => {
    const transicion = pedir(estado, paso);
    expect(transicion.hecho.tipo).toBe(tipo);
    expect(transicion.estado).toBe(estado);
  });

  it('seguir sin nada por hacer', () => {
    expect(seguir(nada)).toEqual({ estado: nada, hecho: { tipo: 'nada-por-hacer' } });
  });
});

describe('el guion', () => {
  it('se sigue en orden, y acaba lo que está a medias antes de pasar a lo siguiente', () => {
    let estado = empezar('read', 'read', [leer('a', 0), leer('b', 0)]);
    const que: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      const transicion = seguir(estado);
      que.push(transicion.hecho.tipo);
      estado = transicion.estado;
    }
    expect(que).toEqual(['trae', 'copia-al-programa', 'copia-al-programa', 'nada-por-hacer']);
  });
});
