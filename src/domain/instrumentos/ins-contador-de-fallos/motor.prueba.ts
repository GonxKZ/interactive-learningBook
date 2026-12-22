import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Quien } from './motor.ts';

const CUATRO: Configuracion = { paginas: 4, alDividirse: 'compartir', guion: [] };
const nada = motor.iniciar(CUATRO);

const leer = (proceso: Quien, pagina: number): Accion => ({ tipo: 'leer', proceso, pagina });
const escribir = (proceso: Quien, pagina: number): Accion => ({ tipo: 'escribir', proceso, pagina });
const FORK: Accion = { tipo: 'fork' };
const ACABAR: Accion = { tipo: 'acabar' };

const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const contar = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

/** Lo que hay en la tabla, como «3w» o «0-»; un punto si la entrada está vacía. */
const tabla = (estado: Estado, quien: Quien): string =>
  (estado[quien]?.entradas ?? [])
    .map((entrada) => (entrada === null ? '·' : `${String(entrada.marco)}${entrada.escribe ? 'w' : '-'}`))
    .join(' ');

const usos = (estado: Estado): readonly number[] => estado.marcos.map((marco) => marco.usos);
const cuentas = (estado: Estado, quien: Quien) => ({
  fallos: estado[quien]?.fallos,
  copias: estado[quien]?.copias,
});

