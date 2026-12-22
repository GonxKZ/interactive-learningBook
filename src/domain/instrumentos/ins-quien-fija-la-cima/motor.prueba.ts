import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { programa } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';
import { cimaEn, motor, numero } from './motor.ts';

const VACIO = motor.iniciar({ programa: [] });

/** Da pasos hasta que no queda nada a medias. */
function terminar(estado: Estado): Estado {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    actual = motor.reducir(actual, accion).estado;
  }
  return actual;
}

const con = (escrito: string, antes = VACIO): Estado => terminar({ ...antes, programa: programa(escrito) });

const paginas = ({ presentes }: Estado): number =>
  presentes.reduce((total, { desde, hasta }) => total + hasta - desde, 0);

/** Lo que imprime `monton.c` después de cada cosa: dónde ha caído, dónde acaba el montón y cuánto ocupa. */
function comoLoCuentaC(estado: Estado, orden: string): string {
  const nombre = orden.includes('=') ? orden.slice(0, 1) : null;
  const trozo = estado.trozos.find(({ uso }) => uso.tipo === 'vivo' && uso.nombre === nombre);
  const aparte = estado.aparte.some((bloque) => bloque.nombre === nombre);
  const donde = trozo === undefined ? (aparte ? -2 : -1) : trozo.en + 16;
  return `${orden} ${donde} ${estado.fin} ${paginas(estado)}`;
}

/** Los pasos que guardó la evidencia de un ejemplo de este capítulo. */
function pasosDe(ejemplo: string): readonly Record<'id' | 'salida' | 'errores', string>[] {
  const leido: unknown = JSON.parse(
    readFileSync(
      new URL(`../../../../ejemplos/asignador-por-dentro/${ejemplo}/resultados.json`, import.meta.url),
      'utf8',
    ),
  );
  const pasos = typeof leido === 'object' && leido !== null && 'pasos' in leido ? leido.pasos : null;
  if (!Array.isArray(pasos)) throw new Error(`«${ejemplo}» no tiene pasos`);
  return pasos.map((paso: unknown) => {
    const { id, salida, errores } = Object.fromEntries(Object.entries(paso ?? {}));
    return { id: String(id), salida: String(salida), errores: String(errores) };
  });
}

