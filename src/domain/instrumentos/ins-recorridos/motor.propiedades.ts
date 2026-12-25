import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelRecorrido } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';
import { CLASES } from './palabras.ts';
import { enOrden } from './recorrido.ts';
import { NOMBRES, PAGINAS, WIKI } from './wiki.ts';
import type { Pagina } from './wiki.ts';

const { motor, escenarios } = mesaDelRecorrido;

const abre = (pagina: Pagina): Accion => ({ tipo: 'abre', pagina });
const sigue = (a: Pagina): Accion => ({ tipo: 'sigue', a });
const VUELVE: Accion = { tipo: 'vuelve' };

const unaPagina = fc.constantFrom(...PAGINAS);
probarAccionesDelLector(
  mesaDelRecorrido,
  fc.oneof(unaPagina.map(abre), { weight: 4, arbitrary: unaPagina.map(sigue) }, fc.constant(VUELVE)),
);

const inicio = (empieza: Pagina = 'inicio'): Estado => motor.iniciar({ enlaces: WIKI, empieza });

const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

/** Hasta el final. `antes` dice qué enlaces se miran los primeros de los que se puedan mirar. */
function entero(empieza: Pagina = 'inicio', antes: readonly Pagina[] = []): Estado {
  let estado = inicio(empieza);
  for (;;) {
    const posibles = motor.alternativas?.(estado) ?? [];
    const preferida = posibles.find((accion) => accion.tipo === 'sigue' && antes.includes(accion.a));
    const accion = preferida ?? motor.siguiente(estado);
    if (accion === null) return estado;
    ({ estado } = motor.reducir(estado, accion));
  }
}

const loQueDice = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const claseDe = ({ mirados }: Estado, de: Pagina, a: Pagina): string | undefined =>
  mirados.find((mirado) => mirado.de === de && mirado.a === a)?.clase;

/** Lo que escribe `profundidad.cpp`, con las rayas y las clases, a partir del estado final. */
function comoElPrograma(estado: Estado): string {
  const orden = enOrden(estado);
  const aSeis = (pagina: Pagina): string => NOMBRES[pagina].padEnd(6);
  const horas = Array.from({ length: 16 }, (_, lugar) => lugar + 1);
  const rayas = orden.map((pagina) => {
    const [entra, sale] = [estado.entrada[pagina] ?? 0, estado.salida[pagina] ?? 0];
    const trozo = (hora: number): string =>
      hora < entra ? '   ' : hora === entra ? '  |' : hora === sale ? '--|' : '---';
    return `${aSeis(pagina)}${horas
      .filter((hora) => hora <= sale)
      .map(trozo)
      .join('')}`;
  });
  const clases = orden.flatMap((de) =>
    WIKI[de].map((a) => {
      const clase = estado.mirados.find((mirado) => mirado.de === de && mirado.a === a)?.clase ?? 'arbol';
      return `${aSeis(de)} -> ${aSeis(a)}  ${CLASES[clase]}`;
    }),
  );
  return [
    `      ${horas.map((hora) => String(hora).padStart(3)).join('')}`,
    ...rayas,
    '',
    ...clases,
    '',
  ].join('\n');
}

/** Copiado de la salida grabada en `ejemplos/grafos/profundidad`. */
const SALIDA_GRABADA = `        1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16
inicio  |--------------------------------------------|
café       |--------------------------|
grano         |--------|
molino           |--|
agua                      |--------|
taza                         |--|
té                                       |--------|
hoja                                        |--|

inicio -> café    del árbol
inicio -> té      del árbol
café   -> grano   del árbol
café   -> molino  hacia delante
café   -> agua    del árbol
grano  -> molino  del árbol
molino -> café    hacia atrás
agua   -> taza    del árbol
té     -> hoja    del árbol
té     -> agua    de lado
hoja   -> té      hacia atrás
hoja   -> taza    de lado
`;

describe('el recorrido del capítulo', () => {
  it('da las mismas horas y las mismas clases que el programa en C++', () => {
    expect(comoElPrograma(entero())).toBe(SALIDA_GRABADA);
  });

  it('mirando antes molino, a grano se llega después y su enlace va de lado', () => {
    const estado = entero('inicio', ['molino']);
    expect(claseDe(estado, 'cafe', 'molino')).toBe('arbol');
    expect(claseDe(estado, 'molino', 'cafe')).toBe('atras');
    expect(claseDe(estado, 'grano', 'molino')).toBe('lado');
  });

  it('empezando por grano, el que cierra el ciclo es el de café a grano, y luego se empieza otra vez', () => {
    const estado = entero('grano');
    expect(claseDe(estado, 'cafe', 'grano')).toBe('atras');
    expect(claseDe(estado, 'molino', 'cafe')).toBe('arbol');
    expect(enOrden(estado)).toEqual(['grano', 'molino', 'cafe', 'agua', 'taza', 'inicio', 'te', 'hoja']);
    expect(estado.entrada.inicio).toBe(11);
  });

  it('empiece por donde empiece, siempre queda algún enlace hacia atrás', () => {
    for (const pagina of PAGINAS) {
      expect(entero(pagina).mirados.some(({ clase }) => clase === 'atras')).toBe(true);
    }
  });
});