describe('un proceso solo', () => {
  it('empieza con la tabla vacía, sin hijo y con sitio para dos copias de todo', () => {
    expect(tabla(nada, 'padre')).toBe('· · · ·');
    expect(nada.hijo).toBeNull();
    expect(usos(nada)).toEqual(Array.from({ length: 9 }, () => 0));
  });

  it('al leer una página sin estrenar falla y recibe el marco de ceros, sin permiso', () => {
    const estado = dar(nada, leer('padre', 1));
    expect(tabla(estado, 'padre')).toBe('· 0- · ·');
    expect(usos(estado).slice(0, 3)).toEqual([1, 0, 0]);
    expect(cuentas(estado, 'padre')).toEqual({ fallos: 1, copias: 0 });
    expect(contar(nada, leer('padre', 1))).toEqual([
      'El padre lee la página 1 y su entrada está vacía. Es un fallo de página.',
      'La región se puede leer y nadie ha escrito en esa página. El núcleo pone en la entrada el marco 0, el de los ceros, sin permiso para escribir.',
      'La instrucción se repite y el padre lee un 0 en el marco 0.',
    ]);
  });

  it('leer todas las páginas no gasta ningún marco, y volver a leer no falla', () => {
    const leidas = dar(nada, leer('padre', 0), leer('padre', 1), leer('padre', 2), leer('padre', 3));
    expect(usos(leidas)).toEqual([4, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(motor.examinar(leidas, 'ram')?.valor).toBe('0 marcos ocupados de 8');
    expect(cuentas(dar(leidas, leer('padre', 2)), 'padre').fallos).toBe(4);
    expect(contar(leidas, leer('padre', 2))).toEqual([
      'El padre lee la página 2 sin ningún fallo. En el marco 0 hay un 0.',
    ]);
  });

  it('al escribir en una página sin estrenar recibe un marco propio, con permiso', () => {
    const estado = dar(nada, escribir('padre', 2));
    expect(tabla(estado, 'padre')).toBe('· · 1w ·');
    expect(estado.marcos[1]).toEqual({ usos: 1, valor: 1 });
    expect(cuentas(estado, 'padre')).toEqual({ fallos: 1, copias: 0 });
    expect(contar(nada, escribir('padre', 2))).toEqual([
      'El padre escribe en la página 2 y su entrada está vacía. Es un fallo de página.',
      'La región se puede escribir. El núcleo coge el marco 1, que estaba libre, lo llena de ceros y lo pone en la entrada, con permiso para escribir.',
      'La instrucción se repite y el padre deja un 1 en el marco 1.',
    ]);
  });

  it('escribir después de leer es otro fallo, y deja el marco de ceros', () => {
    const leida = dar(nada, leer('padre', 0));
    const escrita = dar(leida, escribir('padre', 0));
    expect(tabla(escrita, 'padre')).toBe('1w · · ·');
    expect(usos(escrita).slice(0, 2)).toEqual([0, 1]);
    expect(cuentas(escrita, 'padre')).toEqual({ fallos: 2, copias: 0 });
    expect(contar(leida, escribir('padre', 0)).slice(0, 2)).toEqual([
      'El padre escribe en la página 0 y su entrada no lo permite. Es un fallo de página.',
      'La entrada llevaba al marco de ceros, y en ese no escribe nadie. El núcleo coge el marco 1, que estaba libre, lo llena de ceros y lo pone en la entrada, con permiso para escribir.',
    ]);
  });

  it('escribir en una página propia no falla', () => {
    const escrita = dar(nada, escribir('padre', 0));
    expect(cuentas(dar(escrita, escribir('padre', 0)), 'padre').fallos).toBe(1);
    expect(contar(escrita, escribir('padre', 0))).toEqual([
      'El padre escribe en la página 0 sin ningún fallo y deja un 1 en el marco 1.',
    ]);
  });
});

describe('fork que promete la copia', () => {
  const escrita = dar(nada, escribir('padre', 0), escribir('padre', 1), leer('padre', 2));
  const dividido = dar(escrita, FORK);

  it('da al hijo los mismos marcos y quita a los dos el permiso de escribir', () => {
    expect(tabla(dividido, 'padre')).toBe('1- 2- 0- ·');
    expect(tabla(dividido, 'hijo')).toBe('1- 2- 0- ·');
    expect(usos(dividido).slice(0, 4)).toEqual([2, 2, 2, 0]);
    expect(cuentas(dividido, 'padre')).toEqual({ fallos: 3, copias: 0 });
    expect(cuentas(dividido, 'hijo')).toEqual({ fallos: 0, copias: 0 });
    expect(contar(escrita, FORK)).toEqual([
      'El hijo recibe una tabla igual que la del padre, con los mismos marcos. Las 2 entradas que dejaban escribir pierden el permiso en las dos tablas, y no se copia ningún dato.',
    ]);
  });

  it('dice en singular que se pierde un permiso, y que no hay ninguno que quitar', () => {
    expect(contar(dar(nada, escribir('padre', 0)), FORK)[0]).toContain(
      'La única entrada que dejaba escribir pierde el permiso',
    );
    expect(contar(nada, FORK)[0]).toContain('No había ninguna entrada que dejara escribir');
  });

  it('el hijo lee lo del padre sin fallar', () => {
    expect(contar(dividido, leer('hijo', 0))).toEqual([
      'El hijo lee la página 0 sin ningún fallo. En el marco 1 hay un 1.',
    ]);
  });

  it('el primero que escribe se lleva una copia y el otro se queda con el original', () => {
    const copiado = dar(dividido, escribir('hijo', 0));
    expect(tabla(copiado, 'padre')).toBe('1- 2- 0- ·');
    expect(tabla(copiado, 'hijo')).toBe('3w 2- 0- ·');
    expect(copiado.marcos[1]).toEqual({ usos: 1, valor: 1 });
    expect(copiado.marcos[3]).toEqual({ usos: 1, valor: 2 });
    expect(cuentas(copiado, 'hijo')).toEqual({ fallos: 1, copias: 1 });
    expect(contar(dividido, escribir('hijo', 0))).toEqual([
      'El hijo escribe en la página 0 y su entrada no lo permite. Es un fallo de página.',
      'La región sí se puede escribir, y el marco 1 lo usan los dos. El núcleo lo copia entero en el marco 3 y se lo pone al que escribe, con permiso.',
      'La instrucción se repite y el hijo deja un 2 en el marco 3.',
    ]);
  });

  it('el segundo falla también, pero solo hay que devolverle el permiso', () => {
    const copiado = dar(dividido, escribir('hijo', 0));
    const devuelto = dar(copiado, escribir('padre', 0));
    expect(tabla(devuelto, 'padre')).toBe('1w 2- 0- ·');
    expect(usos(devuelto)).toEqual(usos(copiado));
    expect(cuentas(devuelto, 'padre')).toEqual({ fallos: 4, copias: 0 });
    expect(contar(copiado, escribir('padre', 0))[1]).toBe(
      'La región sí se puede escribir, y el marco 1 ya no lo usa nadie más. No hay nada que copiar, y el núcleo le devuelve el permiso.',
    );
  });

  it('las páginas de ceros no se copian, aunque las usen los dos', () => {
    const estado = dar(dividido, escribir('hijo', 2));
    expect(tabla(estado, 'hijo')).toBe('1- 2- 3w ·');
    expect(cuentas(estado, 'hijo')).toEqual({ fallos: 1, copias: 0 });
    expect(usos(estado)[0]).toBe(1);
  });
});

describe('fork que copia todo en el momento', () => {
  const escrita = dar(
    motor.iniciar({ ...CUATRO, alDividirse: 'copiar-todo' }),
    escribir('padre', 0),
    escribir('padre', 1),
    leer('padre', 2),
  );
  const dividido = dar(escrita, FORK);

  it('gasta un marco por página escrita y nadie pierde el permiso', () => {
    expect(tabla(dividido, 'padre')).toBe('1w 2w 0- ·');
    expect(tabla(dividido, 'hijo')).toBe('3w 4w 0- ·');
    expect(usos(dividido).slice(0, 5)).toEqual([2, 1, 1, 1, 1]);
    expect(dividido.marcos[3]?.valor).toBe(1);
    expect(cuentas(dividido, 'padre')).toEqual({ fallos: 3, copias: 2 });
    expect(contar(escrita, FORK)).toEqual([
      'El núcleo copia las 2 páginas en las que había escrito el padre antes de volver de `fork`. El hijo recibe una tabla con sus propios marcos.',
    ]);
  });

  it('después ya nadie falla', () => {
    const despues = dar(dividido, escribir('padre', 0), escribir('hijo', 1));
    expect(cuentas(despues, 'padre').fallos).toBe(3);
    expect(cuentas(despues, 'hijo').fallos).toBe(0);
  });

  it('dice en singular que copia una, y que no hay ninguna', () => {
    const entero = motor.iniciar({ ...CUATRO, alDividirse: 'copiar-todo' });
    expect(contar(dar(entero, escribir('padre', 0)), FORK)[0]).toContain('El núcleo copia la única página');
    expect(contar(entero, FORK)[0]).toContain('El padre no había escrito en ninguna página');
  });
});

describe('cuando el hijo acaba', () => {
  const copiado = dar(nada, escribir('padre', 0), escribir('padre', 1), FORK, escribir('hijo', 0));
  const solo = dar(copiado, ACABAR);

  it('suelta sus marcos, y los que compartía se quedan con el padre', () => {
    expect(tabla(solo, 'hijo')).toBe('· · · ·');
    expect(solo.hijo?.vivo).toBe(false);
    expect(usos(solo).slice(0, 4)).toEqual([0, 1, 1, 0]);
    expect(tabla(solo, 'padre')).toBe('1- 2- · ·');
    expect(contar(copiado, ACABAR)).toEqual([
      'El hijo acaba y suelta sus páginas. Queda libre 1 marco. Nadie toca la tabla del padre, que sigue sin permiso donde lo había perdido.',
    ]);
  });

  it('conserva la cuenta de lo que hizo', () => {
    expect(cuentas(solo, 'hijo')).toEqual({ fallos: 1, copias: 1 });
  });

  it('el padre todavía falla al escribir, y no copia', () => {
    const despues = dar(solo, escribir('padre', 0), escribir('padre', 1));
    expect(tabla(despues, 'padre')).toBe('1w 2w · ·');
    expect(cuentas(despues, 'padre')).toEqual({ fallos: 4, copias: 0 });
  });

  it('dice cuántos marcos quedan libres', () => {
    const sinTocar = dar(nada, escribir('padre', 0), FORK);
    expect(contar(sinTocar, ACABAR)[0]).toContain('No queda libre ningún marco');
    expect(contar(dar(copiado, escribir('hijo', 1)), ACABAR)[0]).toContain('Quedan libres 2 marcos');
  });

  it('el marco que soltó conserva lo que tenía hasta que se lo dan a otro, y entonces se borra', () => {
    expect(solo.marcos[3]).toEqual({ usos: 0, valor: 2 });
    expect(motor.examinar(solo, 'ram/marco-3')).toMatchObject({ valor: 'libre' });
    expect(motor.examinar(solo, 'ram/marco-3')?.explicacion).toContain('queda un 2 del último que lo usó');
    const otra = dar(solo, escribir('padre', 3));
    expect(tabla(otra, 'padre')).toBe('1- 2- · 3w');
    expect(otra.marcos[3]).toEqual({ usos: 1, valor: 1 });
  });

  it('se puede volver a hacer fork, y el hijo nuevo empieza su cuenta', () => {
    const otro = dar(solo, FORK);
    expect(tabla(otro, 'hijo')).toBe('1- 2- · ·');
    expect(otro.hijo).toMatchObject({ vivo: true, fallos: 0, copias: 0 });
  });
});

describe('lo que no se puede hacer', () => {
  const conHijo = dar(nada, FORK);
  const sinCambios = (estado: Estado, accion: Accion): string => {
    const despues = motor.reducir(estado, accion);
    expect(despues.estado).toBe(estado);
    expect(despues.sucesos).toHaveLength(1);
    return contar(estado, accion).join();
  };

  it('usar un hijo que no existe', () => {
    const frase = 'No hay ningún hijo. El padre tiene que hacer `fork` antes.';
    expect(sinCambios(nada, leer('hijo', 0))).toBe(frase);
    expect(sinCambios(nada, escribir('hijo', 0))).toBe(frase);
    expect(sinCambios(nada, ACABAR)).toBe(frase);
    expect(sinCambios(dar(conHijo, ACABAR), leer('hijo', 0))).toBe(frase);
  });

  it('hacer otro fork con el hijo vivo', () => {
    expect(sinCambios(conHijo, FORK)).toBe('Ya hay un hijo. Aquí solo cabe uno a la vez.');
  });

  it.each([-1, 4, 0.5])('tocar la página %s, que no es de la región', (pagina) => {
    expect(sinCambios(nada, leer('padre', pagina))).toBe(
      `La región tiene 4 páginas, de la 0 a la 3. La ${String(pagina)} no es suya, y con esto un programa de verdad acabaría en \`SIGSEGV\`.`,
    );
  });
});

describe('el guion', () => {
  const guion = [escribir('padre', 0), FORK, escribir('hijo', 0), ACABAR];
  const empieza = motor.iniciar({ ...CUATRO, guion });

  it('se sigue en orden y se acaba', () => {
    let estado = empieza;
    const hechas: Accion[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      hechas.push(accion);
      estado = dar(estado, accion);
    }
    expect(hechas).toEqual(guion);
    expect(estado.guion).toEqual([]);
  });

  it('no cambia si el lector hace otra cosa', () => {
    const desviado = dar(empieza, leer('padre', 3));
    expect(motor.siguiente(desviado)).toEqual(escribir('padre', 0));
    expect(desviado.guion).toEqual(guion);
  });

  it('avanza si el lector hace a mano lo que tocaba', () => {
    expect(dar(empieza, { ...escribir('padre', 0) }).guion).toEqual(guion.slice(1));
  });

  it('se salta lo que ya no se puede hacer', () => {
    const sinHijo = dar(empieza, escribir('padre', 0), FORK, ACABAR);
    expect(motor.siguiente(sinHijo)).toBeNull();
    const conOtroHijo = dar(empieza, FORK, escribir('padre', 0));
    expect(motor.siguiente(conOtroHijo)).toEqual(escribir('hijo', 0));
    expect(dar(conOtroHijo, escribir('hijo', 0)).guion).toEqual([ACABAR]);
  });
});

describe('las piezas', () => {
  const estado = dar(nada, escribir('padre', 0), leer('padre', 1), FORK, escribir('hijo', 0));

  it('son los procesos que ha habido y la RAM', () => {
    expect(motor.piezas(nada)).toEqual(['padre', 'ram']);
    expect(motor.piezas(estado)).toEqual(['padre', 'hijo', 'ram']);
    expect(motor.examinar(nada, 'hijo')).toBeNull();
    expect(motor.examinar(nada, 'hijo/pagina-0')).toBeNull();
    expect(motor.examinar(nada, 'hijo/fallos')).toBeNull();
  });

  it('cada proceso enseña sus páginas y sus dos cuentas', () => {
    expect(motor.examinar(estado, 'hijo')).toMatchObject({
      padre: null,
      nombre: 'El hijo',
      valor: '1 fallo, 1 copia',
      partes: [
        'hijo/pagina-0',
        'hijo/pagina-1',
        'hijo/pagina-2',
        'hijo/pagina-3',
        'hijo/fallos',
        'hijo/copias',
      ],
    });
    expect(motor.examinar(estado, 'padre')).toMatchObject({
      nombre: 'El padre',
      valor: '2 fallos, 0 copias',
    });
    expect(motor.examinar(estado, 'padre/fallos')).toMatchObject({ padre: 'padre', valor: '2' });
    expect(motor.examinar(estado, 'hijo/copias')).toMatchObject({ padre: 'hijo', valor: '1' });
  });

  it('un hijo que ha acabado lo dice', () => {
    expect(motor.examinar(dar(estado, ACABAR), 'hijo')?.valor).toBe('ha acabado, con 1 fallo y 1 copia');
  });

  it('una entrada dice a qué marco lleva y qué permite', () => {
    expect(motor.examinar(estado, 'padre/pagina-0')).toMatchObject({
      padre: 'padre',
      nombre: 'Página 0',
      valor: 'marco 1, solo leer',
      relaciones: [{ tipo: 'apunta', hacia: 'ram/marco-1' }],
    });
    expect(motor.examinar(estado, 'hijo/pagina-0')?.valor).toBe('marco 2, leer y escribir');
    expect(motor.examinar(estado, 'padre/pagina-1')?.valor).toBe('marco 0, solo leer');
    expect(motor.examinar(estado, 'padre/pagina-2')).toMatchObject({ valor: 'vacía', relaciones: [] });
  });

  it('explica por qué una entrada no deja escribir', () => {
    const explicacion = (id: string, en = estado) => motor.examinar(en, id)?.explicacion;
    expect(explicacion('padre/pagina-1')).toContain('marco de ceros');
    expect(explicacion('padre/pagina-0')).toContain('ya no lo usa nadie más');
    expect(explicacion('hijo/pagina-0')).toContain('Puede leer y escribir');
    expect(explicacion('padre/pagina-0', dar(nada, escribir('padre', 0), FORK))).toContain('lo usan los dos');
  });

  it('un marco dice cuántos lo usan y qué guarda', () => {
    expect(motor.examinar(estado, 'ram')).toMatchObject({ padre: null, valor: '2 marcos ocupados de 8' });
    expect(motor.examinar(estado, 'ram')?.partes).toHaveLength(9);
    expect(motor.examinar(dar(nada, escribir('padre', 0)), 'ram')?.valor).toBe('1 marco ocupado de 8');
    expect(motor.examinar(estado, 'ram/marco-1')).toMatchObject({
      padre: 'ram',
      nombre: 'Marco 1',
      valor: 'un 1, en 1 tabla',
    });
    expect(motor.examinar(dar(nada, escribir('padre', 0), FORK), 'ram/marco-1')?.valor).toBe(
      'un 1, en 2 tablas',
    );
    expect(motor.examinar(estado, 'ram/marco-0')).toMatchObject({
      nombre: 'Marco 0, el de los ceros',
      valor: 'ceros, en 2 entradas',
    });
    expect(motor.examinar(dar(nada, leer('padre', 0)), 'ram/marco-0')?.valor).toBe('ceros, en 1 entrada');
    expect(motor.examinar(estado, 'ram/marco-5')).toMatchObject({ valor: 'libre', relaciones: [] });
    expect(motor.examinar(estado, 'ram/marco-5')?.explicacion).not.toContain('del último que lo usó');
  });

  it.each([
    'ram/marco-9',
    'ram/marco-x',
    'padre/pagina-4',
    'padre/pagina',
    'nieto',
    'padre/otra',
    'nada/fallos',
  ])('«%s» no existe', (id) => {
    expect(motor.examinar(estado, id)).toBeNull();
  });
});

describe('lo que se ilumina al contarlo', () => {
  const piezas = (estado: Estado, accion: Accion) =>
    motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).piezas);

  it('al copiar, la entrada, los dos marcos y la cuenta', () => {
    const estado = dar(nada, escribir('padre', 0), FORK);
    expect(piezas(estado, escribir('hijo', 0))).toEqual([
      ['hijo/pagina-0', 'hijo', 'hijo/fallos'],
      ['hijo', 'hijo/pagina-0', 'hijo/copias', 'ram', 'ram/marco-1', 'ram/marco-2'],
      ['hijo/pagina-0', 'ram/marco-2'],
    ]);
  });

  it('al devolver el permiso, solo la entrada', () => {
    const estado = dar(nada, escribir('padre', 0), FORK, ACABAR);
    expect(piezas(estado, escribir('padre', 0))[1]).toEqual(['padre/pagina-0']);
  });

  it('al estrenar, la entrada, el marco nuevo y el de ceros si lo deja', () => {
    expect(piezas(nada, escribir('padre', 1))[1]).toEqual(['padre/pagina-1', 'ram', 'ram/marco-1']);
    expect(piezas(dar(nada, leer('padre', 1)), escribir('padre', 1))[1]).toEqual([
      'padre/pagina-1',
      'ram',
      'ram/marco-1',
      'ram/marco-0',
    ]);
    expect(piezas(nada, leer('padre', 1))[1]).toEqual(['padre/pagina-1', 'ram/marco-0']);
  });
});

