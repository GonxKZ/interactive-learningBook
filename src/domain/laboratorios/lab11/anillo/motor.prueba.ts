import { describe, expect, it } from 'vitest';
import { escenariosDeAnillo } from './escenarios.ts';
import {
  cargaDe,
  dentro,
  elMasCargado,
  estaPerdida,
  parteDelCirculo,
  circuloActual,
  perdidas,
} from './estado.ts';
import type { ConfiguracionDeAnillo, EstadoDeAnillo, ServidorInicial } from './estado.ts';
import { cadaFotoEnSuSitio, copiasEnMaquinasDistintas, nadaSePierde } from './invariantes.ts';
import { motorDeAnillo } from './motor.ts';
import type { AccionDeAnillo, SucesoDeAnillo } from './motor.ts';
import type { IdServidor } from './reparto.ts';

const { iniciar, reducir, siguiente, describir, narrar, examinar, piezas } = motorDeAnillo;

const iguales = (
  puntos: number,
  ...ids: readonly IdServidor[]
): readonly [ServidorInicial, ...ServidorInicial[]] => {
  const [primero = 'cadiz', ...resto] = ids;
  return [{ id: primero, puntos }, ...resto.map((id) => ({ id, puntos }))];
};

const base: ConfiguracionDeAnillo = {
  reparto: 'circulo',
  servidores: iguales(8, 'cadiz', 'lugo', 'soria', 'teruel'),
  fotos: 200,
  copias: 1,
  saltarRepetidos: true,
  ritmo: 'servidor',
  guion: [],
};

