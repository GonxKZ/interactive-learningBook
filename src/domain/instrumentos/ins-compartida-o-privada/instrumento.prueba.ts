import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { loQueVe } from './archivo.ts';
import type { Estado } from './archivo.ts';
import { mesaDelArchivo } from './instrumento.ts';
import type { Accion } from './instrumento.ts';

const { motor, escenarios } = mesaDelArchivo;

const escena = (id: string): (typeof escenarios)[number] => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};

const partida = (id: string): Estado => {
  const { configuracion, preparacion = [] } = escena(id);
  return preparacion.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar(configuracion),
  );
};

/** Sigue al piloto y devuelve el final y lo que se ha contado. */
function mirar(id: string): { estado: Estado; textos: readonly string[] } {
  let estado = partida(id);
  const textos: string[] = [];
  for (let paso = 0; paso < escena(id).horizonte; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = despues;
  }
  return { estado, textos };
}

/** Pide algo y deja que acabe. */
function hacer(estado: Estado, ...acciones: readonly Accion[]): Estado {
  return acciones.reduce((antes, accion) => {
    let ahora = motor.reducir(antes, accion).estado;
    while (ahora.enCurso !== null) ahora = motor.reducir(ahora, { tipo: 'seguir' }).estado;
    return ahora;
  }, estado);
}

probarMesa(mesaDelArchivo);

describe('las escenas que cita el capítulo', () => {
  it('existen con ese nombre', () => {
    expect(escenarios.map(({ id }) => id)).toEqual([
      'segunda-lectura',
      'dos-procesos',
      'apagon',
      'tres-valores',
    ]);
  });

  it.each([
    ['segunda-lectura', 1, 'Salen 4'],
    ['dos-procesos', 2, '`B` en la página 0 y `A` en la 1'],
    ['apagon', 1, '`Abcd`, y sin `fsync`, `abcd`'],
  ])('«%s» se contesta con la opción %i', (id, opcion, trozo) => {
    const respuesta = responderEscena(motor, escena(id));
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(trozo);
  });

  it('acaban dentro de su horizonte, menos la que se deja en manos del lector', () => {
    for (const id of ['segunda-lectura', 'dos-procesos', 'apagon'])
      expect(motor.siguiente(mirar(id).estado)).toBeNull();
  });
});