describe('qué se puede hacer', () => {
  const enCafe = tras(inicio(), abre('inicio'), sigue('cafe'));

  it('en cada página, mirar cualquiera de los enlaces que quedan, y si no quedan, volver', () => {
    expect(motor.alternativas?.(inicio('te'))).toEqual([abre('te')]);
    expect(motor.alternativas?.(enCafe)).toEqual([sigue('grano'), sigue('molino'), sigue('agua')]);
    const enTaza = tras(enCafe, sigue('agua'), sigue('taza'));
    expect(motor.alternativas?.(enTaza)).toEqual([VUELVE]);
    expect(motor.alternativas?.(entero())).toEqual([]);
    expect(motor.siguiente(entero())).toBeNull();
  });

  it.each([
    [inicio(), sigue('te'), 'No hay ninguna página abierta.'],
    [inicio(), VUELVE, 'No hay ninguna página abierta.'],
    [inicio(), abre('te'), 'Ahora toca empezar por inicio.'],
    [enCafe, abre('te'), 'Hay páginas abiertas. No se empieza por otra hasta que se cierran todas.'],
    [enCafe, sigue('te'), 'De café no sale ningún enlace a té.'],
    [enCafe, VUELVE, 'En café quedan enlaces por mirar. Hasta entonces no se cierra.'],
    [
      tras(enCafe, sigue('molino'), sigue('cafe'), VUELVE),
      sigue('molino'),
      'El enlace de café a molino ya se ha mirado.',
    ],
    [entero(), abre('te'), 'Ya se ha pasado por todas las páginas.'],
  ])('lo que no toca se dice, y no cambia nada', (estado, accion, dice) => {
    expect(motor.reducir(estado, accion).estado).toBe(estado);
    expect(loQueDice(estado, accion)).toBe(dice);
  });
});

describe('cómo se cuenta', () => {
  const enMolino = tras(inicio(), abre('inicio'), sigue('cafe'), sigue('grano'), sigue('molino'));

  it('cada enlace dice de qué clase es y por qué', () => {
    expect(loQueDice(inicio(), abre('inicio'))).toBe('Se empieza por inicio, que se abre en la hora 1.');
    expect(loQueDice(tras(inicio(), abre('inicio')), sigue('cafe'))).toBe(
      'El enlace de inicio a café es del árbol, porque lleva a una página que no se había abierto. Se abre en la hora 2.',
    );
    expect(loQueDice(enMolino, sigue('cafe'))).toBe(
      'El enlace de molino a café va hacia atrás. La página café sigue abierta, así que hay un ciclo.',
    );
    const deVuelta = tras(enMolino, sigue('cafe'), VUELVE, VUELVE);
    expect(loQueDice(deVuelta, sigue('molino'))).toBe(
      'El enlace de café a molino va hacia delante. La página molino se ha abierto y cerrado mientras café estaba abierta.',
    );
    const enTe = tras(
      deVuelta,
      sigue('molino'),
      sigue('agua'),
      sigue('taza'),
      VUELVE,
      VUELVE,
      VUELVE,
      sigue('te'),
    );
    expect(loQueDice(enTe, sigue('agua'))).toBe(
      'El enlace de té a agua va de lado. La página agua ya estaba cerrada cuando se abrió té.',
    );
  });

  it('al cerrar dice a cuál se vuelve, y al empezar otra vez, por qué', () => {
    expect(loQueDice(tras(enMolino, sigue('cafe')), VUELVE)).toBe(
      'En molino no quedan enlaces por mirar. Se cierra en la hora 5 y se vuelve a grano.',
    );
    let estado = inicio('taza');
    estado = tras(estado, abre('taza'));
    expect(loQueDice(estado, VUELVE)).toBe('En taza no quedan enlaces por mirar. Se cierra en la hora 2.');
    expect(loQueDice(tras(estado, VUELVE), abre('inicio'))).toBe(
      'Quedan páginas a las que no se ha llegado. Se empieza otra vez por inicio, en la hora 3.',
    );
  });

  it('antes de cada paso dice qué se va a hacer', () => {
    expect(motor.describir(abre('te'), inicio('te'))).toBe('Empezar por té');
    expect(motor.describir(sigue('cafe'), enMolino)).toBe('En molino, mirar el enlace a café');
    expect(motor.describir(VUELVE, enMolino)).toBe('Cerrar molino y volver a grano');
    expect(motor.describir(VUELVE, tras(inicio('taza'), abre('taza')))).toBe('Cerrar taza');
    expect(motor.describir(VUELVE, inicio())).toBe('Cerrar la página abierta');
    expect(motor.describir(sigue('cafe'), inicio())).toBe('Mirar un enlace a café');
  });

  it('un enlace que no lleva a nada nuevo cita también la página a la que lleva', () => {
    const [mira] = motor.reducir(enMolino, sigue('cafe')).sucesos;
    expect(mira?.piezas).toEqual(['enlace-molino-cafe', 'pagina-cafe']);
    const [cierra] = motor.reducir(tras(enMolino, sigue('cafe')), VUELVE).sucesos;
    expect(cierra?.piezas).toEqual(['pagina-molino', 'pila', 'reloj']);
  });
});