/** Aplica unas acciones seguidas y junta lo que ha ocurrido. */
function hacer(
  configuracion: Partial<ConfiguracionDeAnillo>,
  ...acciones: readonly AccionDeAnillo[]
): {
  readonly estado: EstadoDeAnillo;
  readonly sucesos: readonly SucesoDeAnillo[];
  readonly textos: readonly string[];
} {
  let estado = iniciar({ ...base, ...configuracion });
  const sucesos: SucesoDeAnillo[] = [];
  for (const accion of acciones) {
    const paso = reducir(estado, accion);
    estado = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  return { estado, sucesos, textos: sucesos.map((suceso) => narrar(suceso).texto) };
}

/** Deja que la simulación siga sola hasta que no quede nada. */
function hastaElFinal(estado: EstadoDeAnillo): { readonly estado: EstadoDeAnillo; readonly pasos: number } {
  let actual = estado;
  let pasos = 0;
  for (let accion = siguiente(actual); accion !== null; accion = siguiente(actual)) {
    actual = reducir(actual, accion).estado;
    pasos += 1;
    if (pasos > 500) throw new Error('La historia no termina');
  }
  return { estado: actual, pasos };
}

const cargas = (estado: EstadoDeAnillo): Readonly<Record<string, number>> =>
  Object.fromEntries(dentro(estado).map(({ id }) => [id, cargaDe(estado, id)]));

const entrar = (servidor: IdServidor, puntos = 8): AccionDeAnillo => ({ tipo: 'entrar', servidor, puntos });
const caer = (servidor: IdServidor): AccionDeAnillo => ({ tipo: 'caer', servidor });
const retirar = (servidor: IdServidor): AccionDeAnillo => ({ tipo: 'retirar', servidor });
const SEGUIR: AccionDeAnillo = { tipo: 'seguir' };
const TERMINAR: AccionDeAnillo = { tipo: 'terminar' };

describe('al empezar', () => {
  it('cada foto está en su servidor y nadie ha movido nada', () => {
    const { estado } = hacer({});
    expect(Object.values(cargas(estado)).reduce((a, b) => a + b, 0)).toBe(200);
    expect(estado).toMatchObject({ mudanza: null, copiadas: 0, copiadasSinMotivo: 0, caidasALaVez: 0 });
    expect(cadaFotoEnSuSitio(estado)).toBe(true);
  });

  it('deja vacíos los huecos de las copias que no caben', () => {
    const { estado } = hacer({ copias: 3, servidores: iguales(4, 'cadiz', 'lugo') });
    expect(estado.guarda.every((huecos) => huecos.length === 3 && huecos[2] === null)).toBe(true);
    expect(cadaFotoEnSuSitio(estado)).toBe(true);
  });
});

describe('entra un servidor', () => {
  it('punto a punto: cada paso pone uno y se lleva solo las fotos de su tramo', () => {
    let { estado } = hacer({ ritmo: 'punto' }, entrar('zamora'));
    expect(estado.servidores.at(-1)).toEqual({ id: 'zamora', puntos: 8, colocados: 0, situacion: 'dentro' });
    for (let numero = 0; numero < 8; numero += 1) {
      const paso = reducir(estado, SEGUIR);
      const [suceso] = paso.sucesos;
      if (suceso?.tipo !== 'punto') throw new Error('Se esperaba un punto');
      expect(suceso.numero).toBe(numero);
      expect(suceso.traslados.every(({ a }) => a === 'zamora')).toBe(true);
      expect(cargaDe(paso.estado, 'zamora') - cargaDe(estado, 'zamora')).toBe(suceso.traslados.length);
      expect(cadaFotoEnSuSitio({ ...paso.estado, mudanza: null })).toBe(true);
      estado = paso.estado;
    }
    expect(estado.mudanza).toBeNull();
    expect(estado.copiadas).toBe(41);
  });

  it('servidor a servidor: primero ocupa el círculo y luego cada uno le pasa lo suyo', () => {
    const { estado, sucesos } = hacer({}, entrar('zamora'));
    expect(estado.mudanza?.turnos).toEqual(['cadiz', 'soria', 'teruel']);
    expect(sucesos).toEqual([{ tipo: 'entra', servidor: 'zamora', puntos: 8, total: 5 }]);
    const { estado: final, pasos } = hastaElFinal(estado);
    expect(pasos).toBe(3);
    expect(cargas(final)).toEqual({ cadiz: 35, lugo: 45, soria: 41, teruel: 38, zamora: 41 });
  });

  it('los tres ritmos acaban igual', () => {
    const finales = (['punto', 'servidor', 'golpe'] as const).map(
      (ritmo) => hastaElFinal(hacer({ ritmo, copias: 2 }, entrar('zamora')).estado).estado.guarda,
    );
    const quienes = finales.map((guarda) => guarda.map((huecos) => huecos.toSorted()));
    expect(quienes[1]).toEqual(quienes[0]);
    expect(quienes[2]).toEqual(quienes[0]);
  });

  it('de golpe cabe todo en un paso, y se cuenta en orden', () => {
    const { estado, sucesos } = hacer({ ritmo: 'golpe' }, entrar('zamora'));
    expect(estado.mudanza).toBeNull();
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['entra', 'de-golpe', 'termina']);
  });

  it('si no le toca ninguna foto, la mudanza acaba en el acto', () => {
    const { estado, sucesos } = hacer({ fotos: 1 }, entrar('zamora', 1));
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['entra', 'termina']);
    expect(estado.mudanza).toBeNull();
  });

  it('con el resto, casi todas cambian de sitio y muchas entre los que ya estaban', () => {
    const { estado } = hacer({ reparto: 'resto' }, entrar('zamora'), TERMINAR);
    expect(estado.copiadas).toBe(165);
    expect(estado.copiadasSinMotivo).toBe(120);
    expect(cadaFotoEnSuSitio(estado)).toBe(true);
  });

  it('completa las copias que no cabían', () => {
    const partida = hacer({ copias: 3, servidores: iguales(4, 'cadiz', 'lugo') }).estado;
    const { estado } = hastaElFinal(reducir(partida, entrar('soria', 4)).estado);
    expect(cargas(estado)).toEqual({ cadiz: 200, lugo: 200, soria: 200 });
    expect(estado.copiadas).toBe(200);
    expect(estado.copiadasSinMotivo).toBe(0);
  });

  it('un servidor que se cayó puede volver, con el disco vacío', () => {
    const { estado } = hacer({ copias: 2 }, caer('soria'), TERMINAR, entrar('soria'));
    expect(estado.servidores).toHaveLength(4);
    expect(cargaDe(estado, 'soria')).toBe(0);
    expect(hastaElFinal(estado).estado.guarda.map((huecos) => huecos.toSorted())).toEqual(
      hacer({ copias: 2 }).estado.guarda.map((huecos) => huecos.toSorted()),
    );
  });
});