describe('cómo se anuncia cada acción', () => {
  it.each([
    [leer('padre', 2), 'El padre lee la página 2'],
    [escribir('hijo', 0), 'El hijo escribe en la página 0'],
    [FORK, 'El padre hace `fork`'],
    [ACABAR, 'El hijo acaba'],
  ])('%j', (accion, frase) => {
    expect(motor.describir(accion, nada)).toBe(frase);
  });
});

describe('los invariantes', () => {
  const sano = dar(nada, escribir('padre', 0), leer('padre', 1), FORK);
  const seCumplen = (estado: Estado) => motor.invariantes.map(({ seCumple }) => seCumple(estado));
  const conMarco = (lugar: number, cambio: object): Estado => ({
    ...sano,
    marcos: sano.marcos.map((marco, sitio) => (sitio === lugar ? { ...marco, ...cambio } : marco)),
  });

  it('se cumplen en un estado corriente', () => {
    expect(seCumplen(sano)).toEqual([true, true, true]);
  });

  it('notan una cuenta de usos equivocada', () => {
    expect(seCumplen(conMarco(3, { usos: 1 }))).toEqual([false, true, true]);
  });

  it('notan un permiso de escribir en un marco compartido', () => {
    const entradas = sano.padre.entradas.map(
      (entrada) => entrada && { ...entrada, escribe: entrada.marco > 0 },
    );
    expect(seCumplen({ ...sano, padre: { ...sano.padre, entradas } })).toEqual([true, false, true]);
  });

  it('notan que alguien ha escrito en el marco de ceros', () => {
    expect(seCumplen(conMarco(0, { valor: 1 }))).toEqual([true, true, false]);
  });
});
