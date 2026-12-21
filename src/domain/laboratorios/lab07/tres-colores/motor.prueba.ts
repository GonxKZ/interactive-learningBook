import { describe, expect, it } from 'vitest';
import { motorDeTresColores as motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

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

  it('cada paso del recolector concurrente cuesta lo que lee, y las pausas solo cubren lo que para al programa', () => {
    const final = hastaElFinal(aplicar(motor.iniciar(baile('borrado')), ESCONDER));
    expect(final.pausas[0]).toEqual({ desde: 0, hasta: 2 });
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