describe('lo que se cuenta', () => {
  it('en «dos-procesos», cada escritura dice por qué falla y qué hace el sistema', () => {
    expect(mirar('dos-procesos').textos).toEqual([
      'B lee la página 1, y su tabla no lleva a ningún sitio. Es un fallo de página, y entra el sistema operativo.',
      'La página 1 no está en la caché. El sistema la lee del disco y la deja allí.',
      'La entrada 1 de la tabla de B lleva ahora a la página de la caché, sin permiso de escritura.',
      'B lee `b` en la página 1.',
      'B escribe en la página 0, y su tabla no lleva a ningún sitio. Es un fallo de página, y entra el sistema operativo.',
      'La página 0 no está en la caché. El sistema la lee del disco y la deja allí.',
      'La proyección es privada. El sistema copia la página 0 en otro marco, y la tabla de B lleva ahora a la copia.',
      'B escribe `B` en su copia de la página 0. No lo ve nadie más.',
      'A escribe en la página 0, y su tabla no lleva a ningún sitio. Es un fallo de página, y entra el sistema operativo.',
      'La proyección es compartida. El sistema apunta que la página 0 está sucia, y A recibe permiso para escribir en ella.',
      'A escribe `A` en la página 0 de la caché. Lo ve cualquiera que lea el archivo.',
      'A escribe en la página 1, y su tabla no lleva a ningún sitio. Es un fallo de página, y entra el sistema operativo.',
      'La proyección es compartida. El sistema apunta que la página 1 está sucia, y A recibe permiso para escribir en ella.',
      'A escribe `A` en la página 1 de la caché. Lo ve cualquiera que lea el archivo.',
      'B lee `B` en la página 0.',
      'B lee `A` en la página 1.',
    ]);
  });

  it('en «apagon», qué se llama para guardar y qué se pierde', () => {
    expect(mirar('apagon').textos).toEqual([
      'La página 0 no está en la caché. El sistema la lee del disco y la deja allí.',
      '`write` copia la `A` de A en la página 0 de la caché y la apunta como sucia. Al disco no ha llegado.',
      'A ha llamado a `fsync`. La página 0 llega al disco y deja de estar sucia.',
      'La página 1 no está en la caché. El sistema la lee del disco y la deja allí.',
      '`write` copia la `A` de A en la página 1 de la caché y la apunta como sucia. Al disco no ha llegado.',
      'A termina y su memoria desaparece. La caché se queda como estaba.',
      '`read` copia la página 1 de la caché en la memoria de B, que lee `A`.',
      'Se va la luz. La memoria se borra, y con ella lo que se había escrito en la página 1.',
    ]);
  });

  it('un apagón nombra todas las páginas que se pierden, o dice que no se pierde ninguna', () => {
    const narrarApagon = (estado: Estado): string | undefined =>
      motor.reducir(estado, { tipo: 'apagon' }).sucesos.map((suceso) => motor.narrar(suceso).texto)[0];
    const inicio = partida('tres-valores');
    expect(narrarApagon(inicio)).toContain('no se pierde nada');
    const sucias = hacer(
      inicio,
      ...[0, 1, 3].map((pagina): Accion => ({ tipo: 'escribir', quien: 'a', pagina, valor: 'A' })),
    );
    expect(narrarApagon(sucias)).toContain('las páginas 0, 1 y 3');
  });

  it('lo que no procede se explica sin cambiar nada', () => {
    const inicio = partida('tres-valores');
    const contado = (accion: Accion, estado = inicio): string | undefined =>
      motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto)[0];
    expect(contado({ tipo: 'guardar', quien: 'a' })).toContain('No hay ninguna página sucia');
    expect(contado({ tipo: 'guardar', quien: 'b' })).toContain('proyección privada no va al archivo');
    expect(contado({ tipo: 'leer', quien: 'a', pagina: 7 })).toContain('de la 0 a la 3');
    expect(contado({ tipo: 'escribir', quien: 'a', pagina: 0, valor: 'ñ' })).toContain('mayúscula');
    expect(contado({ tipo: 'seguir' })).toBe('No queda nada por hacer.');
    const sinA = hacer(inicio, { tipo: 'terminar', quien: 'a' });
    expect(contado({ tipo: 'leer', quien: 'a', pagina: 0 }, sinA)).toBe('A ya ha terminado.');
    const sinLuz = hacer(inicio, { tipo: 'apagon' });
    expect(contado({ tipo: 'leer', quien: 'a', pagina: 0 }, sinLuz)).toContain('No hay luz');
    const aMedias = motor.reducir(inicio, { tipo: 'escribir', quien: 'a', pagina: 0, valor: 'A' }).estado;
    expect(contado({ tipo: 'leer', quien: 'b', pagina: 0 }, aMedias)).toContain('a medias');
  });
});

describe('«tres-valores»', () => {
  const tres = (estado: Estado): readonly (string | null | undefined)[] => [
    loQueVe(estado, 'a', 0),
    loQueVe(estado, 'b', 0),
    estado.disco[0],
  ];
  const escribeA: Accion = { tipo: 'escribir', quien: 'a', pagina: 0, valor: 'A' };
  const escribeC: Accion = { tipo: 'escribir', quien: 'a', pagina: 0, valor: 'C' };
  const escribeB: Accion = { tipo: 'escribir', quien: 'b', pagina: 0, valor: 'B' };
  const guarda: Accion = { tipo: 'guardar', quien: 'a' };

  it('empieza con los dos leyendo lo mismo que hay en el disco, y sin nada que guardar', () => {
    const inicio = partida('tres-valores');
    expect(tres(inicio)).toEqual(['a', 'a', 'a']);
    expect(motor.alternativas?.(inicio)).toEqual([escribeA, escribeC, escribeB]);
  });

  it('sale empezando por cualquiera de los dos', () => {
    const inicio = partida('tres-valores');
    expect(tres(hacer(inicio, escribeB, escribeA))).toEqual(['A', 'B', 'a']);
    expect(tres(hacer(inicio, escribeA, escribeB))).toEqual(['A', 'B', 'a']);
  });

  it('se estropea con `msync`, y el piloto no enseña la solución', () => {
    const conseguido = hacer(partida('tres-valores'), escribeA, escribeB);
    const estropeado = hacer(conseguido, guarda);
    expect(tres(estropeado)).toEqual(['A', 'B', 'A']);
    expect(tres(hacer(estropeado, escribeC))).toEqual(['C', 'B', 'A']);
    expect(new Set(tres(mirar('tres-valores').estado)).size).toBeLessThan(3);
  });
});