/** Las trazas que guardó la evidencia al hacer lo mismo con el `malloc` de glibc. */
function trazas(paso: string): readonly (readonly string[])[] {
  const encontrado = pasosDe('contraste').find(({ id }) => id === paso);
  if (encontrado === undefined) throw new Error(`No hay ningún paso «${paso}»`);
  return `${encontrado.salida}${encontrado.errores}`
    .split(/^# .*$/mu)
    .map((traza) =>
      traza
        .split('\n')
        .map((linea) => linea.trim().replaceAll(/\s+/gu, ' '))
        .filter((linea) => linea !== ''),
    )
    .filter((traza) => traza.length > 0);
}

describe('hace lo mismo que el malloc de glibc', () => {
  it.each([
    ['escenas', 6],
    ['al-azar', 20],
    ['cache-llena', 11],
  ])('en cada línea del paso «%s»', (paso, cuantas) => {
    const todas = trazas(paso);
    expect(todas).toHaveLength(cuantas);
    for (const traza of todas) {
      let estado = VACIO;
      const nuestra = traza.map((linea) => {
        const orden = linea.split(' ')[0] ?? '';
        estado = con(orden, estado);
        return comoLoCuentaC(estado, orden);
      });
      expect(nuestra).toEqual(traza);
    }
  });
});

describe('la caché del hilo', () => {
  it('crea sus tablas al liberar el primer bloque pequeño, y ya no vuelve a crearlas', () => {
    const estado = con('a=24 b=24 -a -b');
    expect(estado.trozos.map(({ uso }) => uso.tipo)).toEqual(['guardado', 'guardado', 'tablas']);
    expect(estado.trozos.at(-1)).toMatchObject({ en: 64, mide: 768 });
  });

  it('también las crea malloc si da un hueco que mide justo y nadie había clasificado', () => {
    const estado = con('b=5000 h=24 -b g=5000');
    expect(estado.trozos.map(({ uso, mide }) => [uso.tipo, mide])).toEqual([
      ['vivo', 5008],
      ['vivo', 32],
      ['tablas', 784],
    ]);
    expect(relato('b=5000 h=24 -b', 'g=5000')[0]).toContain('crea también las tablas');
  });

  it.each([
    ['si lo parte', 'b=5000 h=24 -b g=2000'],
    ['si otra petición ya lo ha clasificado', 'b=5000 h=24 -b c=6000 g=5000'],
  ])('malloc no las crea %s', (_, escrito) => {
    expect(con(escrito).trozos.some(({ uso }) => uso.tipo === 'tablas')).toBe(false);
  });

  it('no las crea por liberar un bloque grande', () => {
    expect(con('a=5000 -a').trozos).toEqual([]);
  });

  it('el último en entrar es el primero en salir', () => {
    expect(con('a=24 b=24 -a -b c=24').trozos[1]?.uso).toMatchObject({ nombre: 'c' });
  });

  it('guarda hasta 1032 bytes útiles, y el siguiente tamaño ya no', () => {
    expect(con('a=1032 b=24 -a').cache).toEqual([0]);
    expect(con('a=1033 b=24 -a').cache).toEqual([]);
  });

  it('guarda dieciséis de cada tamaño, y el que hace diecisiete se junta con sus vecinos', () => {
    const letras = Array.from('abcdefghijklmnopqr');
    const pedidos = letras.map((letra) => `${letra}=24`).join(' ');
    const liberados = letras
      .slice(0, 17)
      .map((letra) => `-${letra}`)
      .join(' ');
    const estado = con(`${pedidos} ${liberados}`);
    expect(estado.cache).toHaveLength(16);
    expect(estado.trozos.filter(({ uso }) => uso.tipo === 'hueco')).toMatchObject([
      { en: 16 * 32, mide: 32 },
    ]);
  });
});

describe('cuando la caché se llena', () => {
  const letras = Array.from('abcdefghijklmnopq');
  const pedidas = letras.map((letra) => `${letra}=24`).join(' ');
  const liberadas = letras.map((letra) => `-${letra}`).join(' ');

  it('un hueco pequeño va directo a su contenedor, y uno grande espera', () => {
    const estado = con(`${pedidas} r=5000 s=24 ${liberadas} -r`);
    // `q` y `r` son vecinos: se juntan en un solo hueco, que ya no es pequeño.
    expect([estado.sinOrdenar, estado.ordenados]).toEqual([[16 * 32], []]);
    const separados = con(`${pedidas} s=24 r=5000 t=24 ${liberadas} -r`);
    expect([separados.sinOrdenar, separados.ordenados]).toEqual([[18 * 32], [16 * 32]]);
  });

  it('al servir uno de su contenedor, guarda los otros que miden igual', () => {
    // Se liberan primero los dieciséis que llenan la caché, y después `o` y `q`, que tienen `p` en medio.
    const antes = `${pedidas} r=24 s=24 -a -b -c -d -e -f -g -h -i -j -k -l -m -n -p -r -o -q`;
    const sueltos = con(antes);
    expect(sueltos.ordenados).toHaveLength(2);
    const dentro = Array.from('abcdefghijklmnpr');
    const vacia = `${dentro.map((letra) => `${letra}=24`).join(' ')} o=24`;
    const estado = con(vacia, sueltos);
    expect(estado.ordenados).toEqual([]);
    expect(estado.cache).toHaveLength(1);
    expect(relato(`${antes} ${dentro.map((letra) => `${letra}=24`).join(' ')}`, 'o=24')[0]).toContain(
      'guarda en la caché el otro hueco de ese tamaño',
    );
  });
});

describe('los umbrales', () => {
  it.each([
    [131_047, 0],
    [131_048, 0],
    [131_049, 1],
  ])('con %i bytes, los bloques aparte son %i', (bytes, cuantos) => {
    // 131 048 bytes y su cabecera hacen un trozo de 131 056. El siguiente mide justo 128 KiB.
    expect(con(`a=${bytes}`).aparte).toHaveLength(cuantos);
  });

  it('suben al liberar un bloque aparte, y el de recorte es el doble', () => {
    expect(con('a=200000 -a')).toMatchObject({ umbralDeMmap: 200_704, umbralDeRecorte: 401_408, fin: 0 });
  });

  it('no suben con un bloque de más de 32 MiB', () => {
    expect(con('a=40000000 -a')).toMatchObject({ umbralDeMmap: 131_072, umbralDeRecorte: 131_072 });
  });

  it('no bajan con un bloque menor que el umbral', () => {
    const estado = con('a=200000 b=1000000 -b -a');
    expect(estado).toMatchObject({ umbralDeMmap: 1_003_520, umbralDeRecorte: 2_007_040 });
  });
});

/** Lo primero que cuenta un paso. Un motor que da un paso y se calla está roto, y la prueba lo dice. */
function cuenta(estado: Estado, accion: Accion): string {
  const [suceso] = motor.reducir(estado, accion).sucesos;
  if (suceso === undefined)
    throw new Error(`El motor no ha contado nada al hacer «${motor.describir(accion, estado)}»`);
  return motor.narrar(suceso).texto;
}

describe('lo que hace el lector', () => {
  it('pide con la primera letra libre, esté donde esté el bloque', () => {
    const estado = con('a=200000 b=24');
    const { estado: despues } = motor.reducir(estado, { tipo: 'pedir', bytes: 5 });
    expect(despues.trozos.at(-1)?.uso).toMatchObject({ nombre: 'c' });
  });

  it('no usa una letra que el programa vaya a usar después', () => {
    const estado = motor.iniciar({ programa: programa('a=24 b=24') });
    expect(motor.reducir(estado, { tipo: 'pedir', bytes: 5 }).estado.enCurso).toMatchObject({ nombre: 'c' });
  });

  it('tiene que esperar a que acabe lo que está a medias', () => {
    const { estado } = motor.reducir(VACIO, { tipo: 'pedir', bytes: 5 });
    expect(motor.reducir(estado, { tipo: 'recortar' }).estado).toBe(estado);
    expect(cuenta(estado, { tipo: 'liberar', nombre: 'a' })).toContain('a medias');
  });

  it.each([-1, 0.5, 33_554_433])('no puede pedir %d bytes', (bytes) => {
    expect(motor.reducir(VACIO, { tipo: 'pedir', bytes }).estado).toBe(VACIO);
    expect(cuenta(VACIO, { tipo: 'pedir', bytes })).toContain('entre 0 y 33\u202F554\u202F432');
  });

  it('puede pedir 0 bytes y 32 MiB', () => {
    expect(terminar(motor.reducir(VACIO, { tipo: 'pedir', bytes: 0 }).estado).trozos).toHaveLength(1);
    expect(terminar(motor.reducir(VACIO, { tipo: 'pedir', bytes: 33_554_432 }).estado).aparte).toHaveLength(
      1,
    );
  });

  it('se entera de que no hay nada que liberar o de que no quedan letras', () => {
    const lleno = con(Array.from('abcdefghijklmnopqrstuvwxyz', (letra) => `${letra}=1`).join(' '));
    expect(cuenta(con('a=1 -a'), { tipo: 'liberar', nombre: 'a' })).toContain('no tiene ningún bloque');
    expect(cuenta(lleno, { tipo: 'pedir', bytes: 1 })).toContain('por cada letra');
    expect(cuenta(VACIO, { tipo: 'paso' })).toContain('ha terminado');
  });
});

/** Lo que se lee en cada paso de `escrito`, después de haber hecho `antes`. */
function relato(antes: string, escrito: string): readonly string[] {
  let estado: Estado = { ...(antes === '' ? VACIO : con(antes)), programa: programa(escrito) };
  const leido: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    leido.push(`${motor.describir(accion, estado)}. ${cuenta(estado, accion)}`);
    ({ estado } = motor.reducir(estado, accion));
  }
  return leido.map((texto) => texto.replaceAll('\u202F', '_'));
}