describe('se retira un servidor', () => {
  it('conserva sus fotos hasta que las entrega, y se apaga vacío', () => {
    const { estado, sucesos } = hacer({}, retirar('soria'));
    expect(sucesos).toEqual([{ tipo: 'se-retira', servidor: 'soria', unaPorFoto: true, copias: 62 }]);
    expect(cargaDe(estado, 'soria')).toBe(62);
    expect(estado.servidores[2]).toMatchObject({ situacion: 'retirandose', colocados: 0 });
    const { estado: final } = hastaElFinal(estado);
    expect(final.servidores[2]).toMatchObject({ situacion: 'fuera' });
    expect(cargaDe(final, 'soria')).toBe(0);
    expect(perdidas(final)).toBe(0);
    expect(final.copiadas).toBe(62);
    expect(final.copiadasSinMotivo).toBe(0);
  });

  it('si no quedan servidores para todas las copias, las que sobran desaparecen con él', () => {
    const { estado } = hacer({ copias: 2, servidores: iguales(4, 'cadiz', 'lugo') }, retirar('lugo'));
    expect(estado.mudanza).toBeNull();
    expect(cargas(estado)).toEqual({ cadiz: 200 });
    expect(cargaDe(estado, 'lugo')).toBe(0);
  });
});

describe('se cae un servidor', () => {
  it('con una copia, lo que tenía se pierde', () => {
    const { estado, sucesos } = hacer({}, caer('soria'));
    expect(perdidas(estado)).toBe(62);
    expect(sucesos[0]).toMatchObject({ tipo: 'se-cae', copias: 62 });
    expect(estado.mudanza).toBeNull();
    expect(nadaSePierde(estado)).toBe(true);
  });

  it('con tres, los demás rehacen las que faltan', () => {
    const partida = hacer({ copias: 3 }, caer('soria')).estado;
    expect(perdidas(partida)).toBe(0);
    expect(partida.caidasSinReparar).toBe(1);
    const { estado } = hastaElFinal(partida);
    expect(estado.caidasSinReparar).toBe(0);
    expect(estado.caidasALaVez).toBe(1);
    expect(cargas(estado)).toEqual({ cadiz: 200, lugo: 200, teruel: 200 });
  });

  it('dos caídas antes de reparar la primera pueden con dos copias', () => {
    const { estado } = hacer({ copias: 2 }, caer('soria'), caer('cadiz'));
    expect(estado.caidasALaVez).toBe(2);
    expect(perdidas(estado)).toBeGreaterThan(0);
    expect(nadaSePierde(estado)).toBe(true);
    expect(nadaSePierde({ ...estado, caidasALaVez: 1 })).toBe(false);
  });

  it('dos caídas separadas por una reparación no pierden nada', () => {
    const { estado } = hacer({ copias: 2 }, caer('soria'), TERMINAR, caer('cadiz'), TERMINAR);
    expect(estado.caidasALaVez).toBe(1);
    expect(perdidas(estado)).toBe(0);
  });

  it('sin saltarse los puntos repetidos, una sola caída pierde fotos', () => {
    const { estado } = hacer({ copias: 2, saltarRepetidos: false }, caer('lugo'));
    expect(copiasEnMaquinasDistintas(estado)).toBe(false);
    expect(perdidas(estado)).toBeGreaterThan(0);
    expect(estado.guarda.filter(estaPerdida)).toHaveLength(perdidas(estado));
  });

  it('una foto perdida no vuelve aunque lleguen más servidores', () => {
    const { estado } = hacer({}, caer('soria'), entrar('zamora'), TERMINAR);
    expect(perdidas(estado)).toBe(62);
  });
});

