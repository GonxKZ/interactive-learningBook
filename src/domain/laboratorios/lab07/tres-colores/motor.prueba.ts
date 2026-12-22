import { describe, expect, it } from 'vitest';
import { escenas, ordenes } from './escenas.ts';
import { alcanzables } from './monton.ts';
import { motorDeTresColores as motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Instruccion, Suceso } from './tipos.ts';

const PROGRAMA = { tipo: 'avanzar', quien: 'programa' } as const;
const RECOLECTOR = { tipo: 'avanzar', quien: 'recolector' } as const;

function aplicar(estado: Estado, acciones: readonly Accion[]): Estado {
  return acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
}

/** Lo que ocurre si nadie interviene, hasta que no queda nada por hacer. */
function hastaElFinal(estado: Estado): Estado {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    actual = motor.reducir(actual, accion).estado;
  }
  return actual;
}

const objeto = (estado: Estado, id: string) => estado.objetos.find((uno) => uno.id === id);
const liberados = (estado: Estado) => estado.liberados.map(({ id }) => id).sort();
const invariante = (nombre: string) => {
  const encontrado = motor.invariantes.find((uno) => uno.nombre === nombre);
  if (encontrado === undefined) throw new Error(`No hay invariante «${nombre}»`);
  return encontrado;
};
const NINGUNO_SE_PIERDE = 'ningún objeto alcanzable se libera';

/**
 * El baile de EWD520: `c` siempre está al alcance, unas veces desde `a`, otras desde `b`, y el
 * recolector mira cada objeto justo cuando no apunta a `c`.
 */
const baile = (barrera: Configuracion['barrera']): Configuracion => ({
  celdas: 16,
  algoritmo: 'marcar-y-barrer',
  modo: 'concurrente',
  barrera,
  objetos: [
    { id: 'a', tamano: 3, campos: ['c', null] },
    { id: 'b', tamano: 3, campos: [null, null] },
    { id: 'c', tamano: 2, campos: [null] },
  ],
  raices: [
    { nombre: 'x', tipo: 'pila', objeto: 'a' },
    { nombre: 'y', tipo: 'pila', objeto: 'b' },
  ],
  programa: [
    { tipo: 'enlazar', objeto: 'b', campo: 0, hacia: 'c' },
    { tipo: 'enlazar', objeto: 'a', campo: 0, hacia: null },
    { tipo: 'enlazar', objeto: 'a', campo: 0, hacia: 'c' },
    { tipo: 'enlazar', objeto: 'b', campo: 0, hacia: null },
    { tipo: 'usar', objeto: 'c' },
  ],
});

/** Empieza el ciclo, el programa mueve `c` a `b`, se mira `a`, `c` vuelve a `a` y se mira `b`. */
const ESCONDER = [RECOLECTOR, PROGRAMA, PROGRAMA, RECOLECTOR, PROGRAMA, PROGRAMA, RECOLECTOR] as const;