describe('cómo lo cuenta', () => {
  it('la primera petición amplía el montón', () => {
    expect(relato('', 'a=24')).toEqual([
      'El programa pide 24 bytes para `a`. Para `a` hace falta un trozo de 32. No hay ningún hueco que valga, y el montón está vacío.',
      'Pedir memoria al sistema. No llega al umbral de `mmap`, así que `brk` sube el final del montón 135_168 bytes. De ahí sale `a`, y sobran más de 128 KiB para lo que venga.',
    ]);
  });

  it('de dónde sale cada bloque', () => {
    expect(relato('a=24 b=5000 c=24 -a', 'd=24')[0]).toContain('La caché del hilo tenía guardado uno');
    expect(relato('a=24 b=5000 c=24 -b', 'd=1000')[0]).toContain('Lo saca de un hueco.');
    expect(relato('a=24', 'd=1000')[0]).toContain('lo corta del trozo superior');
    expect(relato('a=60000', 'd=140000')[0]).toContain('en la cima quedan 132_496');
  });

  it('un bloque grande que va y vuelve', () => {
    expect(relato('', 'a=200000 -a')).toEqual([
      'El programa pide 200_000 bytes para `a`. Para `a` hace falta un trozo de 200_016. No hay ningún hueco que valga, y el montón está vacío.',
      'Pedir memoria al sistema. Llega al umbral de `mmap`. El bloque `a` tendrá una zona para él solo, de 200_704 bytes.',
      'El programa libera `a`. La zona de `a` era solo suya. `munmap` la quita, y sus 200_704 bytes vuelven al sistema. A partir de ahora, el umbral de `mmap` es 200_704 y el de recorte, el doble.',
    ]);
    expect(relato('', 'a=40000000 -a').at(-1)).not.toContain('A partir de ahora');
  });

  it('el primer bloque pequeño que se libera, y los que vienen después', () => {
    const leido = relato('a=24 b=24', '-a -b');
    expect(leido).toHaveLength(3);
    expect(leido[0]).toContain('es el primero pequeño que se libera');
    expect(leido[1]).toBe(
      'Guardar el bloque en la caché. Es pequeño y cabe en la caché del hilo. Se queda donde está, guardado para la próxima petición de su tamaño.',
    );
  });

  it('lo que se junta con la cima y lo que no llega a ella', () => {
    const cuatro = 'a=60000 b=60000 c=60000 d=60000';
    expect(relato(cuatro, '-b')).toEqual([
      'El programa libera `b`. El bloque `b` queda libre, junto con los huecos que tenía al lado. Son 60_016 bytes seguidos, y entre ellos y la cima hay algo que no está libre.',
    ]);
    const [, recorte] = relato(`${cuatro} -a -b -c`, '-d');
    expect(recorte).toMatch(
      /^Comparar la cima con el umbral de recorte\. El trozo superior mide 372_736 y pasa del umbral\. `brk` baja el final del montón 237_568 bytes/u,
    );
    expect(relato('a=200000 -a a=200000', '-a').at(-1)).toContain(
      'menos que los 401_408 del umbral de recorte',
    );
    expect(relato('a=1 -a a=60000 b=60000 c=60000 d=60000', '-d').at(-1)).toContain(
      'no sobra ni una página entera',
    );
  });

  it('las dos mitades de malloc_trim', () => {
    const leido = relato('a=24 b=60000 c=24 -b', 'trim');
    expect(leido[0]).toContain('El programa llama a `malloc_trim(0)`.');
    expect(leido[0]).toContain('suelta con `madvise` sus páginas enteras. Son 13.');
    expect(leido[1]).toContain('Recortar la cima. Y baja con `brk`');
    expect(relato('a=24 -a trim', 'trim')).toEqual([
      'El programa llama a `malloc_trim(0)`. `malloc_trim` busca huecos con alguna página entera dentro que todavía tenga memoria. No hay ninguno.',
      'Recortar la cima. En la cima no sobra ninguna página entera.',
    ]);
  });

  it('llama lector a quien actúa por su cuenta', () => {
    expect(motor.describir({ tipo: 'pedir', bytes: 1 }, VACIO)).toBe('El lector pide 1 byte');
    expect(motor.describir({ tipo: 'recortar' }, VACIO)).toBe('El lector llama a `malloc_trim(0)`');
    expect(motor.describir({ tipo: 'paso' }, VACIO)).toBe('No queda nada por hacer');
  });
});