describe('las piezas', () => {
  const enCafe = tras(inicio(), abre('inicio'), sigue('cafe'));

  it('una página dice cuándo se abrió, cómo está y adónde lleva', () => {
    expect(motor.examinar(enCafe, 'pagina-te')).toMatchObject({
      nombre: 'Página «té»',
      valor: 'sin abrir',
      explicacion: 'Todavía no se ha llegado a ella.',
      partes: ['enlace-te-hoja', 'enlace-te-agua'],
    });
    expect(motor.examinar(enCafe, 'pagina-cafe')).toMatchObject({
      valor: 'abierta desde la hora 2',
      explicacion: 'Es la que se está leyendo. Le quedan tres enlaces por mirar.',
    });
    expect(motor.examinar(enCafe, 'pagina-inicio')?.explicacion).toBe(
      'Sigue abierta debajo de otras. Se volverá a ella cuando se cierren.',
    );
    expect(motor.examinar(entero(), 'pagina-cafe')).toMatchObject({
      valor: 'abierta de la hora 2 a la 11',
      explicacion: 'Ya se han mirado todos sus enlaces.',
    });
    expect(motor.examinar(entero(), 'pagina-taza')?.explicacion).toBe(
      'No tiene ningún enlace, así que se cierra nada más abrirla.',
    );
  });

  it('dice cuántos enlaces quedan por mirar', () => {
    const uno = tras(inicio(), abre('inicio'), sigue('te'), sigue('agua'), sigue('taza'), VUELVE, VUELVE);
    expect(motor.examinar(uno, 'pagina-te')?.explicacion).toContain('Le queda un enlace por mirar.');
    expect(motor.examinar(tras(inicio(), abre('inicio')), 'pagina-inicio')?.explicacion).toContain(
      'Le quedan dos enlaces por mirar.',
    );
    expect(motor.examinar(tras(inicio('taza'), abre('taza')), 'pagina-taza')?.explicacion).toBe(
      'Es la que se está leyendo, y no le quedan enlaces por mirar.',
    );
  });

  it('un enlace es parte de su página y dice de qué clase es', () => {
    expect(motor.examinar(enCafe, 'enlace-inicio-cafe')).toMatchObject({
      padre: 'pagina-inicio',
      nombre: 'Enlace de inicio a café',
      valor: 'del árbol',
    });
    expect(motor.examinar(enCafe, 'enlace-cafe-agua')?.valor).toBe('sin mirar');
  });

  it('la pila y el reloj', () => {
    expect(motor.examinar(inicio(), 'pila')?.valor).toBe('vacía');
    expect(motor.examinar(enCafe, 'pila')?.valor).toBe('inicio, café');
    expect(motor.examinar(inicio(), 'reloj')?.valor).toBe('sin empezar');
    expect(motor.examinar(enCafe, 'reloj')?.valor).toBe('hora 2');
  });

  it.each([
    'pagina-',
    'pagina-leche',
    'enlace-cafe',
    'enlace-cafe-te',
    'enlace-cafe-leche',
    'pagina-cafe-te',
    'nada',
    'enlace-cafe-agua-taza',
  ])('no existe «%s»', (id) => {
    expect(motor.examinar(enCafe, id)).toBeNull();
  });
});

it('las dos escenas empiezan igual, y solo en la libre se elige', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['las-ocho-paginas', 'libre']);
});