describe('el motor de los tres colores', () => {
  it('coloca los objetos seguidos, en blanco, y resuelve punteros y raíces a direcciones', () => {
    const estado = motor.iniciar(baile('ninguna'));
    expect(estado.objetos.map(({ id, dir, color }) => [id, dir, color])).toEqual([
      ['a', 0, 'blanco'],
      ['b', 3, 'blanco'],
      ['c', 6, 'blanco'],
    ]);
    expect(objeto(estado, 'a')?.campos).toEqual([6, null]);
    expect(estado.raices.map(({ dir }) => dir)).toEqual([0, 3]);
    expect(estado.recolector.fase).toBe('reposo');
  });

  it('sin barrera, el programa le esconde un objeto vivo al recolector y este lo libera', () => {
    const escondido = aplicar(motor.iniciar(baile('ninguna')), ESCONDER);
    expect(objeto(escondido, 'a')?.color).toBe('negro');
    expect(objeto(escondido, 'c')?.color).toBe('blanco');

    const final = hastaElFinal(escondido);
    expect(final.liberados).toEqual([{ id: 'c', dir: 6, tamano: 2, ciclo: 1, enUso: true }]);
    expect(final.programa.fallo).toEqual({ tipo: 'memoria-liberada', objeto: 'c' });
    expect(invariante(NINGUNO_SE_PIERDE).seCumple(final)).toBe(false);
    expect(invariante(NINGUNO_SE_PIERDE).exigible?.(final)).toBe(false);
  });

  it('con la barrera de borrado, la misma intercalación no pierde nada', () => {
    const final = hastaElFinal(aplicar(motor.iniciar(baile('borrado')), ESCONDER));
    expect(final.liberados).toEqual([]);
    expect(final.programa.fallo).toBeNull();
    expect(final.programa.siguiente).toBe(5);
  });

  it('la barrera de borrado pinta de gris lo que apuntaba el puntero que se pisa', () => {
    const { estado, sucesos } = motor.reducir(
      aplicar(motor.iniciar(baile('borrado')), [RECOLECTOR, PROGRAMA]),
      PROGRAMA,
    );
    expect(objeto(estado, 'c')?.color).toBe('gris');
    expect(estado.recolector.grises).toEqual(['a', 'b', 'c']);
    expect(sucesos).toContainEqual({ tipo: 'barrera', barrera: 'borrado', objeto: 'c' });
  });

  it('con la barrera de inserción, la misma intercalación tampoco pierde nada', () => {
    const final = hastaElFinal(aplicar(motor.iniciar(baile('insercion')), ESCONDER));
    expect(final.liberados).toEqual([]);
    expect(final.programa.fallo).toBeNull();
  });

  it('la barrera de inserción pinta de gris el objeto al que apunta el puntero nuevo', () => {
    const antes = aplicar(motor.iniciar(baile('insercion')), [RECOLECTOR]);
    const { estado, sucesos } = motor.reducir(antes, PROGRAMA);
    expect(objeto(estado, 'c')?.color).toBe('gris');
    expect(estado.recolector.grises).toEqual(['a', 'b', 'c']);
    expect(sucesos).toContainEqual({ tipo: 'barrera', barrera: 'insercion', objeto: 'c' });
  });

  it('el piloto sigue los turnos de la configuración y después deja acabar al recolector', () => {
    let estado = motor.iniciar({ ...baile('ninguna'), turnos: [...ESCONDER.map(({ quien }) => quien)] });
    const elegidos: string[] = [];
    for (let paso = 0; paso < ESCONDER.length + 1; paso += 1) {
      const accion = motor.siguiente(estado);
      if (accion?.tipo !== 'avanzar') throw new Error('El piloto no avanza');
      elegidos.push(accion.quien);
      estado = motor.reducir(estado, accion).estado;
    }
    expect(elegidos).toEqual([...ESCONDER.map(({ quien }) => quien), 'recolector']);
  });

  it('cuando pueden avanzar los dos, las alternativas ofrecen los dos', () => {
    const estado = motor.iniciar(baile('borrado'));
    expect(motor.alternativas?.(estado)).toEqual([PROGRAMA, RECOLECTOR]);
    expect(motor.siguiente(estado)).toEqual(PROGRAMA);
  });

  it('cada paso del recolector concurrente cuesta lo que lee y lo que escribe, y las pausas solo cubren lo que para al programa', () => {
    const final = hastaElFinal(aplicar(motor.iniciar(baile('borrado')), ESCONDER));
    // Leer dos raíces, mirar el color de sus dos objetos y pintarlos.
    expect(final.pausas[0]).toEqual({ desde: 0, hasta: 6 });
    expect(final.pausas).toHaveLength(2);
    expect(final.pausaDesde).toBeNull();
  });
});

/** Un montón con un ciclo de basura que ninguna raíz alcanza. */
const conCiclo: Configuracion = {
  celdas: 16,
  algoritmo: 'marcar-y-barrer',
  modo: 'parado',
  barrera: 'ninguna',
  objetos: [
    { id: 'a', tamano: 2, campos: ['b'] },
    { id: 'd', tamano: 2, campos: ['e'] },
    { id: 'b', tamano: 2, campos: [null] },
    { id: 'e', tamano: 2, campos: ['d'] },
  ],
  raices: [{ nombre: 'x', tipo: 'estatica', objeto: 'a' }],
  programa: [{ tipo: 'recolectar' }],
};

