import { describe, expect, it } from 'vitest';
import { DATOS, ORIGEN } from '#dominio/hipergrafo/_pruebas/datos.ts';
import {
  diferencias,
  escribirInstantanea,
  huella,
  leerInstantanea,
  proyectar,
  sha256,
} from './instantanea.ts';
import type { Archivos, HuellasDeLosMaestros } from './instantanea.ts';

const MAESTROS: HuellasDeLosMaestros = {
  'CATALOGO_MAESTRO.json': huella(new TextEncoder().encode('catálogo')),
  'GRAFO_RELACIONAL_Y_CRONOLOGIA.json': huella(new TextEncoder().encode('grafo')),
};

const problemasAlLeer = (archivos: Archivos): readonly string[] => {
  const leida = leerInstantanea(archivos);
  return leida.ok ? [] : leida.problemas;
};

function cambiar(archivos: Archivos, nombre: string, contenido: string): Archivos {
  return new Map([...archivos, [nombre, contenido]]);
}

describe('la huella de un archivo', () => {
  it('es su SHA-256 y su tamaño en bytes', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(huella(new TextEncoder().encode('ñ'))).toEqual({
      sha256: sha256(new TextEncoder().encode('ñ')),
      bytes: 2,
    });
  });
});

describe('la proyección de los maestros', () => {
  const catalogo = { items: [...DATOS.obras].reverse() };
  const grafo = {
    milestones: [...DATOS.hitos].reverse(),
    edges: [...DATOS.aristas].reverse(),
    hyperedges: DATOS.hiperaristas,
    reading_tracks: DATOS.rutas,
    folders: [...DATOS.carpetas].reverse(),
  };

  it('ordena cada colección por identificador', () => {
    const datos = proyectar(catalogo, grafo);
    expect(datos.obras.map((obra) => obra.id)).toEqual([
      'comercial-x',
      'libro-abierto',
      'libro-abierto-copia',
      'norma-c',
      'origen-a',
      'parcial-y',
    ]);
    expect(datos.hitos.map((hito) => hito.id)).toEqual(['ms-1990-abierto', 'ms-2026-origen']);
    expect(datos.aristas.map((arista) => arista.id)).toEqual(['e-001', 'e-002']);
    expect(datos.carpetas.map((carpeta) => carpeta.id)).toEqual([
      '00_fuentes_origen',
      '01_fundamentos_calculo_y_maquina',
      '07_c_y_cpp_estandares_y_modelo_de_objetos',
    ]);
  });

  it('quita a los documentos de origen sus autores y su dirección, y nada más', () => {
    const conDatosPersonales = {
      ...ORIGEN,
      authors: ['Una Persona'],
      canonical_url: 'file:///home/usuario/Descargas/encargo.md',
    };
    const datos = proyectar(
      { items: [conDatosPersonales, ...DATOS.obras.filter((obra) => obra.id !== 'origen-a')] },
      grafo,
    );
    expect(datos.obras.find((obra) => obra.id === 'origen-a')).toEqual(ORIGEN);
    expect(datos.obras.find((obra) => obra.id === 'libro-abierto')?.authors).toEqual(['Ada Pérez']);
  });
});