describe('«tres-valores» no tiene callejones', () => {
  it('se haga lo que se haga, todavía se puede conseguir', () => {
    const conseguido = (estado: Estado): boolean =>
      new Set([loQueVe(estado, 'a', 0), loQueVe(estado, 'b', 0), estado.disco[0]]).size === 3;
    const clave = ({ cuentas: _, ...resto }: Estado): string => JSON.stringify(resto);
    const alcanza = (inicio: Estado): ReadonlyMap<string, Estado> => {
      const vistos = new Map([[clave(inicio), inicio]]);
      for (const estado of vistos.values())
        for (const accion of motor.alternativas?.(estado) ?? []) {
          const despues = hacer(estado, accion);
          if (!vistos.has(clave(despues))) vistos.set(clave(despues), despues);
        }
      return vistos;
    };
    const todos = [...alcanza(partida('tres-valores')).values()];
    expect(todos.length).toBeGreaterThan(8);
    expect(todos.filter((estado) => ![...alcanza(estado).values()].some(conseguido))).toEqual([]);
  });
});

describe('las piezas', () => {
  it('con el permiso recién dado, no dicen que se haya escrito ni que se pierda nada', () => {
    let estado = partida('dos-procesos');
    while (estado.cache[0]?.sucia !== true) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
    expect(estado.cache[0].valor).toBe(estado.disco[0]);
    expect(motor.examinar(estado, 'cache/pagina-0')?.explicacion).toContain('Lo que se haya escrito');
    const contado = motor.reducir(estado, { tipo: 'apagon' }).sucesos.map((uno) => motor.narrar(uno).texto);
    expect(contado).toEqual([
      'Se va la luz. La memoria se borra, y no se pierde nada porque el disco ya lo tenía todo.',
    ]);
  });

  it('dicen adónde lleva cada entrada y qué guarda cada sitio', () => {
    const estado = mirar('dos-procesos').estado;
    expect(motor.examinar(estado, 'proceso-a/entrada-0')).toMatchObject({
      valor: 'a la caché, para leer y escribir',
      relaciones: [{ tipo: 'apunta', hacia: 'cache/pagina-0' }],
    });
    expect(motor.examinar(estado, 'proceso-b/entrada-0')).toMatchObject({
      relaciones: [{ tipo: 'apunta', hacia: 'proceso-b/copia-0' }],
    });
    expect(motor.examinar(estado, 'proceso-b/entrada-1')).toMatchObject({
      valor: 'a la caché, solo para leer',
    });
    expect(motor.examinar(estado, 'proceso-b/entrada-2')).toMatchObject({ valor: 'vacía', relaciones: [] });
    expect(motor.examinar(estado, 'proceso-b/copia-0')).toMatchObject({ valor: '`B`' });
    expect(motor.examinar(estado, 'cache')).toMatchObject({ valor: '2 páginas, 2 sucias' });
    expect(motor.examinar(estado, 'cache/pagina-1')).toMatchObject({ valor: '`A`, sucia', relaciones: [] });
    expect(motor.examinar(estado, 'disco/pagina-1')).toMatchObject({ valor: '`b`' });
    expect(motor.examinar(estado, 'disco')).toMatchObject({ valor: 'ha leído 2 veces y ha escrito 0 veces' });
    expect(motor.examinar(estado, 'cuentas')).toMatchObject({ valor: '4 fallos de página' });
  });

  it('las de un proceso que ha terminado desaparecen, y las que no existen dan `null`', () => {
    const { estado } = mirar('segunda-lectura');
    expect(motor.examinar(estado, 'proceso-a')).toMatchObject({ valor: 'ha terminado', partes: [] });
    expect(motor.examinar(estado, 'proceso-a/bufer')).toBeNull();
    expect(motor.examinar(estado, 'proceso-b/bufer')).toMatchObject({
      valor: '`a` de la página 0, `b` de la página 1, `c` de la página 2, `d` de la página 3',
    });
    expect(motor.examinar(mirar('apagon').estado, 'proceso-b')).toMatchObject({ valor: 'se ha apagado' });
    for (const id of ['proceso-b/entrada-0', 'proceso-b/otra', 'proceso-c', 'cache/pagina-4', 'nada'])
      expect(motor.examinar(estado, id)).toBeNull();
  });
});