describe('marcar y barrer con el programa parado', () => {
  it('libera el ciclo al que no llega ninguna raíz y devuelve a blanco lo que sobrevive', () => {
    const final = hastaElFinal(motor.iniciar(conCiclo));
    expect(liberados(final)).toEqual(['d', 'e']);
    expect(final.objetos.map(({ id, color }) => [id, color])).toEqual([
      ['a', 'blanco'],
      ['b', 'blanco'],
    ]);
    expect(final.recolector.ciclos).toBe(1);
  });

  it('mientras recolecta, el programa no puede dar un paso', () => {
    const programa = [{ tipo: 'apuntar', raiz: 'x', hacia: null }] as const;
    const recolectando = aplicar(motor.iniciar({ ...conCiclo, programa }), [
      { tipo: 'instruccion', instruccion: { tipo: 'recolectar' } },
      RECOLECTOR,
    ]);
    expect(motor.alternativas?.(recolectando)).toEqual([RECOLECTOR]);
    const { estado, sucesos } = motor.reducir(recolectando, {
      tipo: 'instruccion',
      instruccion: { tipo: 'apuntar', raiz: 'x', hacia: null },
    });
    expect(estado).toBe(recolectando);
    expect(sucesos).toEqual([{ tipo: 'no-procede', motivo: { tipo: 'programa-parado' } }]);
  });
});

/** Objetos de cuatro celdas, vivos y muertos alternados: al barrer quedan huecos de cuatro. */
const alternos = (algoritmo: Configuracion['algoritmo']): Configuracion => ({
  celdas: 16,
  algoritmo,
  modo: 'parado',
  barrera: 'ninguna',
  objetos: [
    { id: 'a', tamano: 4, campos: [] },
    { id: 'f', tamano: 4, campos: [] },
    { id: 'b', tamano: 4, campos: [] },
    { id: 'g', tamano: 4, campos: [] },
  ],
  raices: [
    { nombre: 'x', tipo: 'pila', objeto: 'a' },
    { nombre: 'y', tipo: 'pila', objeto: 'b' },
    { nombre: 'z', tipo: 'pila', objeto: null },
  ],
  programa: [{ tipo: 'crear', raiz: 'z', tamano: 8, campos: 0, id: 'h' }],
});

describe('huecos y compactación', () => {
  it('al barrer quedan ocho celdas libres en dos huecos, y un objeto de ocho no cabe', () => {
    const final = hastaElFinal(motor.iniciar(alternos('marcar-y-barrer')));
    expect(liberados(final)).toEqual(['f', 'g']);
    expect(final.programa.fallo).toEqual({ tipo: 'sin-memoria', tamano: 8 });
    expect(objeto(final, 'h')).toBeUndefined();
  });

  it('al compactar, los vivos se juntan abajo en su orden y el objeto de ocho cabe', () => {
    const final = hastaElFinal(motor.iniciar(alternos('marcar-y-compactar')));
    expect(final.objetos.map(({ id, dir }) => [id, dir])).toEqual([
      ['a', 0],
      ['b', 4],
      ['h', 8],
    ]);
    expect(final.raices.map(({ dir }) => dir)).toEqual([0, 4, 8]);
    expect(final.programa.fallo).toBeNull();
  });
});

/** `a` apunta a `b` y a `c`; `c` vuelve a `a`; `b` lleva a `d`; `g` es basura entre medias. */
const paraCopiar: Configuracion = {
  celdas: 32,
  algoritmo: 'copiar',
  modo: 'parado',
  barrera: 'ninguna',
  objetos: [
    { id: 'a', tamano: 3, campos: ['b', 'c'] },
    { id: 'g', tamano: 2, campos: [null] },
    { id: 'b', tamano: 2, campos: ['d'] },
    { id: 'c', tamano: 2, campos: ['a'] },
    { id: 'd', tamano: 1, campos: [] },
  ],
  raices: [{ nombre: 'x', tipo: 'registro', objeto: 'a' }],
  programa: [{ tipo: 'recolectar' }],
};