describe('lo que no procede no cambia nada y dice por qué', () => {
  it.each([
    ['ya-esta-dentro', [entrar('soria')], 'Soria ya está en el grupo.'],
    ['no-esta-dentro', [caer('zamora')], 'Zamora no está en el grupo, así que no puede irse ni caerse.'],
    [
      'hay-mudanza',
      [entrar('zamora'), retirar('soria')],
      'Antes hay que acabar la mudanza de Zamora: aquí los cambios van de uno en uno.',
    ],
    [
      'hay-mudanza',
      [entrar('zamora'), caer('soria')],
      'Antes hay que acabar la mudanza de Zamora: aquí los cambios van de uno en uno.',
    ],
    [
      'no-hay-mudanza',
      [SEGUIR],
      'No hay ninguna mudanza a medias. Mete, retira o apaga un servidor para empezar una.',
    ],
    [
      'no-hay-mudanza',
      [TERMINAR],
      'No hay ninguna mudanza a medias. Mete, retira o apaga un servidor para empezar una.',
    ],
    ['puntos-imposibles', [entrar('zamora', 0)], 'Zamora necesita entre 1 y 200 puntos en el círculo.'],
    ['puntos-imposibles', [entrar('zamora', 201)], 'Zamora necesita entre 1 y 200 puntos en el círculo.'],
    ['puntos-imposibles', [entrar('zamora', 1.5)], 'Zamora necesita entre 1 y 200 puntos en el círculo.'],
  ] as const)('%s', (motivo, acciones, texto) => {
    const previas = acciones.slice(0, -1);
    const ultima = acciones.at(-1);
    if (ultima === undefined) throw new Error('Falta la acción');
    const { estado } = hacer({ copias: 2 }, ...previas);
    const paso = reducir(estado, ultima);
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos).toEqual([expect.objectContaining({ tipo: 'no-procede', motivo })]);
    expect(paso.sucesos.map((suceso) => narrar(suceso).texto)).toEqual([texto]);
  });

  it('el último servidor no se puede quitar', () => {
    const { estado, textos } = hacer({ servidores: iguales(4, 'cadiz') }, caer('cadiz'), retirar('cadiz'));
    expect(dentro(estado)).toHaveLength(1);
    expect(textos).toEqual(
      Array.from({ length: 2 }, () => 'Cádiz es el único servidor que queda. Mete otro antes de quitarlo.'),
    );
  });

  it('entre 1 y 200 puntos vale todo entero', () => {
    expect(hacer({}, entrar('zamora', 1)).sucesos[0]?.tipo).toBe('entra');
    expect(hacer({}, entrar('zamora', 200)).sucesos[0]?.tipo).toBe('entra');
  });
});

describe('el guion', () => {
  it('avanza cuando el lector hace lo mismo que tocaba', () => {
    const guion = [{ tipo: 'entrar', servidor: 'zamora', puntos: 8 }] as const;
    const { estado } = hacer({ guion }, entrar('zamora'), TERMINAR);
    expect(siguiente(estado)).toBeNull();
  });

  it('se salta lo que ya no se puede hacer', () => {
    const guion = [
      { tipo: 'caer', servidor: 'soria' },
      { tipo: 'entrar', servidor: 'zamora', puntos: 8 },
    ] as const;
    const { estado } = hacer({ guion }, retirar('soria'), TERMINAR);
    expect(siguiente(estado)).toEqual(guion[1]);
  });

  it('sigue pendiente si el lector hace otra cosa que no estorba', () => {
    const guion = [{ tipo: 'entrar', servidor: 'zamora', puntos: 8 }] as const;
    const { estado } = hacer({ guion }, retirar('soria'));
    expect(siguiente(estado)).toEqual(SEGUIR);
    expect(siguiente(reducir(estado, TERMINAR).estado)).toEqual(guion[0]);
  });

  it('no propone nada que no se pueda hacer desde el principio', () => {
    expect(siguiente(iniciar({ ...base, guion: [{ tipo: 'caer', servidor: 'zamora' }] }))).toBeNull();
  });
});