describe('las piezas', () => {
  const ver = (estado: Estado, id: string) => motor.examinar(estado, id);

  it('el último trozo dice que tapa la cima, y los de debajo no', () => {
    const estado = con('a=5000 b=24');
    expect(ver(estado, `trozo-${cimaEn(estado) - 32}`)?.relaciones).toMatchObject([
      { tipo: 'controla', hacia: 'cima' },
    ]);
    expect(ver(estado, 'trozo-0')?.relaciones).toEqual([]);
  });

  it('las tablas apuntan a lo que guardan', () => {
    const estado = con('a=24 b=1000 -a -b');
    const tablas = estado.trozos.find(({ uso }) => uso.tipo === 'tablas');
    const apunta = ver(estado, `trozo-${tablas?.en ?? ''}`)?.relaciones.filter(
      ({ tipo }) => tipo === 'apunta',
    );
    expect(apunta?.map(({ hacia }) => hacia)).toEqual(['trozo-0', 'trozo-32']);
  });

  it('la memoria que ocupa cuenta el montón y lo que está aparte', () => {
    const estado = con('a=24 b=200000');
    expect(ver(estado, 'memoria/presente')?.valor).toBe('50 páginas, 200 KiB');
    expect(ver(estado, 'memoria/pedida')?.valor.replaceAll('\u202F', '_')).toBe('200_024 bytes');
    expect(ver(estado, 'memoria/llamadas')?.valor).toBe('2');
    expect(ver(estado, 'aparte-b')?.explicacion).toContain('49 páginas enteras');
    expect(ver(estado, 'memoria/monton')?.valor.replaceAll('\u202F', '_')).toBe('135_168 bytes');
  });

  it('un hueco sigue teniendo páginas detrás hasta que alguien las suelta', () => {
    const lleno = con('a=24 b=60000 c=24 -b');
    expect(ver(lleno, 'trozo-32')?.explicacion).toContain('15 páginas detrás');
    expect(ver(con('trim', lleno), 'trozo-32')?.explicacion).toContain('2 páginas detrás');
  });

  it.each(['trozo-1', 'aparte-z', 'memoria/otra', 'umbrales/otro', 'a-medias', 'nada'])(
    'no existe «%s»',
    (id) => {
      expect(ver(VACIO, id)).toBeNull();
    },
  );

  it('escribe los números como el libro', () => {
    expect([0, 4096, 9999, 10_000, 135_168, 33_554_432].map(numero)).toEqual([
      '0',
      '4096',
      '9999',
      '10\u202F000',
      '135\u202F168',
      '33\u202F554\u202F432',
    ]);
  });
});