describe('la copia de Cheney', () => {
  it('copia lo vivo a la otra mitad por anchura y corrige cada puntero', () => {
    const final = hastaElFinal(motor.iniciar(paraCopiar));
    expect(final.objetos.map(({ id, dir }) => [id, dir])).toEqual([
      ['a', 16],
      ['b', 19],
      ['c', 21],
      ['d', 23],
    ]);
    expect(objeto(final, 'c')?.campos).toEqual([16]);
    expect(objeto(final, 'a')?.campos).toEqual([19, 21]);
    expect(final.enLaMitadBaja).toBe(false);
    expect(liberados(final)).toEqual(['g']);
    expect(final.reenvios).toEqual([]);
  });

  it('deja un reenvío donde estaba cada copia y avanza los dos punteros', () => {
    const tras = aplicar(motor.iniciar(paraCopiar), [PROGRAMA, RECOLECTOR, RECOLECTOR]);
    expect(tras.reenvios).toEqual([{ id: 'a', dir: 0, tamano: 3, hacia: 16 }]);
    expect(tras.recolector.libre).toBe(19);
    expect(tras.recolector.escaneo).toBe(16);
    expect(objeto(tras, 'a')?.color).toBe('gris');
  });
});

/** Un objeto viejo, `v`, y uno joven, `y`, al que solo apunta `v`. */
const generacional = (barreraDeTarjetas: boolean): Configuracion => ({
  celdas: 32,
  algoritmo: 'generacional',
  modo: 'parado',
  barrera: 'ninguna',
  generaciones: { eden: 8, superviviente: 4, umbral: 2, tarjeta: 4, barreraDeTarjetas },
  objetos: [{ id: 'v', tamano: 3, campos: [null, null], vieja: true }],
  raices: [
    { nombre: 'r', tipo: 'estatica', objeto: 'v' },
    { nombre: 't', tipo: 'pila', objeto: null },
  ],
  programa: [
    { tipo: 'crear', raiz: 't', tamano: 2, campos: 1, id: 'y' },
    { tipo: 'enlazar', objeto: 'v', campo: 0, hacia: 'y' },
    { tipo: 'apuntar', raiz: 't', hacia: null },
    { tipo: 'recolectar' },
    { tipo: 'recolectar' },
  ],
});

/** Avanza hasta que el programa haya dado `pasos` pasos y el recolector esté quieto. */
function hastaLaInstruccion(estado: Estado, pasos: number): Estado {
  let actual = estado;
  while (
    actual.programa.siguiente < pasos ||
    actual.recolector.fase !== 'reposo' ||
    actual.recolector.pedida
  ) {
    const accion = motor.siguiente(actual);
    if (accion === null) break;
    actual = motor.reducir(actual, accion).estado;
  }
  return actual;
}

describe('las generaciones y la tabla de tarjetas', () => {
  it('la barrera de tarjetas ensucia la tarjeta del campo que se escribe en un objeto viejo', () => {
    const { estado, sucesos } = motor.reducir(
      aplicar(motor.iniciar(generacional(true)), [PROGRAMA]),
      PROGRAMA,
    );
    expect(estado.tarjetas).toEqual([true, false, false, false]);
    expect(sucesos).toContainEqual({ tipo: 'tarjeta-sucia', tarjeta: 0, objeto: 'v', yaLoEstaba: false });
  });

  it('una recolección joven salva lo que cuelga de una tarjeta sucia y lo lleva a un superviviente', () => {
    const tras = hastaLaInstruccion(motor.iniciar(generacional(true)), 4);
    expect(objeto(tras, 'y')).toMatchObject({ dir: 12, edad: 1 });
    expect(objeto(tras, 'v')?.campos).toEqual([12, null]);
    expect(tras.tarjetas[0]).toBe(true);
    expect(tras.liberados).toEqual([]);
  });

  it('al llegar a la edad del umbral, el objeto pasa a la generación vieja', () => {
    const final = hastaElFinal(motor.iniciar(generacional(true)));
    expect(objeto(final, 'y')).toMatchObject({ dir: 19, edad: 2 });
    expect(final.tarjetas).toEqual([false, false, false, false]);
  });

  it('sin la barrera de tarjetas, la recolección joven libera un objeto que sigue al alcance', () => {
    const tras = hastaLaInstruccion(motor.iniciar(generacional(false)), 4);
    expect(tras.liberados).toEqual([{ id: 'y', dir: 0, tamano: 2, ciclo: 1, enUso: true }]);
    expect(invariante(NINGUNO_SE_PIERDE).seCumple(tras)).toBe(false);
  });
});