describe('la instantánea escrita', () => {
  const archivos = escribirInstantanea(DATOS, MAESTROS);

  it('tiene un archivo por colección y el sello', () => {
    expect([...archivos.keys()]).toEqual([
      'aristas.jsonl',
      'carpetas.jsonl',
      'hiperaristas.jsonl',
      'hitos.jsonl',
      'obras.jsonl',
      'rutas.jsonl',
      'sello.json',
    ]);
  });

  it('pone una entrada por línea, en JSON compacto y con salto final', () => {
    const hitos = archivos.get('hitos.jsonl') ?? '';
    expect(hitos.split('\n')).toHaveLength(3);
    expect(hitos.endsWith('}\n')).toBe(true);
    expect(JSON.parse(hitos.split('\n')[1] ?? '')).toEqual(DATOS.hitos[1]);
  });

  it('sella cada archivo y los maestros de los que sale', () => {
    const sello: unknown = JSON.parse(archivos.get('sello.json') ?? '');
    expect(sello).toEqual({
      formato: 1,
      maestros: MAESTROS,
      archivos: Object.fromEntries(
        [...archivos]
          .filter(([nombre]) => nombre !== 'sello.json')
          .map(([nombre, contenido]) => [
            nombre,
            { sha256: sha256(contenido), lineas: contenido.split('\n').length - 1 },
          ]),
      ),
    });
    expect(JSON.parse(archivos.get('sello.json') ?? '')).toMatchObject({
      archivos: { 'obras.jsonl': { lineas: 6 } },
    });
  });

  it('se lee y da los mismos datos', () => {
    const sello: unknown = JSON.parse(archivos.get('sello.json') ?? '');
    expect(leerInstantanea(archivos)).toEqual({ ok: true, valor: { datos: DATOS, sello } });
  });

  it('una colección vacía es un archivo vacío', () => {
    const vacia = escribirInstantanea({ ...DATOS, rutas: [] }, MAESTROS);
    expect(vacia.get('rutas.jsonl')).toBe('');
    expect(JSON.parse(vacia.get('sello.json') ?? '')).toMatchObject({
      archivos: { 'rutas.jsonl': { lineas: 0 } },
    });
  });
});