describe('cómo se cuenta', () => {
  it('la mudanza punto a punto', () => {
    const { textos } = hacer({ ritmo: 'punto' }, entrar('zamora'), SEGUIR, SEGUIR, SEGUIR, SEGUIR, SEGUIR);
    expect(textos).toEqual([
      'Zamora se enciende con el disco vacío. Su nombre le da 8 puntos del círculo.',
      'El punto `zamora-0` parte un tramo de Soria, y Zamora se lleva 4 fotos.',
      'El punto `zamora-1` parte un tramo de Soria, y Zamora se lleva 8 fotos.',
      'El punto `zamora-2` parte un tramo de Soria, y Zamora se lleva 2 fotos.',
      'El punto `zamora-3` parte un tramo de Soria, y Zamora se lleva 7 fotos.',
      'El punto `zamora-4` cae en un tramo que ya era de Zamora. No se mueve ninguna foto.',
    ]);
  });

  it('con varias copias dice quién borra las que sobran', () => {
    const { textos } = hacer({ ritmo: 'punto', copias: 2 }, entrar('zamora'), SEGUIR);
    expect(textos[1]).toMatch(
      /^El punto `zamora-0` parte un tramo de Soria\. Zamora hace \d+ copias, y las borra quien las tenía de más: /u,
    );
  });

  it('la división que lo revuelve todo', () => {
    const { textos } = hacer({ reparto: 'resto' }, entrar('zamora'), SEGUIR);
    expect(textos).toEqual([
      'Zamora se enciende con el disco vacío. Ahora son 5 servidores, y la posición de cada foto se divide entre 5.',
      'Cádiz rehace la división de todas sus fotos: le tocan 10 a Zamora y 16 a servidores que ya estaban. Aquí quedan 5.',
    ]);
  });

  it('una entrega, una retirada y su final', () => {
    const { textos } = hacer({}, retirar('soria'), SEGUIR, SEGUIR, SEGUIR);
    expect(textos).toEqual([
      'Soria avisa de que se va. Antes de apagarse entregará sus 62 fotos.',
      'Cádiz se queda con 41 fotos que le entrega Soria.',
      'Lugo se queda con 2 fotos que le entrega Soria.',
      'Teruel se queda con 19 fotos que le entrega Soria.',
      'Soria se apaga con el disco vacío.',
    ]);
    const entrega = hacer({}, entrar('zamora'), SEGUIR);
    expect(entrega.textos[1]).toBe('Cádiz le pasa a Zamora 3 fotos.');
  });

  it('una caída con copias y sin ellas', () => {
    expect(hacer({}, caer('soria')).textos).toEqual([
      'Soria se cae con 62 fotos dentro. No había copia en ningún otro sitio: se han perdido.',
      'Ya están rehechas todas las copias que se podían rehacer.',
    ]);
    const conCopias = hacer({ copias: 2 }, caer('soria'), SEGUIR);
    expect(conCopias.textos[0]).toMatch(
      /^Soria se cae con \d+ copias dentro\. De cada una hay otra en una máquina que sigue en pie\.$/u,
    );
    expect(conCopias.textos[1]).toMatch(
      /^Cádiz se queda con \d+ copias que tenía Soria, sacadas de las máquinas que siguen en pie\.$/u,
    );
    const aMedias = hacer({ copias: 2, saltarRepetidos: false }, caer('lugo'));
    expect(aMedias.textos[0]).toMatch(
      /^Lugo se cae con \d+ copias dentro\. \d+ fotos no tenían copia en ninguna otra máquina y se han perdido\.$/u,
    );
  });

  it('con el resto, al faltar uno también se mueven fotos que nadie había perdido', () => {
    const { textos } = hacer({ reparto: 'resto' }, retirar('soria'), SEGUIR);
    expect(textos[1]).toMatch(
      /^Cádiz se queda con \d+ fotos\. \d+ estaban en un servidor que sigue en pie, pero la división ha cambiado\.$/u,
    );
  });
});

describe('cómo se anuncia cada acción', () => {
  it('según lo que haya a medias', () => {
    const { estado } = hacer({});
    expect(describir(entrar('zamora', 1), estado)).toBe('Entra Zamora con 1 punto');
    expect(describir(entrar('zamora', Number.NaN), estado)).toBe(
      'Entra Zamora con un número de puntos que no vale',
    );
    expect(describir(retirar('soria'), estado)).toBe('Se retira Soria');
    expect(describir(caer('soria'), estado)).toBe('Se cae Soria');
    expect(describir(SEGUIR, estado)).toBe('Seguir, aunque no hay ninguna mudanza a medias');
    expect(describir(TERMINAR, estado)).toBe('Terminar, aunque no hay ninguna mudanza a medias');
    const entrando = hacer({}, entrar('zamora')).estado;
    expect(describir(SEGUIR, entrando)).toBe('Cádiz mueve lo que ya no le toca');
    expect(describir(TERMINAR, entrando)).toBe('Se termina de golpe la mudanza de Zamora');
    expect(describir(SEGUIR, hacer({ ritmo: 'punto' }, entrar('zamora'), SEGUIR).estado)).toBe(
      'Se coloca el punto `zamora-1`',
    );
    expect(describir(SEGUIR, hacer({}, retirar('soria')).estado)).toBe('Soria entrega lo suyo a Cádiz');
    expect(describir(SEGUIR, hacer({ copias: 2 }, caer('soria')).estado)).toBe(
      'Cádiz rehace copias que tenía Soria',
    );
    expect(describir(entrar('zamora'), hacer({ reparto: 'resto' }).estado)).toBe('Entra Zamora');
  });
});