const escena = (id: string) => {
  const encontrada = escenas.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
};
const escribir = (instruccion: Instruccion): Accion => ({ tipo: 'instruccion', instruccion });
const enlazar = (nombre: string, campo: number, hacia: string | null): Accion =>
  escribir({ tipo: 'enlazar', objeto: nombre, campo, hacia });
const apuntar = (raiz: string, hacia: string | null): Accion => escribir({ tipo: 'apuntar', raiz, hacia });
const contado = (sucesos: readonly Suceso[]): string =>
  sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');

/** `esconder-un-objeto` con `a` ya mirado: es negro, y `b` y `c` esperan en gris. */
const conANegro = (): Estado => {
  const { configuracion, preparacion = [] } = escena('esconder-un-objeto');
  return aplicar(motor.iniciar(configuracion), [...preparacion, RECOLECTOR]);
};

describe('esconder un objeto sin barrera', () => {
  it('se cuenta al borrar el campo por el que el recolector iba a llegar', () => {
    const antes = aplicar(conANegro(), [enlazar('a', 0, 'd')]);
    const { sucesos } = motor.reducir(antes, enlazar('c', 0, null));
    expect(sucesos).toContainEqual({ tipo: 'esconde', objetos: ['d', 'e'] });
    expect(contado(sucesos)).toContain('Si no guarda otro puntero');
  });

  it.each([
    ['guardarlo en una variable', apuntar('y', 'd')],
    ['guardarlo en un objeto que falta por mirar', enlazar('c', 1, 'd')],
  ])('después del aviso todavía se salva: basta con %s', (_, salvar) => {
    const escondido = aplicar(conANegro(), [enlazar('a', 0, 'd'), enlazar('c', 0, null)]);
    expect(motor.examinar(escondido, 'objeto-d')?.explicacion).toContain('Si nadie guarda otro puntero');
    const final = hastaElFinal(aplicar(escondido, [salvar]));
    expect(liberados(final)).not.toContain('d');
    expect(liberados(final)).not.toContain('e');
  });

  it('cuando ya se ha cerrado el marcado no hay remedio, y la pieza lo dice', () => {
    let estado = aplicar(conANegro(), [enlazar('a', 0, 'd'), enlazar('c', 0, null)]);
    while (estado.recolector.fase !== 'barrido') ({ estado } = motor.reducir(estado, RECOLECTOR));
    expect(motor.examinar(estado, 'objeto-d')?.explicacion).toContain('ya no lo va a encontrar');
    expect(liberados(hastaElFinal(estado))).toEqual(['d', 'e']);
  });

  /** El programa coge `d` con `y`, lo cuelga de un objeto negro y borra el camino viejo: solo queda `y`. */
  const soloPorY = (): Estado =>
    aplicar(conANegro(), [apuntar('y', 'd'), enlazar('a', 0, 'd'), enlazar('c', 0, null)]);

  it.each([
    ['soltar la variable', apuntar('y', null)],
    ['crear otro objeto en ella', escribir({ tipo: 'crear', raiz: 'y', tamano: 1, campos: 0, id: 'z' })],
  ])('también se cuenta al %s', (_, soltarla) => {
    const antes = soloPorY();
    const { estado, sucesos } = motor.reducir(antes, soltarla);
    expect(sucesos.at(-1)).toEqual({ tipo: 'esconde', objetos: ['d', 'e'] });
    expect(liberados(hastaElFinal(estado))).toEqual(expect.arrayContaining(['d', 'e']));
  });

  it('con barrera, hacer lo mismo no esconde nada', () => {
    const { configuracion, preparacion = [] } = escena('esconder-un-objeto');
    const estado = aplicar(motor.iniciar({ ...configuracion, barrera: 'insercion' }), [
      ...preparacion,
      RECOLECTOR,
      apuntar('y', 'd'),
      enlazar('a', 0, 'd'),
      enlazar('c', 0, null),
    ]);
    const { sucesos } = motor.reducir(estado, apuntar('y', null));
    expect(sucesos).toEqual([{ tipo: 'apunta', raiz: 'y', hacia: null }]);
  });
});

