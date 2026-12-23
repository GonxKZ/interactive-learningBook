import { describe, expect, it } from 'vitest';
import { combinaciones, LIMITES } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { motor } from './motor.ts';
import { recorridos, resolver } from './recorridos.ts';

const configuracion: Configuracion = {
  semilla: 1,
  cuantas: 4,
  reparto: 'parecidas',
  bytesDeDibujo: 16,
  consulta: ['posicion', 'velocidad'],
  grupo: false,
  bitsDeGeneracion: 12,
  guion: [],
};
const de = (cambios: Partial<Configuracion> = {}): Estado => motor.iniciar({ ...configuracion, ...cambios });
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const tipos = (estado: Estado, accion: Accion) =>
  motor.reducir(estado, accion).sucesos.map(({ tipo }) => tipo);
const cumple = (estado: Estado) => motor.invariantes.map(({ seCumple }) => seCumple(estado));

const envenenada = (estado: Estado): number => estado.dispersos.conjuntos.veneno.densa[0] ?? -1;
const sana = (estado: Estado): number =>
  estado.dispersos.conjuntos.posicion.densa.find((indice) => indice !== envenenada(estado)) ?? -1;

describe('empezar', () => {
  it('con las entidades que se piden, y siempre las mismas', () => {
    const estado = de({ cuantas: 12, reparto: 'juego' });
    expect(estado.entidades.vivas).toBe(12);
    expect(estado.gasto.tablas.bytes).toBe(0);
    expect(de({ cuantas: 12, reparto: 'juego' })).toEqual(estado);
    expect(de({ cuantas: 12, reparto: 'juego', semilla: 2 })).not.toEqual(estado);
    expect(cumple(estado)).toEqual(motor.invariantes.map(() => true));
  });

  it('cada reparto hace las combinaciones que dice', () => {
    const cuantas = (reparto: Configuracion['reparto']) =>
      new Set(combinaciones({ ...configuracion, reparto, cuantas: 40 }).map((una) => una.join())).size;
    expect(cuantas('juego')).toBe(3);
    expect(cuantas('parecidas')).toBe(2);
    expect(cuantas('mezcladas')).toBe(8);
    const conVeneno = combinaciones({ ...configuracion, cuantas: 40 }).filter((una) =>
      una.includes('veneno'),
    );
    expect(conVeneno).toHaveLength(10);
  });

  it.each([
    [NaN, 1],
    [-3, 1],
    [2.4, 2],
    [1e9, LIMITES.cuantas.maximo],
  ])('con %d entidades pedidas hay %d', (cuantas, vivas) => {
    expect(de({ cuantas }).entidades.vivas).toBe(vivas);
  });

  it('una consulta vacía pide la posición, y un grupo de uno no es un grupo', () => {
    const estado = de({ consulta: [], grupo: true });
    expect(estado.configuracion.consulta).toEqual(['posicion']);
    expect(estado.dispersos.grupo).toBeNull();
    expect(de({ grupo: true }).dispersos.grupo?.cuantas).toBe(4);
  });
});

describe('poner y quitar', () => {
  it('cambia las dos maneras de guardar y cuenta lo que mueve cada una', () => {
    const antes = de();
    const indice = sana(antes);
    const { estado, sucesos } = motor.reducir(antes, { tipo: 'poner', indice, componente: 'veneno' });
    expect(sucesos.map(({ tipo }) => tipo).slice(0, 3)).toEqual(['orden', 'puesto', 'mudanza']);
    expect(estado.gasto.dispersos).toMatchObject({ copias: 0, bytes: 0, lineas: 3 });
    expect(estado.gasto.tablas.bytes).toBeGreaterThanOrEqual(36);
    expect(estado.cambios).toBe(1);
    expect(cumple(estado).every(Boolean)).toBe(true);
    const vuelta = tras(estado, { tipo: 'quitar', indice, componente: 'veneno' });
    expect(vuelta.dispersos.conjuntos.veneno.densa).toEqual([envenenada(antes)]);
    expect(vuelta.gasto.dispersos.bytes).toBe(0);
  });

  it('a quien ya lo tiene, a quien no lo tiene o a quien no existe, no', () => {
    const estado = de();
    const negar = (accion: Accion) => {
      const paso = motor.reducir(estado, accion);
      expect(paso.estado).toBe(estado);
      return paso.sucesos.map((uno) => (uno.tipo === 'no-procede' ? uno.motivo : uno.tipo));
    };
    expect(negar({ tipo: 'poner', indice: envenenada(estado), componente: 'veneno' })).toEqual([
      'ya-lo-tiene',
    ]);
    expect(negar({ tipo: 'quitar', indice: sana(estado), componente: 'veneno' })).toEqual(['no-lo-tiene']);
    expect(negar({ tipo: 'quitar', indice: 99, componente: 'vida' })).toEqual(['no-existe']);
    expect(negar({ tipo: 'destruir', indice: 99 })).toEqual(['no-existe']);
    expect(negar({ tipo: 'apuntar', indice: 99 })).toEqual(['no-existe']);
    expect(negar({ tipo: 'usar', apunte: 0 })).toEqual(['no-existe']);
  });

  it('una combinación nueva crea su tabla, y la consulta se entera', () => {
    const estado = de();
    const indice = sana(estado);
    const { sucesos } = motor.reducir(estado, { tipo: 'quitar', indice, componente: 'vida' });
    expect(sucesos).toContainEqual({
      tipo: 'tabla-nueva',
      tabla: 2,
      componentes: ['posicion', 'velocidad', 'dibujo'],
      encaja: true,
    });
    const otra = motor.reducir(estado, { tipo: 'quitar', indice, componente: 'velocidad' });
    expect(otra.sucesos).toContainEqual(expect.objectContaining({ tipo: 'tabla-nueva', encaja: false }));
  });
});