describe('las piezas', () => {
  it('una foto conserva su identificador al mudarse y cambia de padre', () => {
    const { estado } = hacer({}, entrar('zamora'));
    const { estado: final } = hastaElFinal(estado);
    const movida = estado.guarda.findIndex(([quien], foto) => quien !== final.guarda[foto]?.[0]);
    const id = `foto-${movida + 1}`;
    expect(examinar(estado, id)?.explicacion).toMatch(/ya no le toca: falta moverla\.$/u);
    expect(examinar(final, id)?.padre).toBe('servidor-zamora');
    expect(examinar(final, id)?.nombre).toBe(`Foto ${movida + 1}`);
    expect(examinar(final, id)?.relaciones[0]).toMatchObject({ tipo: 'apunta' });
    expect(examinar(final, id)?.relaciones[0]?.hacia).toMatch(/^punto-zamora-\d$/u);
  });

  it('las copias se llaman foto, bis y ter, y se conocen entre ellas', () => {
    const { estado } = hacer({ copias: 3 });
    expect(examinar(estado, 'foto-1')?.nombre).toBe('Foto 1');
    expect(examinar(estado, 'foto-1-bis')?.nombre).toBe('Foto 1, segunda copia');
    expect(examinar(estado, 'foto-1-ter')?.nombre).toBe('Foto 1, tercera copia');
    expect(examinar(estado, 'foto-1-bis')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      expect.stringMatching(/^punto-/u),
      'foto-1',
      'foto-1-ter',
    ]);
    expect(examinar(estado, 'foto-1-copia-4')).toBeNull();
    expect(examinar(estado, 'foto-201')).toBeNull();
    expect(examinar(estado, 'foto-0')).toBeNull();
  });

  it('las fotos perdidas se juntan en un sitio aparte', () => {
    const { estado } = hacer({}, caer('soria'));
    expect(piezas(estado)).toContain('perdidas');
    const perdida = examinar(estado, 'perdidas');
    expect(perdida?.valor).toBe('62 fotos');
    expect(perdida?.partes).toHaveLength(62);
    expect(examinar(estado, perdida?.partes[0] ?? '')).toMatchObject({ padre: 'perdidas', relaciones: [] });
    expect(piezas(hacer({}).estado)).not.toContain('perdidas');
    expect(examinar(hacer({}).estado, 'perdidas')).toBeNull();
  });

  it('un servidor dice lo que guarda, lo que le tocaría y cuánto círculo es suyo', () => {
    const { estado } = hacer({}, entrar('zamora'));
    expect(examinar(estado, 'servidor-soria')).toMatchObject({
      nombre: 'Soria',
      valor: '62 fotos',
      cifras: [
        { nombre: 'Le tocarían', valor: '40,0' },
        { nombre: 'Puntos en el círculo', valor: '8' },
        { nombre: 'Parte del círculo' },
      ],
    });
    const aMedias = hacer({ ritmo: 'punto' }, entrar('zamora'), SEGUIR).estado;
    expect(examinar(aMedias, 'servidor-zamora')?.cifras?.[1]?.valor).toBe('1 de 8');
    expect(examinar(hacer({}, caer('soria')).estado, 'servidor-soria')?.valor).toBe('caído');
    expect(examinar(hacer({}, retirar('soria'), TERMINAR).estado, 'servidor-soria')?.valor).toBe('apagado');
    expect(examinar(estado, 'servidor-burgos')).toBeNull();
    expect(examinar(estado, 'servidor-madrid')).toBeNull();
  });

  it('el círculo tiene un punto por pieza, y cada uno sabe cuál le sigue', () => {
    const { estado } = hacer({});
    const circulo = examinar(estado, 'circulo');
    expect(circulo?.valor).toBe('32 puntos de 4 servidores');
    expect(circulo?.partes).toHaveLength(32);
    const ultimo = examinar(estado, circulo?.partes.at(-1) ?? '');
    expect(ultimo?.relaciones[1]).toMatchObject({ tipo: 'precede', hacia: circulo?.partes[0] });
    const solo = hacer({ servidores: iguales(1, 'cadiz') }).estado;
    expect(examinar(solo, 'punto-cadiz-0')?.relaciones).toHaveLength(1);
    expect(examinar(solo, 'punto-cadiz-0')?.cifras).toMatchObject([
      { valor: '100,0\u00a0%' },
      { valor: '200' },
    ]);
    expect(examinar(estado, 'division')).toBeNull();
  });

  it('con el resto hay una división en vez de un círculo', () => {
    const { estado } = hacer({ reparto: 'resto' });
    expect(piezas(estado)[0]).toBe('division');
    expect(examinar(estado, 'division')?.valor).toBe('entre 4');
    expect(examinar(estado, 'circulo')).toBeNull();
    expect(examinar(estado, 'foto-1')?.relaciones[0]).toMatchObject({ tipo: 'necesita', hacia: 'division' });
    expect(examinar(estado, 'foto-1')?.explicacion).toMatch(/Entre 4 servidores, el resto es [0-3],/u);
  });

  it('la mudanza dice cuánto falta', () => {
    expect(examinar(hacer({}, entrar('zamora')).estado, 'mudanza')?.valor).toBe(
      'Zamora entra. Por mover lo suyo: 3 servidores',
    );
    expect(examinar(hacer({ ritmo: 'punto' }, entrar('zamora'), SEGUIR).estado, 'mudanza')?.valor).toBe(
      'Zamora entra. Por colocar: 7 puntos',
    );
    expect(examinar(hacer({}, retirar('soria')).estado, 'mudanza')?.valor).toMatch(/^Soria se retira\. /u);
    expect(examinar(hacer({ copias: 2 }, caer('soria')).estado, 'mudanza')?.valor).toMatch(
      /^Soria se ha caído\. /u,
    );
    expect(examinar(hacer({}).estado, 'mudanza')).toBeNull();
  });

  it('la cuenta de viajes separa los que sobran', () => {
    const { estado } = hacer({ reparto: 'resto' }, entrar('zamora'), TERMINAR);
    expect(examinar(estado, 'viajes')).toMatchObject({ valor: '165', cifras: [{ valor: '120' }] });
    expect(examinar(hacer({}).estado, 'viajes')?.cifras).toEqual([]);
  });
});