describe('lo que se dice de lo que pasa', () => {
  it('que no queden blancos no quiere decir que no haya basura', () => {
    let estado = motor.iniciar(escena('insercion-o-borrado').configuracion);
    let sucesos: readonly Suceso[] = [];
    while (!sucesos.some(({ tipo }) => tipo === 'fin-del-marcado')) {
      const accion = motor.siguiente(estado);
      if (accion === null) throw new Error('No se ha acabado de marcar');
      ({ estado, sucesos } = motor.reducir(estado, accion));
    }
    expect(sucesos).toContainEqual({ tipo: 'fin-del-marcado', blancos: [], enUso: [] });
    const vivos = alcanzables(estado);
    expect(estado.objetos.filter(({ id }) => !vivos.has(id)).map(({ id }) => id)).toEqual(['c', 'd']);
    expect(contado(sucesos)).toContain('este ciclo no va a liberar nada');
  });

  it('al leer un objeto que se ha mudado se dice en qué celda está ahora', () => {
    const leido = (pasos: number) => {
      const antes = hastaLaInstruccion(motor.iniciar(escena('generaciones-y-cartas').configuracion), pasos);
      return motor.reducir(antes, PROGRAMA).sucesos[0];
    };
    expect(leido(4)).toEqual({ tipo: 'usa', objeto: 'y', dir: 18 });
    expect(leido(6)).toEqual({ tipo: 'usa', objeto: 'y', dir: 28 });
  });

  it('a quien escribe a mano una instrucción que no cabe se le pide que la repita él', () => {
    const lleno: Configuracion = { ...alternos('marcar-y-barrer'), programa: [] };
    const crear: Accion = escribir({ tipo: 'crear', raiz: 'z', tamano: 8, campos: 0 });
    const delLector = motor.reducir(motor.iniciar(lleno), crear).sucesos;
    expect(contado(delLector)).toContain('Cuando acabe, prueba otra vez.');
    const delPrograma = motor.reducir(motor.iniciar(alternos('marcar-y-barrer')), PROGRAMA).sucesos;
    expect(contado(delPrograma)).toContain('para volver a intentarlo cuando acabe');
  });

  it('las raíces y los campos corregidos concuerdan en número', () => {
    const corregidas = (raices: readonly string[], apuntan = true): string =>
      motor.narrar({ tipo: 'corrige-raices', raices, apuntan }).texto;
    expect(corregidas(['x', 'y'])).toBe(
      'El recolector cambia `x` e `y` para que lleven a donde va a estar cada objeto.',
    );
    expect(corregidas(['x'])).toBe('El recolector cambia `x` para que lleve a donde va a estar su objeto.');
    expect(corregidas([])).toBe('Las raíces apuntan a objetos que no se van a mover.');
    expect(corregidas([], false)).toBe('Ninguna raíz apunta a nada: no hay ninguna que corregir.');
    const campos = (...cuales: number[]): string =>
      motor.narrar({ tipo: 'corrige', objeto: 'a', campos: cuales }).texto;
    expect(campos(0)).toBe('El recolector corrige `a.izq` para que lleve al sitio nuevo.');
    expect(campos(0, 1)).toBe('El recolector corrige `a.izq` y `a.der` para que lleven al sitio nuevo.');
  });

  it('si las raíces están vacías, al compactar no dice que apunten a nada', () => {
    const vacias: Configuracion = {
      ...alternos('marcar-y-compactar'),
      raices: [{ nombre: 'x', tipo: 'pila', objeto: null }],
      programa: [{ tipo: 'recolectar' }],
    };
    let estado = motor.iniciar(vacias);
    const sucesos: Suceso[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      const paso = motor.reducir(estado, accion);
      ({ estado } = paso);
      sucesos.push(...paso.sucesos);
    }
    expect(sucesos).toContainEqual({ tipo: 'corrige-raices', raices: [], apuntan: false });
  });

  it('la barrera de la celda escrita lleva el nombre de quien la inventó', () => {
    const estado = motor.iniciar(generacional(true));
    expect(motor.examinar(estado, 'recolector/barrera')?.valor).toBe('De tarjetas (Wilson)');
  });
});

