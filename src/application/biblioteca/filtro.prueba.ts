import { describe, expect, it } from 'vitest';
import { alternar, condicionesActivas, FILTRO_INICIAL, normalizar, SIN_SELECCION } from './filtro.ts';
import type { Filtro, Universo } from './filtro.ts';

const universo: Universo = {
  opciones: {
    carpeta: ['01', '12', '16'],
    tipo: ['libro', 'articulo', 'comercial'],
    nivel: ['introductorio', 'avanzado'],
    acceso: ['obra-abierta', 'referencia-comercial'],
    licencia: ['mit', 'cc-by'],
    tema: ['concurrencia'],
    ruta: ['1', '5'],
  },
  anios: { desde: 1936, hasta: 2026 },
};

const con = (cambios: Partial<Filtro>): Filtro => ({ ...FILTRO_INICIAL, ...cambios });

describe('forma normal de un filtro', () => {
  it('quita las opciones que no existen y las repetidas, y las pone en su orden', () => {
    const filtro = con({ selecciones: { ...SIN_SELECCION, carpeta: ['16', 'xx', '01', '16'] } });
    expect(normalizar(filtro, universo).selecciones.carpeta).toEqual(['01', '16']);
  });

  it('deja el texto sin espacios de más, sin tocar tildes ni mayúsculas', () => {
    expect(normalizar(con({ texto: '  Ámbito   y  VIDA ' }), universo).texto).toBe('Ámbito y VIDA');
  });

  it('corta un texto desmesurado sin partir ningún carácter', () => {
    const texto = normalizar(con({ texto: '𝔸'.repeat(300) }), universo).texto;
    expect(Array.from(texto)).toHaveLength(200);
    expect(texto).toBe('𝔸'.repeat(200));
  });

  it('mete los años en el catálogo y los da la vuelta si vienen al revés', () => {
    expect(normalizar(con({ anios: { desde: 1990, hasta: 1970 } }), universo).anios).toEqual({
      desde: 1970,
      hasta: 1990,
    });
    expect(normalizar(con({ anios: { desde: 1900, hasta: 1950 } }), universo).anios).toEqual({
      desde: 1936,
      hasta: 1950,
    });
    expect(normalizar(con({ anios: { desde: 2000, hasta: 3000 } }), universo).anios).toEqual({
      desde: 2000,
      hasta: 2026,
    });
  });

  it('un intervalo que cae entero fuera del catálogo se queda como está, porque no deja ninguna obra', () => {
    expect(normalizar(con({ anios: { desde: 2040, hasta: 2030 } }), universo).anios).toEqual({
      desde: 2030,
      hasta: 2040,
    });
    expect(normalizar(con({ anios: { desde: 1800, hasta: 1935 } }), universo).anios).toEqual({
      desde: 1800,
      hasta: 1935,
    });
  });

  it('un intervalo que abarca todo el catálogo es no filtrar por años', () => {
    expect(normalizar(con({ anios: { desde: 1900, hasta: 2100 } }), universo).anios).toBeNull();
    expect(normalizar(con({ anios: { desde: 1936, hasta: 2026 } }), universo).anios).toBeNull();
  });

  it('un año que no es un número entero se descarta', () => {
    expect(normalizar(con({ anios: { desde: Number.NaN, hasta: 1990 } }), universo).anios).toBeNull();
    expect(normalizar(con({ anios: { desde: 1970.5, hasta: 1990 } }), universo).anios).toBeNull();
  });
});

describe('alternar una opción', () => {
  it('la añade en su sitio si no estaba y la quita si estaba', () => {
    const una = alternar(FILTRO_INICIAL, 'carpeta', '16', universo);
    const dos = alternar(una, 'carpeta', '01', universo);
    expect(dos.selecciones.carpeta).toEqual(['01', '16']);
    expect(alternar(dos, 'carpeta', '16', universo).selecciones.carpeta).toEqual(['01']);
  });

  it('una opción que no existe no cambia nada', () => {
    expect(alternar(FILTRO_INICIAL, 'tipo', 'novela', universo)).toEqual(FILTRO_INICIAL);
  });

  it('no toca las demás facetas', () => {
    const filtro = con({ texto: 'paxos', selecciones: { ...SIN_SELECCION, nivel: ['avanzado'] } });
    const despues = alternar(filtro, 'tipo', 'articulo', universo);
    expect(despues.texto).toBe('paxos');
    expect(despues.selecciones.nivel).toEqual(['avanzado']);
  });
});

describe('condiciones activas', () => {
  it('un filtro vacío no tiene ninguna', () => {
    expect(condicionesActivas(FILTRO_INICIAL)).toEqual([]);
  });

  it('enumera el texto, cada faceta con algo elegido y los años, en ese orden', () => {
    const filtro = con({
      texto: 'lamport',
      selecciones: { ...SIN_SELECCION, ruta: ['5'], carpeta: ['12'] },
      anios: { desde: 1970, hasta: 1990 },
      orden: 'titulo',
    });
    expect(condicionesActivas(filtro)).toEqual([
      { tipo: 'texto' },
      { tipo: 'faceta', faceta: 'carpeta' },
      { tipo: 'faceta', faceta: 'ruta' },
      { tipo: 'anios' },
    ]);
  });

  it('un texto en blanco no es una condición', () => {
    expect(condicionesActivas(con({ texto: '   ' }))).toEqual([]);
  });
});