describe('las cuentas de reparto', () => {
  it('las partes del círculo suman uno', () => {
    const { estado } = hacer({});
    const suma = dentro(estado).reduce(
      (total, { id }) => total + parteDelCirculo(circuloActual(estado), id),
      0,
    );
    expect(suma).toBeCloseTo(1, 12);
  });

  it('el más cargado se mide contra lo que le toca por su peso', () => {
    const { estado } = hacer(
      { servidores: iguales(50, 'cadiz', 'lugo', 'soria') },
      entrar('teruel', 100),
      TERMINAR,
    );
    const teruel = examinar(estado, 'servidor-teruel');
    expect(teruel?.cifras?.[0]?.valor).toBe('80,0');
    expect(elMasCargado(estado)?.veces).toBeGreaterThan(1);
  });

  it('sin fotos no hay nadie cargado de más', () => {
    expect(elMasCargado(iniciar({ ...base, fotos: 0 }))?.veces).toBe(0);
  });
});

describe('las escenas', () => {
  it('ofrecen las del encargo y acaban en libre', () => {
    const ids = escenariosDeAnillo.map(({ id }) => id);
    for (const id of [
      'uno-mas-y-se-mudan-todas',
      'uno-mas-y-se-mudan-pocas',
      'mal-repartido',
      'cien-puntos-por-servidor',
      'tres-copias',
    ]) {
      expect(ids).toContain(id);
    }
    expect(ids.at(-1)).toBe('libre');
  });
});