describe('nacer y morir', () => {
  it('una nueva se guarda en los dos sitios', () => {
    const { estado, sucesos } = motor.reducir(de(), { tipo: 'crear', componentes: ['vida', 'posicion'] });
    expect(sucesos[0]).toEqual({ tipo: 'nace', indice: 4, generacion: 0, reciclada: false });
    expect(estado.tablas.tablas[estado.tablas.registro[4]?.tabla ?? 0]?.componentes).toEqual([
      'posicion',
      'vida',
    ]);
    expect(cumple(estado).every(Boolean)).toBe(true);
  });

  it('al morir no queda nada suyo, y su índice vuelve con otra generación', () => {
    const muerta = motor.reducir(de(), { tipo: 'destruir', indice: 1 });
    expect(muerta.sucesos[0]).toEqual({ tipo: 'muere', indice: 1, generacion: 1 });
    expect(Object.values(muerta.estado.dispersos.conjuntos).every(({ densa }) => !densa.includes(1))).toBe(
      true,
    );
    const nueva = motor.reducir(muerta.estado, { tipo: 'crear', componentes: [] });
    expect(nueva.sucesos[0]).toEqual({ tipo: 'nace', indice: 1, generacion: 1, reciclada: true });
  });

  it('hay un límite de índices', () => {
    let estado = de({ cuantas: 48 });
    while (estado.entidades.vivas < LIMITES.indices)
      estado = tras(estado, { tipo: 'crear', componentes: [] });
    expect(tipos(estado, { tipo: 'crear', componentes: [] })).toEqual(['no-procede']);
  });
});

describe('una ráfaga', () => {
  it('hace los cambios que se piden y los suma', () => {
    const { estado, sucesos } = motor.reducir(de({ cuantas: 20 }), { tipo: 'rafaga', cambios: 50 });
    expect(estado.cambios).toBe(50);
    expect(sucesos).toEqual([
      { tipo: 'rafaga', cambios: 50, dispersos: estado.gasto.dispersos, tablas: estado.gasto.tablas },
    ]);
    expect(cumple(estado).every(Boolean)).toBe(true);
    // Dos ráfagas no eligen a las mismas.
    expect(tras(estado, { tipo: 'rafaga', cambios: 50 }).cambios).toBe(100);
  });

  it('sin nadie a quien cambiarle nada, no hace nada', () => {
    const vacio = tras(de({ cuantas: 1 }), { tipo: 'destruir', indice: 0 });
    expect(motor.reducir(vacio, { tipo: 'rafaga', cambios: 9 }).sucesos[0]).toMatchObject({ cambios: 0 });
  });
});