describe('los órdenes posibles', () => {
  it('sin barrera, 3 de 55 pierden el objeto; con la de borrado, ninguno de 56', () => {
    expect(ordenes(escena('marcado-concurrente-sin-barrera').configuracion)).toEqual({ todos: 55, malos: 3 });
    expect(ordenes(escena('barrera-satb').configuracion)).toEqual({ todos: 56, malos: 0 });
  });

  it('al acabar, por qué turno iba el piloto no distingue dos finales', () => {
    const final = hastaElFinal(motor.iniciar(escena('barrera-satb').configuracion));
    expect(final.elecciones).toBe(0);
  });
});

describe('cada celda leída cuenta uno y cada celda escrita, otro', () => {
  /** Dos vivos de tres celdas, `a` y `b`, entre diez muertos, y una sola raíz. */
  const trabajo = (algoritmo: Configuracion['algoritmo']): number => {
    const { configuracion } = escena('copiar-o-barrer');
    return hastaElFinal(motor.iniciar({ ...configuracion, algoritmo })).trabajo.recolector;
  };

  it('copiar: la raíz (2), dos copias (7 cada una), escanearlas (3 cada una) y corregir un campo (1)', () => {
    expect(trabajo('copiar')).toBe(2 + 2 * 7 + 2 * 3 + 1);
  });

  it('barrer: la raíz (1), mirar y pintar dos objetos (2 cada uno), escanearlos (4 cada uno) y doce cabeceras (2)', () => {
    expect(trabajo('marcar-y-barrer')).toBe(1 + 2 * 2 + 2 * 4 + 12 * 2);
  });

  it('una barrera cuesta lo que lee y lo que escribe', () => {
    const coste = (barrera: Configuracion['barrera'], campo: number, hacia: string | null): number => {
      const antes = aplicar(motor.iniciar(baile(barrera)), [RECOLECTOR]);
      const { estado } = motor.reducir(antes, enlazar('a', campo, hacia));
      return estado.trabajo.programa - antes.trabajo.programa;
    };
    // Solo escribir el campo.
    expect(coste('ninguna', 0, null)).toBe(1);
    // Además, lee el puntero viejo, lee el color de `c` y lo pinta.
    expect(coste('borrado', 0, null)).toBe(4);
    // Además, lee el puntero viejo, que no lleva a nada.
    expect(coste('borrado', 1, 'c')).toBe(2);
    // Además, lee el color de `c` y lo pinta. Guardar `null` no obliga a mirar nada.
    expect(coste('insercion', 1, 'c')).toBe(3);
    expect(coste('insercion', 1, null)).toBe(1);
  });
});

describe('lo que hace el lector', () => {
  it('una instrucción que nombra algo que no existe no cambia nada y dice por qué', () => {
    const estado = motor.iniciar(baile('borrado'));
    const { estado: despues, sucesos } = motor.reducir(estado, {
      tipo: 'instruccion',
      instruccion: { tipo: 'usar', objeto: 'q' },
    });
    expect(despues).toBe(estado);
    expect(sucesos).toEqual<Suceso[]>([
      { tipo: 'no-procede', motivo: { tipo: 'nombre-desconocido', nombre: 'q' } },
    ]);
  });

  it('completar hace un ciclo entero de un golpe', () => {
    const final = motor.reducir(motor.iniciar(conCiclo), { tipo: 'completar' }).estado;
    expect(final.recolector).toMatchObject({ fase: 'reposo', ciclos: 1 });
    expect(liberados(final)).toEqual(['d', 'e']);
  });

  it('no deja cambiar la barrera a mitad de un ciclo', () => {
    const recolectando = aplicar(motor.iniciar(baile('borrado')), [RECOLECTOR]);
    const { estado, sucesos } = motor.reducir(recolectando, { tipo: 'cambiar-barrera', barrera: 'ninguna' });
    expect(estado).toBe(recolectando);
    expect(sucesos).toEqual([{ tipo: 'no-procede', motivo: { tipo: 'en-plena-recoleccion' } }]);
  });
});