describe('la instantánea leída', () => {
  const archivos = escribirInstantanea(DATOS, MAESTROS);

  it('exige el sello', () => {
    const sinSello = new Map([...archivos].filter(([nombre]) => nombre !== 'sello.json'));
    expect(problemasAlLeer(sinSello)).toEqual(['Falta datos/instantanea/sello.json.']);
    expect(problemasAlLeer(cambiar(archivos, 'sello.json', '{'))).toEqual([
      'datos/instantanea/sello.json: no es JSON.',
    ]);
    expect(problemasAlLeer(cambiar(archivos, 'sello.json', '{"formato":2}'))).toEqual([
      'datos/instantanea/sello.json › formato: se esperaba «1» y hay el número 2.',
      'datos/instantanea/sello.json › maestros: falta este campo.',
      'datos/instantanea/sello.json › archivos: falta este campo.',
    ]);
  });

  it('detecta un archivo tocado a mano, uno que falta y uno que sobra', () => {
    const tocada = new Map(archivos);
    tocada.set('hitos.jsonl', (archivos.get('hitos.jsonl') ?? '').replace('1990', '1991'));
    tocada.delete('rutas.jsonl');
    tocada.set('extra.jsonl', '');
    expect(problemasAlLeer(tocada)).toEqual([
      'datos/instantanea/extra.jsonl no figura en el sello.',
      'datos/instantanea/hitos.jsonl no coincide con su sello: se ha cambiado a mano. Se regenera con «pnpm instantanea», que lee los maestros.',
      'Falta datos/instantanea/rutas.jsonl, que figura en el sello.',
    ]);
  });

  it('exige en el sello las seis colecciones, ni una más ni una menos', () => {
    const textoDelSello = archivos.get('sello.json') ?? '';
    const selloSinRutas: unknown = JSON.parse(textoDelSello, (clave: string, valor: unknown) =>
      clave === 'rutas.jsonl' ? undefined : valor,
    );
    const sinRutas = new Map([...archivos].filter(([nombre]) => nombre !== 'rutas.jsonl'));
    sinRutas.set('sello.json', JSON.stringify(selloSinRutas));
    expect(problemasAlLeer(sinRutas)).toEqual(['Falta datos/instantanea/rutas.jsonl.']);

    const notas = JSON.stringify({ sha256: sha256(''), lineas: 0 });
    const conNotas = cambiar(
      cambiar(archivos, 'notas.jsonl', ''),
      'sello.json',
      textoDelSello.replace('"archivos": {', `"archivos": {"notas.jsonl": ${notas},`),
    );
    expect(problemasAlLeer(conNotas)).toEqual([
      'datos/instantanea/notas.jsonl figura en el sello y no es ninguna de las seis colecciones.',
    ]);
  });

  /** Reescribe el sello para que el problema que se busca sea el del contenido. */
  function resellada(nombre: string, contenido: string): Archivos {
    const sello: unknown = JSON.parse(archivos.get('sello.json') ?? '');
    const nuevo: unknown = JSON.parse(JSON.stringify(sello), (clave: string, valor: unknown) =>
      clave === nombre ? { sha256: sha256(contenido), lineas: contenido.split('\n').length - 1 } : valor,
    );
    return cambiar(cambiar(archivos, nombre, contenido), 'sello.json', JSON.stringify(nuevo));
  }

  it('valida cada línea con su esquema y dice cuál falla', () => {
    const [primera = '', segunda = ''] = (archivos.get('hitos.jsonl') ?? '').split('\n');
    const rota = JSON.stringify({ ...JSON.parse(segunda), year: '2026' });
    expect(problemasAlLeer(resellada('hitos.jsonl', `${primera}\n${rota}\n`))).toEqual([
      'datos/instantanea/hitos.jsonl, línea 2 › year: se esperaba un número y hay el texto «2026».',
    ]);
    expect(problemasAlLeer(resellada('hitos.jsonl', `${primera}\nno es json\n`))).toEqual([
      'datos/instantanea/hitos.jsonl, línea 2: no es JSON.',
    ]);
  });

  it('no se salta en silencio una última línea sin salto final', () => {
    const hitos = archivos.get('hitos.jsonl') ?? '';
    expect(problemasAlLeer(resellada('hitos.jsonl', hitos.slice(0, -1)))).toEqual([
      'datos/instantanea/hitos.jsonl, línea 2: no acaba en salto de línea.',
    ]);
  });

  it('exige el orden por identificador y sin repetir', () => {
    const [primera = '', segunda = ''] = (archivos.get('hitos.jsonl') ?? '').split('\n');
    expect(problemasAlLeer(resellada('hitos.jsonl', `${segunda}\n${primera}\n`))).toEqual([
      'datos/instantanea/hitos.jsonl, línea 2: «ms-1990-abierto» va detrás de «ms-2026-origen»; las líneas se ordenan por identificador, sin repetir.',
    ]);
    expect(problemasAlLeer(resellada('hitos.jsonl', `${primera}\n${primera}\n`))).toEqual([
      'datos/instantanea/hitos.jsonl, línea 2: «ms-1990-abierto» va detrás de «ms-1990-abierto»; las líneas se ordenan por identificador, sin repetir.',
    ]);
  });
});

describe('las diferencias con los maestros', () => {
  const esperada = escribirInstantanea(DATOS, MAESTROS);

  it('no hay ninguna si coinciden', () => {
    expect(diferencias(esperada, new Map(esperada))).toEqual([]);
  });

  it('dicen qué archivo falta, cuál sobra y desde qué línea cambia cada uno', () => {
    const versionada = new Map(esperada);
    versionada.delete('rutas.jsonl');
    versionada.set('viejo.jsonl', '');
    versionada.set('obras.jsonl', (esperada.get('obras.jsonl') ?? '').replace('Un libro abierto', 'Otro'));
    versionada.set('hitos.jsonl', `${esperada.get('hitos.jsonl') ?? ''}{}\n`);
    expect(diferencias(esperada, versionada)).toEqual([
      'datos/instantanea/hitos.jsonl no coincide con los maestros desde la línea 3.',
      'datos/instantanea/obras.jsonl no coincide con los maestros desde la línea 2.',
      'Falta datos/instantanea/rutas.jsonl.',
      'Sobra datos/instantanea/viejo.jsonl.',
    ]);
  });
});