describe('la consulta', () => {
  const CONSULTAR: Accion = { tipo: 'consultar' };

  it('da una parada en cada manera de guardar hasta acabar las dos', () => {
    let estado = de({ cuantas: 6, reparto: 'juego', guion: [{ tipo: 'consultar' }] });
    const { enDispersos, enTablas, lineas, encontradas } = recorridos(estado);
    const paradas = Math.max(enDispersos.length, enTablas.length);
    const vistos: string[] = [];
    for (let parada = 0; parada < paradas; parada += 1) {
      expect(estado.consulta).toBe(parada === 0 ? null : parada);
      const paso = motor.reducir(estado, { tipo: 'seguir' });
      vistos.push(...paso.sucesos.map(({ tipo }) => tipo));
      estado = paso.estado;
      if (parada + 1 === paradas) {
        expect(paso.sucesos.at(-1)).toEqual({ tipo: 'consulta-acabada', encontradas, ...lineas });
      }
    }
    expect(vistos.filter((tipo) => tipo === 'parada')).toHaveLength(enDispersos.length);
    expect(vistos.filter((tipo) => tipo === 'parada-en-tabla')).toHaveLength(enTablas.length);
    expect(estado).toMatchObject({ consulta: null, hechas: 1 });
    expect(motor.siguiente(estado)).toBeNull();
  });

  it('se deja si alguien cambia algo a la mitad', () => {
    const empezada = tras(de(), CONSULTAR);
    expect(empezada.consulta).toBe(1);
    expect(tras(empezada, { tipo: 'destruir', indice: 0 }).consulta).toBeNull();
  });

  it('en un mundo vacío acaba enseguida', () => {
    const vacio = tras(de({ cuantas: 1 }), { tipo: 'destruir', indice: 0 });
    expect(motor.reducir(vacio, CONSULTAR).sucesos).toEqual([
      { tipo: 'consulta-acabada', encontradas: 0, dispersos: 0, tablas: 0 },
    ]);
  });
});

describe('los apuntes', () => {
  const VIDA: readonly Accion[] = [
    { tipo: 'destruir', indice: 1 },
    { tipo: 'crear', componentes: ['vida'] },
  ];
  const destino = (estado: Estado) => {
    const [apunte] = estado.apuntes;
    if (apunte === undefined) throw new Error('No hay ningún apunte');
    return resolver(estado, apunte);
  };

  it('valen mientras viva su entidad', () => {
    const estado = tras(de(), { tipo: 'apuntar', indice: 1 });
    expect(destino(estado)).toEqual({ destino: 'la-suya', ahora: 0 });
    const usado = motor.reducir(estado, { tipo: 'usar', apunte: 0 });
    expect(usado.estado.ultimoUso).toEqual({ apunte: 0, destino: 'la-suya' });
    expect(usado.sucesos[0]).toMatchObject({ indice: 1, suya: 0, ahora: 0, bits: 12 });
  });

  it('cuando muere, no llevan a nadie, ni aunque nazca otra en su sitio', () => {
    const [matar, nacer] = VIDA;
    if (matar === undefined || nacer === undefined) throw new Error('Faltan acciones');
    const muerta = tras(de(), { tipo: 'apuntar', indice: 1 }, matar);
    expect(destino(muerta)).toEqual({ destino: 'nadie', ahora: null });
    expect(destino(tras(muerta, nacer))).toEqual({ destino: 'nadie', ahora: 1 });
  });

  it('sin generación, llevan a la nueva; con dos bits, a la tercera', () => {
    const sin = tras(de({ bitsDeGeneracion: 0 }), { tipo: 'apuntar', indice: 1 }, ...VIDA);
    expect(destino(sin).destino).toBe('otra');
    expect(cumple(sin)).toEqual([true, true, true, true, true, false]);
    const dos = tras(de({ bitsDeGeneracion: 2 }), { tipo: 'apuntar', indice: 1 }, ...VIDA, ...VIDA);
    expect(destino(dos).destino).toBe('nadie');
    expect(destino(tras(dos, ...VIDA)).destino).toBe('otra');
  });

  it('no caben más de unos cuantos', () => {
    const lleno = tras(
      de(),
      ...Array.from({ length: LIMITES.apuntes }, (): Accion => ({ tipo: 'apuntar', indice: 0 })),
    );
    expect(tipos(lleno, { tipo: 'apuntar', indice: 0 })).toEqual(['no-procede']);
  });
});

describe('el guion', () => {
  it('se cumple en orden, y lo que haga el lector no lo adelanta', () => {
    const estado = de({
      guion: [
        { tipo: 'destruir', indice: 0 },
        { tipo: 'destruir', indice: 1 },
      ],
    });
    const conLector = tras(estado, { tipo: 'destruir', indice: 3 });
    expect(conLector.hechas).toBe(0);
    const acabado = tras(conLector, { tipo: 'seguir' }, { tipo: 'seguir' });
    expect(acabado.entidades.vivas).toBe(1);
    expect(motor.siguiente(acabado)).toBeNull();
    expect(motor.reducir(acabado, { tipo: 'seguir' })).toEqual({
      estado: acabado,
      sucesos: [{ tipo: 'acabado' }],
    });
  });
});

describe('los invariantes notan lo que se estropea', () => {
  const sano = de({ grupo: true });
  const { dispersos, tablas } = sano;
  const { vida, posicion } = dispersos.conjuntos;
  const conVida = (cambio: Partial<typeof vida>): Estado => ({
    ...sano,
    dispersos: { ...dispersos, conjuntos: { ...dispersos.conjuntos, vida: { ...vida, ...cambio } } },
  });

  it.each([
    ['un valor cambiado', conVida({ valores: vida.valores.with(0, -1) }), 0],
    ['el disperso, mal apuntado', conVida({ dispersa: vida.dispersa.with(0, 3) }), 1],
    ['uno de más en el disperso', conVida({ dispersa: [...vida.dispersa, 0] }), 1],
    ['el registro, cruzado', { ...sano, tablas: { ...tablas, registro: tablas.registro.toReversed() } }, 2],
    [
      'el grupo, en otro orden',
      {
        ...sano,
        dispersos: {
          ...dispersos,
          conjuntos: {
            ...dispersos.conjuntos,
            posicion: { ...posicion, densa: posicion.densa.toReversed() },
          },
        },
      },
      3,
    ],
    [
      'el grupo, corto',
      { ...sano, dispersos: { ...dispersos, grupo: { de: ['posicion', 'velocidad'], cuantas: 1 } } },
      3,
    ],
    [
      'la consulta, sin una tabla',
      { ...sano, tablas: { ...tablas, consulta: { ...tablas.consulta, encajan: [0] } } },
      4,
    ],
  ] satisfies readonly (readonly [string, Estado, number])[])('%s', (_, roto, cual) => {
    expect(cumple(sano)).toEqual([true, true, true, true, true, true]);
    expect(cumple(roto)[cual]).toBe(false);
  });

  it('un apunte solo se exige con las generaciones enteras', () => {
    const exigible = (bitsDeGeneracion: Configuracion['bitsDeGeneracion']) =>
      motor.invariantes.at(-1)?.exigible?.(de({ bitsDeGeneracion }));
    expect([exigible(0), exigible(2), exigible(12)]).toEqual([false, false, true]);
  });
});

describe('lo que se cuenta de los conjuntos', () => {
  const agrupada = de({ grupo: true });
  /** Detrás del grupo hay una con velocidad y sin posición, y otra a la que solo le falta la velocidad. */
  const conAspirante = tras(
    agrupada,
    { tipo: 'crear', componentes: ['velocidad'] },
    { tipo: 'crear', componentes: ['posicion', 'vida'] },
  );
  const nuevaPorEntrar: Accion = {
    tipo: 'poner',
    indice: conAspirante.entidades.vivas - 1,
    componente: 'velocidad',
  };

  it('al poner con grupo, primero se escribe al final y después pasa delante', () => {
    const { sucesos } = motor.reducir(conAspirante, nuevaPorEntrar);
    expect(sucesos).toContainEqual({
      ...nuevaPorEntrar,
      tipo: 'puesto',
      lugar: conAspirante.dispersos.conjuntos.velocidad.densa.length,
      entra: true,
    });
    // En las velocidades cambia su sitio con la que no tiene posición. En las posiciones ya iba detrás del grupo.
    expect(sucesos.find(({ tipo }) => tipo === 'en-el-grupo')).toMatchObject({ entra: true, bytes: 16 });
  });

  it('al nacer dentro del grupo, cada línea se cuenta una vez aunque se toque varias', () => {
    const { estado, sucesos } = motor.reducir(agrupada, {
      tipo: 'crear',
      componentes: ['posicion', 'velocidad', 'vida'],
    });
    // Tres arrays por conjunto, y con cinco entidades cada uno cabe en una línea.
    expect(estado.gasto.dispersos.lineas - agrupada.gasto.dispersos.lineas).toBe(9);
    expect(sucesos).toContainEqual({
      tipo: 'en-los-conjuntos',
      orden: 'crear',
      cuantos: 3,
      bytes: 0,
      delGrupo: 0,
    });
  });

  it.each([true, false])('al morir se dice lo que copian los conjuntos, con grupo o sin él (%s)', (grupo) => {
    const antes = de({ grupo });
    const { estado, sucesos } = motor.reducir(antes, { tipo: 'destruir', indice: 0 });
    const bytes = estado.gasto.dispersos.bytes - antes.gasto.dispersos.bytes;
    expect(bytes).toBeGreaterThan(0);
    const dicho = sucesos.find(({ tipo }) => tipo === 'en-los-conjuntos');
    expect(dicho).toMatchObject({ orden: 'destruir', bytes });
    expect(dicho?.tipo === 'en-los-conjuntos' && dicho.delGrupo !== null).toBe(grupo);
  });

  it('de una entidad sin nada, los conjuntos no saben nada', () => {
    expect(tipos(agrupada, { tipo: 'crear', componentes: [] })).toEqual(['nace', 'tabla-nueva', 'mudanza']);
  });
});
