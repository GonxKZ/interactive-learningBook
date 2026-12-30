import { describe, expect, it } from 'vitest';
import { claveDe } from '#aplicacion/laboratorio/datos.ts';
import { caminoMasCorto } from '#dominio/laboratorios/nucleo/historias.ts';
import { RAIZ, bytesDe } from './arbol.ts';
import { REGLAS } from './comun.ts';
import type { Medidas, Operacion } from './comun.ts';
import { conCortes, conCortesEnLsm, escenariosDeAlmacen } from './escenarios.ts';
import { amplificaciones, bytesEnDisco, bytesUtiles, contenido, iniciar, visible } from './estado.ts';
import type { AccionDeAlmacen, ConfiguracionDeAlmacen, EstadoDeAlmacen } from './estado.ts';
import { ARBOL_BIEN, NADA_SE_PIERDE, REGISTRO_DELANTE, TABLAS_BIEN, ULTIMA_VERSION } from './invariantes.ts';
import type { FormaDeLsm } from './lsm.ts';
import { motorDeAlmacen } from './motor.ts';
import type { SucesoDeAlmacen } from './sucesos.ts';

const MEDIDAS: Medidas = { pagina: 512, celda: 100, clave: 92, cabeceraDeApunte: 24 };
const FORMA: FormaDeLsm = {
  politica: 'niveles',
  enMemoria: 4,
  enNivelCero: 2,
  razon: 3,
  porTabla: 4,
  porPagina: 4,
  bitsPorClave: 0,
};

const configuracion = (cambios: Partial<ConfiguracionDeAlmacen> = {}): ConfiguracionDeAlmacen => ({
  motor: 'arbol',
  medidas: MEDIDAS,
  marcos: 4,
  controlCada: 0,
  forma: FORMA,
  deUnaVez: 0,
  quitadas: [],
  cortes: 0,
  previas: [10, 20, 30, 40, 50, 60],
  pedidos: [],
  guion: [],
  ...cambios,
});

const pon = (clave: number): Operacion => ({ tipo: 'pon', clave });
const lee = (clave: number): Operacion => ({ tipo: 'lee', clave });
const borra = (clave: number): Operacion => ({ tipo: 'borra', clave });
const recorre = (clave: number, hasta: number): Operacion => ({ tipo: 'recorre', clave, hasta });

const seguir: AccionDeAlmacen = { tipo: 'seguir' };
const cortar: AccionDeAlmacen = { tipo: 'cortar-la-luz', aMedias: false };
const encender: AccionDeAlmacen = { tipo: 'encender' };

interface Recorrido {
  readonly estado: EstadoDeAlmacen;
  readonly sucesos: readonly SucesoDeAlmacen[];
}

/** Hace unas acciones seguidas y junta lo que ha pasado en todas. */
function hacer(
  partida: ConfiguracionDeAlmacen | EstadoDeAlmacen,
  ...acciones: readonly AccionDeAlmacen[]
): Recorrido {
  let estado = 'datos' in partida ? partida : iniciar(partida);
  const sucesos: SucesoDeAlmacen[] = [];
  for (const accion of acciones) {
    const transicion = motorDeAlmacen.reducir(estado, accion);
    ({ estado } = transicion);
    sucesos.push(...transicion.sucesos);
  }
  return { estado, sucesos };
}

/** Sigue hasta que no quede nada, o hasta que se cumpla algo. */
function seguirHasta(
  partida: ConfiguracionDeAlmacen | EstadoDeAlmacen,
  basta: (estado: EstadoDeAlmacen) => boolean = () => false,
): Recorrido {
  let estado = 'datos' in partida ? partida : iniciar(partida);
  const sucesos: SucesoDeAlmacen[] = [];
  for (let paso = 0; paso < 500 && !basta(estado); paso += 1) {
    const accion = motorDeAlmacen.siguiente(estado);
    if (accion === null) return { estado, sucesos };
    const transicion = motorDeAlmacen.reducir(estado, accion);
    ({ estado } = transicion);
    sucesos.push(...transicion.sucesos);
  }
  return { estado, sucesos };
}

const tipos = ({ sucesos }: Recorrido): readonly string[] => sucesos.map(({ tipo }) => tipo);
const contado = ({ sucesos }: Recorrido): string =>
  sucesos.map((suceso) => motorDeAlmacen.narrar(suceso).texto).join(' ');
const rotas = (estado: EstadoDeAlmacen): readonly string[] =>
  motorDeAlmacen.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

describe('iniciar', () => {
  it('deja lo que ya había en el disco, sin nada en memoria y con las cuentas a cero', () => {
    for (const motor of ['arbol', 'lsm'] as const) {
      const estado = iniciar(configuracion({ motor }));
      expect(contenido(estado).map(({ clave }) => clave)).toEqual([10, 20, 30, 40, 50, 60]);
      expect(estado.confirmadas.map(({ version }) => version)).toEqual([1, 2, 3, 4, 5, 6]);
      expect(estado).toMatchObject({ version: 6, luz: true, tarea: null, cortes: 0 });
      expect(estado.cuentas.enLosDatos + estado.cuentas.enElRegistro).toBe(0);
      expect(estado.datos.registro).toEqual([]);
      expect(motorDeAlmacen.siguiente(estado)).toBeNull();
      expect(rotas(estado)).toEqual([]);
    }
  });

  it('de una clave repetida queda la última versión', () => {
    const estado = iniciar(configuracion({ previas: [10, 20, 10] }));
    expect(estado.confirmadas).toEqual([
      { clave: 10, version: 3, borra: false },
      { clave: 20, version: 2, borra: false },
    ]);
    expect(visible(estado, 10)).toBe(3);
  });
});

describe('escribir en el árbol', () => {
  const recorrido = seguirHasta(configuracion({ pedidos: [pon(20)] }));

  it('baja hasta la hoja, la cambia en memoria, lo apunta y contesta', () => {
    expect(tipos(recorrido)).toEqual(['visita', 'visita', 'cambia', 'confirma']);
    expect(recorrido.estado.cuentas).toMatchObject({
      deUsuario: 100,
      enElRegistro: 24 + 512,
      enLosDatos: 0,
      leidasAlEscribir: 2,
    });
    expect(visible(recorrido.estado, 20)).toBe(7);
  });

  it('mientras no se apunta, la versión nueva no está confirmada', () => {
    const { estado } = hacer(configuracion({ pedidos: [pon(20)] }), seguir, seguir, seguir);
    expect(estado.tarea).toEqual({ tipo: 'confirma', escritura: { clave: 20, version: 7, borra: false } });
    expect(estado.confirmadas.find(({ clave }) => clave === 20)?.version).toBe(2);
    expect(rotas(estado)).toEqual([]);
  });

  it('el segundo cambio de la misma página cuesta mucho menos', () => {
    const { estado } = seguirHasta(configuracion({ pedidos: [pon(20), pon(10)] }));
    expect(estado.cuentas.enElRegistro).toBe(536 + 124);
    expect(estado.cuentas.leidasAlEscribir).toBe(2);
  });

  it('borrar solo escribe la clave', () => {
    const { estado } = seguirHasta(configuracion({ pedidos: [borra(20), lee(20)] }));
    expect(estado.cuentas).toMatchObject({ deUsuario: 92, consultas: 1, leidasAlConsultar: 0 });
    expect(visible(estado, 20)).toBeNull();
    expect(estado.equivocadas).toEqual([]);
  });

  it('el punto de control escribe las páginas con cambios y vacía el registro', () => {
    const { estado, sucesos } = seguirHasta(configuracion({ controlCada: 2, pedidos: [pon(20), pon(50)] }));
    expect(sucesos.slice(-3)).toMatchObject([
      { tipo: 'escribe-pagina', quedan: 1 },
      { tipo: 'escribe-pagina', quedan: 0 },
      { tipo: 'cierra-control', apuntes: 2 },
    ]);
    // Una página puede quedar igual que estaba en el disco, pero escribirla ha costado lo mismo.
    const piezas = sucesos.slice(-3).map((suceso) => motorDeAlmacen.narrar(suceso).piezas);
    expect(piezas).toEqual([
      [expect.stringMatching(/^pagina-/u), 'cuentas'],
      [expect.stringMatching(/^pagina-/u), 'cuentas'],
      ['registro'],
    ]);
    expect(estado.cuentas.enLosDatos).toBe(2 * 512);
    expect(estado.datos.registro).toEqual([]);
    // La próxima vez que cambie una página hay que volver a apuntarla entera.
    const { estado: despues } = seguirHasta({ ...estado, pedidos: [pon(20)] });
    expect(despues.cuentas.enElRegistro - estado.cuentas.enElRegistro).toBe(536);
  });

  it('una división confirma con las tres páginas en el registro', () => {
    const { sucesos } = seguirHasta(configuracion({ previas: [10, 20, 30, 40], pedidos: [pon(25)] }));
    expect(sucesos.slice(-2)).toMatchObject([
      { tipo: 'cambia', hoja: RAIZ, nuevas: [2, 3] },
      { tipo: 'confirma', paginas: 3, bytes: 24 + 3 * 512 },
    ]);
  });
});

describe('leer del árbol', () => {
  it('una consulta cuesta las páginas que no estaban en memoria', () => {
    const { estado, sucesos } = seguirHasta(configuracion({ pedidos: [lee(20), lee(10), lee(15)] }));
    expect(sucesos.filter(({ tipo }) => tipo === 'responde')).toMatchObject([
      { clave: 20, version: 2, debia: 2, leidas: 2 },
      { clave: 10, version: 1, debia: 1, leidas: 0 },
      { clave: 15, version: null, debia: null, leidas: 0 },
    ]);
    expect(estado.cuentas).toMatchObject({ consultas: 3, leidasAlConsultar: 2 });
  });

  it('un tramo pasa de una hoja a la de al lado sin volver a la raíz', () => {
    const previas = Array.from({ length: 24 }, (_, orden) => orden + 1);
    const recorrido = seguirHasta(configuracion({ previas, marcos: 9, pedidos: [recorre(5, 14)] }));
    expect(recorrido.sucesos.at(-1)).toMatchObject({ tipo: 'responde-tramo', cuantas: 10, mal: 0 });
    const visitas = recorrido.sucesos.flatMap((suceso) => (suceso.tipo === 'visita' ? [suceso] : []));
    expect(visitas.filter(({ hoja }) => hoja).length).toBeGreaterThanOrEqual(3);
    expect(new Set(visitas.map(({ pagina }) => pagina)).size).toBe(visitas.length);
    expect(contado(recorrido)).toContain('se contesta con 10 claves entre la 5 y la 14.');
  });

  it('un tramo que se sale por la derecha acaba en la última hoja', () => {
    const { sucesos } = seguirHasta(configuracion({ pedidos: [recorre(50, 900), recorre(41, 49)] }));
    expect(sucesos.filter(({ tipo }) => tipo === 'responde-tramo')).toMatchObject([
      { cuantas: 2, mal: 0 },
      { cuantas: 0, mal: 0 },
    ]);
  });
});

describe('escribir en el LSM', () => {
  const conLsm = (cambios: Partial<ConfiguracionDeAlmacen> = {}): ConfiguracionDeAlmacen =>
    configuracion({ motor: 'lsm', ...cambios });

  it('cada escritura es un solo paso y no lee nada', () => {
    const recorrido = seguirHasta(conLsm({ pedidos: [pon(20), borra(30)] }));
    expect(tipos(recorrido)).toEqual(['confirma', 'confirma']);
    expect(recorrido.estado.cuentas).toMatchObject({
      deUsuario: 192,
      enElRegistro: 124 + 116,
      leidasAlEscribir: 0,
    });
    expect([visible(recorrido.estado, 20), visible(recorrido.estado, 30)]).toEqual([7, null]);
  });

  it('al llenarse la memoria se vuelca, y si el nivel 0 se llena, se funde', () => {
    const recorrido = seguirHasta(conLsm({ previas: [], pedidos: [4, 1, 3, 2, 8, 5, 7, 6].map(pon) }));
    expect(tipos(recorrido).filter((tipo) => tipo !== 'confirma')).toEqual([
      'escribe-tablas',
      'estrena',
      'escribe-tablas',
      'estrena',
      'escribe-tablas',
      'estrena',
      'tira',
    ]);
    const { datos, cuentas } = recorrido.estado;
    expect(datos).toMatchObject({ manifiesto: [[], [3, 4]], memtable: [], registro: [] });
    expect(cuentas.enLosDatos).toBe(4 * 512);
  });

  it('una tabla que no pisa a ninguna baja sin volver a escribirse', () => {
    const recorrido = seguirHasta(
      conLsm({ previas: [], pedidos: Array.from({ length: 12 }, (_, orden) => pon(orden + 1)) }),
    );
    const antes = recorrido.estado.cuentas.enLosDatos;
    const { estado, sucesos } = seguirHasta({
      ...recorrido.estado,
      pedidos: Array.from({ length: 4 }, (_, orden) => pon(orden + 13)),
    });
    const mudanzas = sucesos.filter((suceso) => suceso.tipo === 'estrena' && suceso.obra.causa === 'mudanza');
    expect(mudanzas).toHaveLength(2);
    expect(estado.cuentas.enLosDatos - antes).toBe(512 + 2 * 512);
    expect(motorDeAlmacen.narrar(mudanzas[0] ?? { tipo: 'no-procede', motivo: 'no-hay-luz' }).texto).toBe(
      'La tabla 3 no pisa a ninguna del nivel 2, así que baja sin volver a escribirla.',
    );
  });

  it('una consulta mira tabla a tabla hasta que la encuentra', () => {
    const forma: FormaDeLsm = { ...FORMA, politica: 'tamanos', razon: 9 };
    const previas = [10, 20, 30, 40, 10, 50, 60, 70];
    const recorrido = seguirHasta(conLsm({ forma, previas, pedidos: [lee(20), lee(10), lee(99)] }));
    expect(
      recorrido.sucesos.flatMap((suceso) => (suceso.tipo === 'mira-tabla' ? suceso.mirada : [])),
    ).toEqual(['no-estaba', 'encontrada', 'encontrada', 'fuera-de-rango', 'fuera-de-rango']);
    expect(recorrido.estado.cuentas).toMatchObject({ consultas: 3, leidasAlConsultar: 3 });
    expect(recorrido.estado.equivocadas).toEqual([]);
  });

  it('un tramo tiene que leer de todas las tablas que lo tocan', () => {
    const forma: FormaDeLsm = { ...FORMA, politica: 'tamanos', razon: 9 };
    const previas = [10, 20, 30, 40, 11, 21, 31, 41];
    const { sucesos, estado } = seguirHasta(
      conLsm({ forma, previas, pedidos: [borra(20), recorre(10, 21), recorre(90, 99)] }),
    );
    expect(sucesos.filter(({ tipo }) => tipo === 'responde-tramo')).toEqual([
      { tipo: 'responde-tramo', desde: 10, hasta: 21, cuantas: 3, leidas: 2, mal: 0 },
      { tipo: 'responde-tramo', desde: 90, hasta: 99, cuantas: 0, leidas: 0, mal: 0 },
    ]);
    expect(estado.cuentas.leidasAlConsultar).toBe(2);
  });

  it('sin ninguna tabla, todo se contesta desde la memoria', () => {
    const recorrido = seguirHasta(conLsm({ previas: [], pedidos: [pon(5), lee(5), lee(6), recorre(1, 9)] }));
    expect(tipos(recorrido)).toEqual([
      'confirma',
      'mira-memtable',
      'responde',
      'mira-memtable',
      'responde',
      'mira-memtable',
      'responde-tramo',
    ]);
    expect(recorrido.estado.cuentas.leidasAlConsultar).toBe(0);
  });
});

describe('varias de una vez', () => {
  const pedidos = [pon(20), pon(30), lee(10), borra(40), recorre(10, 30), pon(11), pon(12)];

  it.each(['arbol', 'lsm'] as const)('en el %s acaba igual que paso a paso', (motor) => {
    const despacio = seguirHasta(configuracion({ motor, controlCada: 3, pedidos })).estado;
    const deprisa = seguirHasta(configuracion({ motor, controlCada: 3, pedidos, deUnaVez: 3 })).estado;
    expect(deprisa.datos).toEqual(despacio.datos);
    expect(deprisa.cuentas).toEqual(despacio.cuentas);
    expect(deprisa.confirmadas).toEqual(despacio.confirmadas);
  });

  it('se paran cuando toca un trabajo de fondo, y ese se cuenta entero', () => {
    const recorrido = seguirHasta(configuracion({ controlCada: 3, pedidos, deUnaVez: 5 }));
    expect(tipos(recorrido)).toEqual(['tanda', 'controla', 'tanda']);
    expect(recorrido.sucesos[0]).toMatchObject({
      escrituras: 2,
      borrados: 1,
      consultas: 1,
      unica: null,
      mal: 0,
    });
    expect(contado(recorrido)).toMatch(/^Se atienden 2 escrituras, un borrado y una consulta\. Se leen/u);
  });

  it('si el lector ya había empezado el trabajo de fondo, el final también se cuenta', () => {
    const alDia: AccionDeAlmacen = { tipo: 'poner-al-dia' };
    const acabar = (cambios: Partial<ConfiguracionDeAlmacen>): readonly string[] => {
      const escrito = seguirHasta(configuracion({ pedidos: [pon(20)], deUnaVez: 3, ...cambios })).estado;
      const paso = hacer(hacer(escrito, alDia).estado, seguir);
      expect(paso.estado.tarea).toBeNull();
      return tipos(paso);
    };
    expect(acabar({ motor: 'arbol' })).toEqual(['cierra-control']);
    expect(acabar({ motor: 'arbol', pedidos: [pon(20), pon(50)] })).toEqual(['controla']);
    expect(acabar({ motor: 'lsm' })).toEqual(['estrena']);
  });

  it('si solo es una, dice cuál', () => {
    const recorrido = seguirHasta(
      configuracion({ motor: 'lsm', pedidos: [pon(20), recorre(1, 9)], deUnaVez: 1 }),
    );
    expect(contado(recorrido)).toBe('Se guarda la clave 20. Se leen las claves de la 1 a la 9.');
  });
});

describe('se va la luz', () => {
  it('lo confirmado vuelve, y lo que nadie había contestado, no', () => {
    const { estado } = hacer(
      configuracion({ pedidos: [pon(20), pon(30)] }),
      ...Array.from({ length: 7 }, () => seguir),
    );
    expect(estado.tarea?.tipo).toBe('confirma');
    const corte = hacer(estado, cortar);
    expect(corte.sucesos).toEqual([
      {
        tipo: 'se-va-la-luz',
        aMedias: null,
        porDelante: 0,
        enMemoria: 1,
        sinApuntar: [8],
        motor: 'arbol',
        sinContestar: { clave: 30, version: 8, borra: false },
      },
    ]);
    expect(contado(corte)).toBe(
      'Se va la luz. Se borra la memoria, y con ella una página con cambios y el apunte 8, que no había llegado al registro. Nadie había contestado todavía a quien pidió la clave 30.',
    );
    const vuelve = seguirHasta(hacer(corte.estado, encender).estado);
    expect(tipos(vuelve)).toEqual(['rehace']);
    expect([visible(vuelve.estado, 20), visible(vuelve.estado, 30)]).toEqual([7, 3]);
    expect(rotas(vuelve.estado)).toEqual([]);
  });

  it('una página a medio escribir se recupera del registro', () => {
    const { estado } = seguirHasta(configuracion({ controlCada: 1, pedidos: [pon(20)] }), ({ confirmadas }) =>
      confirmadas.some(({ version }) => version === 7),
    );
    const corte = hacer(estado, { tipo: 'cortar-la-luz', aMedias: true });
    expect(corte.sucesos).toMatchObject([{ aMedias: 2 }]);
    expect(motorDeAlmacen.examinar(corte.estado, 'pagina-2')?.valor).toBe('rota');
    const vuelve = seguirHasta(corte.estado);
    expect(vuelve.sucesos.find(({ tipo }) => tipo === 'rehace')).toMatchObject({ como: 'aplicado' });
    expect(rotas(vuelve.estado)).toEqual([]);
    expect(contenido(vuelve.estado)).toHaveLength(6);
  });

  it('si no se está escribiendo ninguna página, no se puede cortar a mitad de una', () => {
    const aMedias: AccionDeAlmacen = { tipo: 'cortar-la-luz', aMedias: true };
    const lleno = configuracion({ motor: 'lsm', previas: [], pedidos: [1, 2, 3, 4].map(pon) });
    for (const estado of [iniciar(configuracion()), seguirHasta(lleno).estado]) {
      const nada = hacer(estado, aMedias);
      expect(nada.estado).toBe(estado);
      expect(contado(nada)).toBe('Ahora no se está escribiendo ninguna página.');
    }
  });

  it('y si no se estaba haciendo nada, no se pierde nada', () => {
    const corte = hacer(configuracion(), cortar);
    expect(corte.sucesos).toMatchObject([{ aMedias: null, enMemoria: 0, sinContestar: null }]);
    expect(contado(corte)).toBe('Se va la luz. En memoria no había nada que perder.');
    expect(contado(hacer(corte.estado, encender))).toBe(
      'Vuelve la luz. El registro está vacío y no hay nada que rehacer.',
    );
  });

  it('también se puede romper la que sale de la memoria para hacer sitio a otra', () => {
    const { estado } = seguirHasta(
      configuracion({ marcos: 2, pedidos: [pon(20), lee(50)] }),
      ({ confirmadas, tarea }) =>
        confirmadas.some(({ version }) => version === 7) &&
        tarea?.tipo === 'baja' &&
        tarea.camino.length === 1,
    );
    const corte = hacer(estado, { tipo: 'cortar-la-luz', aMedias: true });
    expect(corte.sucesos).toMatchObject([{ aMedias: 2 }]);
    const { estado: vuelve } = seguirHasta(corte.estado);
    expect(visible(vuelve, 20)).toBe(7);
    expect(rotas(vuelve)).toEqual([]);
  });

  it('una página que ya no es hoja, porque la raíz se partió, no está rota', () => {
    const ordenadas = escenariosDeAlmacen.find(({ id }) => id === 'claves-en-orden');
    if (ordenadas === undefined) throw new Error('Falta la escena');
    const lleno = hacer(ordenadas.configuracion, seguir, seguir, seguir).estado;
    const corte = hacer(lleno, { tipo: 'escribir-pagina', pagina: RAIZ }, cortar, encender).estado;
    const { estado, sucesos } = seguirHasta(corte, ({ tarea }) => tarea === null);
    const rehechos = sucesos.flatMap((suceso) => (suceso.tipo === 'rehace' ? suceso.como : []));
    expect(rehechos).not.toHaveLength(0);
    expect(rehechos).not.toContain('pagina-rota');
    expect(rotas(estado)).toEqual([]);
  });

  it('en el LSM, la memoria se rehace con el registro y las tablas que no se estrenaron se borran', () => {
    const { estado } = seguirHasta(
      configuracion({ motor: 'lsm', previas: [], pedidos: [1, 2, 3, 4].map(pon) }),
      ({ tarea }) => tarea?.tipo === 'obra',
    );
    const corte = hacer(estado, cortar);
    expect(corte.sucesos).toMatchObject([{ enMemoria: 4, motor: 'lsm' }]);
    const vuelve = hacer(corte.estado, encender, seguir);
    expect(vuelve.sucesos).toEqual([
      { tipo: 'vuelve-la-luz', apuntes: 4, sobran: [1] },
      { tipo: 'recupera-memtable', apuntes: 4 },
    ]);
    expect(contado(vuelve)).toBe(
      'Vuelve la luz. Se borra la tabla 1, que no llegó a la lista de las que valen. En el registro hay 4 apuntes. Se leen los 4 apuntes del registro, y la memoria vuelve a tener lo que tenía.',
    );
    expect(vuelve.estado.datos).toMatchObject({ archivos: {}, manifiesto: [] });
    expect(contenido(vuelve.estado)).toHaveLength(4);
  });

  it('sin luz no se puede hacer nada más que encender', () => {
    const { estado } = hacer(configuracion({ pedidos: [pon(1)] }), cortar);
    for (const accion of [seguir, cortar, { tipo: 'poner-al-dia' }] as const) {
      const nada = hacer(estado, accion);
      expect(nada.estado).toBe(estado);
      expect(contado(nada)).toBe('No hay luz. Primero hay que encender.');
    }
    expect(motorDeAlmacen.alternativas?.(estado)).toEqual([encender]);
    expect(motorDeAlmacen.examinar(estado, 'cache')).toBeNull();
    expect(contado(hacer(configuracion(), encender))).toBe('Ya está encendido.');
  });
});

describe('lo que puede pedir el lector', () => {
  it('peticiones nuevas, que esperan su turno', () => {
    const pedida = hacer(configuracion({ pedidos: [pon(1)] }), { tipo: 'pedir', operacion: recorre(3, 8) });
    expect(pedida.estado.pedidos).toEqual([pon(1), recorre(3, 8)]);
    expect(contado(pedida)).toBe('Un cliente quiere leer las claves de la 3 a la 8.');
  });

  it('claves enteras entre 0 y 9999', () => {
    for (const operacion of [pon(-1), pon(1.5), lee(10_000), borra(Number.NaN), recorre(1, 10_000)]) {
      const mal = hacer(configuracion(), { tipo: 'pedir', operacion });
      expect(mal.sucesos).toEqual([{ tipo: 'no-procede', motivo: 'clave-rara' }]);
      expect(mal.estado.pedidos).toEqual([]);
    }
    for (const operacion of [pon(0), pon(9999)]) {
      expect(hacer(configuracion(), { tipo: 'pedir', operacion }).estado.pedidos).toEqual([operacion]);
    }
  });

  it('y si lo pedido no es un número, lo dice sin enseñar un «NaN»', () => {
    const inicio = configuracion();
    const anuncia = (operacion: Operacion): string =>
      motorDeAlmacen.describir({ tipo: 'pedir', operacion }, motorDeAlmacen.iniciar(inicio));
    expect(anuncia(pon(Number.NaN))).toBe('Un cliente quiere guardar una clave que no vale');
    expect(anuncia(recorre(Number.NaN, 3))).toBe('Un cliente quiere leer un tramo de claves que no vale');
    expect(anuncia(recorre(3, Number.POSITIVE_INFINITY))).toBe(
      'Un cliente quiere leer un tramo de claves que no vale',
    );
    expect(anuncia(borra(-1))).toBe('Un cliente quiere borrar la clave -1');
  });

  it('que lo de memoria pase ya al disco', () => {
    const alDia: AccionDeAlmacen = { tipo: 'poner-al-dia' };
    const escrito = seguirHasta(configuracion({ pedidos: [pon(20)] })).estado;
    expect(tipos(hacer(escrito, alDia, seguir))).toEqual(['escribe-pagina', 'cierra-control']);
    const enLsm = seguirHasta(configuracion({ motor: 'lsm', pedidos: [pon(20)] })).estado;
    expect(hacer(enLsm, alDia, seguir).estado.datos).toMatchObject({ memtable: [], registro: [] });
    for (const motor of ['arbol', 'lsm'] as const) {
      expect(contado(hacer(configuracion({ motor }), alDia))).toBe('No queda nada por hacer.');
    }
    const ocupado = hacer(configuracion({ pedidos: [pon(20)] }), seguir).estado;
    expect(contado(hacer(ocupado, alDia))).toBe('Hay algo a medias. Deja que termine.');
  });

  it('que una página pase al disco en cualquier momento, con su apunte por delante', () => {
    const escribir = (pagina: number): AccionDeAlmacen => ({ tipo: 'escribir-pagina', pagina });
    const { estado } = hacer(configuracion({ pedidos: [pon(20)] }), seguir, seguir, seguir);
    const escrita = hacer(estado, escribir(2));
    expect(escrita.sucesos).toMatchObject([
      { tipo: 'escribe-pagina', quedan: 0, escrita: { pagina: 2, aMedias: false } },
      { tipo: 'confirma', bytes: 536, paginas: 1 },
    ]);
    expect(escrita.estado).toMatchObject({ tarea: null, cuentas: { enElRegistro: 536, enLosDatos: 512 } });
    expect(rotas(escrita.estado)).toEqual([]);
    const despues = seguirHasta(configuracion({ pedidos: [pon(20)] })).estado;
    expect(tipos(hacer(despues, escribir(2)))).toEqual(['escribe-pagina']);
    expect(contado(hacer(despues, escribir(1)))).toBe('No queda nada por hacer.');
    expect(contado(hacer(configuracion({ motor: 'lsm' }), escribir(1)))).toBe('No queda nada por hacer.');
    const bajando = hacer(configuracion({ pedidos: [pon(20)] }), seguir).estado;
    expect(contado(hacer(bajando, escribir(1)))).toBe('Hay algo a medias. Deja que termine.');
    expect(contado(hacer(hacer(despues, cortar).estado, escribir(2)))).toContain('No hay luz.');
  });

  it('seguir cuando no queda nada no cambia nada', () => {
    const nada = hacer(configuracion(), seguir);
    expect(contado(nada)).toBe('No queda nada por hacer.');
    expect(tipos(nada)).toEqual(['no-procede']);
  });
});

describe('lo que se dice de cada paso', () => {
  it('si el disco tiene ya alguna versión de la clave que se escribe', () => {
    const texto = (...pedidos: readonly Operacion[]): string =>
      contado({
        estado: iniciar(configuracion()),
        sucesos: seguirHasta(configuracion({ pedidos }))
          .sucesos.filter(({ tipo }) => tipo === 'cambia')
          .slice(-1),
      });
    expect(texto(pon(20))).toBe(
      'La clave 20, versión 7, se escribe en la página 2, en memoria. El disco todavía tiene la de antes.',
    );
    expect(texto(pon(15))).toBe(
      'La clave 15, versión 7, se escribe en la página 2, en memoria. El disco todavía no la tiene.',
    );
    // La segunda vez ya está en la página, pero esa página no ha llegado al disco.
    expect(texto(pon(15), pon(15))).toContain('El disco todavía no la tiene.');
    expect(texto(borra(20))).toBe(
      'La clave 20 se quita de la página 2, en memoria. El disco todavía tiene la de antes.',
    );
    expect(texto(borra(99))).toBe(
      'La clave 99 no está en la página 3, que es la suya. No hay nada que quitar.',
    );
    expect(texto(pon(11), pon(12))).toBe(
      'La clave 12, versión 8, se escribe en la página 2, donde ya no caben todas. Se parte por la mitad: nace la página 4, y con ella cambian 3 páginas en memoria.',
    );
  });

  it('al borrar algo que el disco no tiene, no dice que vaya a tenerlo', () => {
    const recorrido = seguirHasta(configuracion({ pedidos: [pon(15), borra(15)] }));
    expect(contado(recorrido)).toContain(
      'La clave 15 se quita de la página 2, en memoria. En las páginas del disco no está.',
    );
  });

  it('y si está en una hoja recién partida que el disco ya tiene, lo dice', () => {
    const partida = seguirHasta(configuracion({ previas: [5, 10, 15, 20], pedidos: [pon(60)] })).estado;
    const suelta = hacer(partida, { tipo: 'escribir-pagina', pagina: 3 }).estado;
    const borrado = hacer(suelta, { tipo: 'pedir', operacion: borra(60) }, seguir, seguir, seguir);
    expect(contado(borrado)).toContain(
      'La clave 60 se quita de la página 3, en memoria. El disco todavía tiene la de antes.',
    );
  });

  it('qué apuntes se borran con la memoria', () => {
    const quitadas = ['apuntar-antes-de-escribir-la-pagina'] as const;
    const partida = configuracion({ previas: [10, 20, 30], quitadas, pedidos: [pon(20)] });
    const adelantada = hacer(partida, seguir, seguir, { tipo: 'escribir-pagina', pagina: RAIZ }).estado;
    expect(contado(hacer(adelantada, cortar))).toBe(
      'Se va la luz. Se borra la memoria, y con ella el apunte 4, que no había llegado al registro. Nadie había contestado todavía a quien pidió la clave 20.',
    );
    const sinApuntar = (...pedidos: readonly Operacion[]): string =>
      contado(
        hacer(
          seguirHasta(configuracion({ quitadas: ['apuntar-antes-de-contestar'], pedidos })).estado,
          cortar,
        ),
      );
    expect(sinApuntar(pon(20), pon(10))).toBe(
      'Se va la luz. Se borra la memoria, y con ella una página con cambios y los apuntes 7 y 8, que no habían llegado al registro.',
    );
    // La página que se rompe ya había hecho pasar delante los apuntes que faltaban.
    const dos = configuracion({
      quitadas: ['apuntar-antes-de-contestar'],
      controlCada: 2,
      pedidos: [pon(20), pon(50)],
    });
    const rompe = hacer(seguirHasta(dos, ({ version, tarea }) => version === 8 && tarea === null).estado, {
      tipo: 'cortar-la-luz',
      aMedias: true,
    });
    expect(contado(rompe)).toBe(
      'Se va la luz. La página 2 se queda a medio escribir. Antes ha habido que llevar al registro 2 apuntes que faltaban. Se borra la memoria, y con ella 2 páginas con cambios.',
    );
    expect(sinApuntar(...[10, 20, 30, 10, 20, 30].map(pon))).toContain(
      'los apuntes 7, 8, 9, 10, 11 y 12, que',
    );
    expect(sinApuntar(...[10, 20, 30, 10, 20, 30, 10].map(pon))).toContain(
      'y 7 apuntes que no habían llegado',
    );
  });

  it('por qué se vacía el registro, sin decir que todo se haya podido rehacer', () => {
    const { estado } = seguirHasta(configuracion({ pedidos: [pon(20)] }));
    const cerrar = (partida: EstadoDeAlmacen): string =>
      contado(hacer(hacer(partida, { tipo: 'poner-al-dia' }).estado, seguir));
    expect(cerrar(estado)).toBe(
      'En memoria no queda ninguna página con cambios, así que el apunte del registro se tira.',
    );
    expect(cerrar(seguirHasta(configuracion({ pedidos: [pon(20), pon(10)] })).estado)).toBe(
      'En memoria no queda ninguna página con cambios, así que los 2 apuntes del registro se tiran.',
    );
    const deGolpe = seguirHasta(configuracion({ controlCada: 2, deUnaVez: 5, pedidos: [pon(20), pon(50)] }));
    expect(contado(deGolpe)).toContain(
      'Punto de control: las páginas 2 y 3 pasan al disco. Los 2 apuntes del registro se tiran.',
    );
  });

  it('una fusión en la que no queda nada no dice que lo haya copiado', () => {
    const tira = (salen: readonly number[]): string =>
      motorDeAlmacen.narrar({
        tipo: 'tira',
        obra: {
          causa: 'fusion',
          desde: 0,
          hasta: 1,
          entran: [1, 2],
          salen,
          escrituras: 0,
          tiradas: 2,
          lapidas: 1,
          bytes: 0,
          llena: false,
        },
      }).texto;
    expect(tira([3])).toBe('Se borran las tablas 1 y 2. Lo que quedaba de ellas está en la tabla 3.');
    expect(tira([])).toBe('Se borran las tablas 1 y 2. De ellas no ha quedado nada.');
  });

  it('un volcado que pide el lector no dice que la memoria se haya llenado', () => {
    const alDia: AccionDeAlmacen = { tipo: 'poner-al-dia' };
    const volcar = (...pedidos: readonly Operacion[]): string =>
      contado(hacer(seguirHasta(configuracion({ motor: 'lsm', previas: [], pedidos })).estado, alDia));
    expect(volcar(pon(1))).toBe(
      'La escritura que hay en memoria va en orden a un archivo nuevo, la tabla 1: 512 bytes.',
    );
    expect(volcar(pon(1), pon(2))).toBe(
      'Las 2 escrituras que hay en memoria van en orden a un archivo nuevo, la tabla 1: 512 bytes.',
    );
    const llena = seguirHasta(configuracion({ motor: 'lsm', previas: [], pedidos: [1, 2, 3, 4].map(pon) }));
    expect(contado(llena)).toContain('La memoria se ha llenado. Las 4 escrituras que hay en memoria van');
  });

  it('un tramo en el hueco de una tabla cuesta una página, porque hasta leerla no se sabe', () => {
    const recorrido = seguirHasta(
      configuracion({ motor: 'lsm', previas: [10, 20, 40, 50], pedidos: [recorre(30, 35), recorre(60, 70)] }),
    );
    expect(contado(recorrido)).toContain('se lee una página y no hay ninguna clave de ese tramo.');
    expect(contado(recorrido)).toContain('no hace falta abrirla, porque sus claves no llegan hasta ahí.');
    expect(recorrido.estado.cuentas.leidasAlConsultar).toBe(1);
  });

  it('si no hay tablas, no manda a buscar en ellas', () => {
    const vacio = seguirHasta(configuracion({ motor: 'lsm', previas: [], pedidos: [lee(5)] }));
    expect(contado(vacio)).toBe(
      'Entre las escrituras de la memoria no hay nada de lo que se busca, y todavía no hay ninguna tabla. Sin leer nada del disco, se contesta que la clave 5 no está.',
    );
  });
});

describe('las tablas de un nivel', () => {
  it('no se pisan aunque una quepa en el hueco entre dos de las que bajan', () => {
    const libre = escenariosDeAlmacen.find(({ id }) => id === 'libre')?.comparar?.configuracion;
    if (libre === undefined) throw new Error('Falta la escena libre');
    let { estado } = seguirHasta(libre);
    for (const clave of [0, 0, 25]) {
      const pedida = hacer(estado, { tipo: 'pedir', operacion: pon(clave) }).estado;
      ({ estado } = seguirHasta(hacer(seguirHasta(pedida).estado, { tipo: 'poner-al-dia' }).estado));
      expect(rotas(estado)).toEqual([]);
    }
  });
});

describe('el guion', () => {
  it('ocurre cuando se han dado sus pasos, y pedir algo no cuenta', () => {
    const { estado } = hacer(
      configuracion({ pedidos: [pon(20)], guion: [{ tras: 2, accion: cortar }] }),
      seguir,
      { tipo: 'pedir', operacion: lee(10) },
    );
    expect(estado.guion).toEqual([{ tras: 1, accion: cortar }]);
    const despues = hacer(estado, seguir).estado;
    expect(motorDeAlmacen.alternativas?.(despues)).toEqual([cortar]);
    expect(hacer(despues, cortar).estado.guion).toEqual([]);
  });

  it('se salta lo que ya no se puede hacer', () => {
    const estado = iniciar(configuracion({ pedidos: [pon(20)], guion: [{ tras: 0, accion: encender }] }));
    expect(motorDeAlmacen.siguiente(estado)).toEqual(seguir);
  });
});

describe('las tres cuentas', () => {
  it('salen de los bytes y las páginas que se han movido', () => {
    const { estado } = seguirHasta(configuracion({ controlCada: 1, pedidos: [pon(20), lee(20), lee(60)] }));
    expect(bytesUtiles(estado)).toBe(600);
    expect(bytesEnDisco(estado)).toBe(3 * 512);
    expect(amplificaciones(estado)).toEqual({
      escritura: (536 + 512) / 100,
      lectura: 0.5,
      espacio: 1536 / 600,
    });
  });

  it('el registro también ocupa sitio', () => {
    const { estado } = seguirHasta(configuracion({ pedidos: [pon(20)] }));
    expect(bytesEnDisco(estado)).toBe(3 * 512 + 536);
    const { estado: lsm } = seguirHasta(
      configuracion({ motor: 'lsm', previas: [1, 2, 3, 4], pedidos: [pon(20), borra(1)] }),
    );
    expect(bytesEnDisco(lsm)).toBe(512 + 124 + 116);
    expect(bytesUtiles(lsm)).toBe(400);
  });

  it('sin nada con qué dividir no hay cuenta', () => {
    const estado = iniciar(configuracion({ previas: [] }));
    expect(amplificaciones(estado)).toEqual({ escritura: null, lectura: null, espacio: null });
    expect(motorDeAlmacen.examinar(estado, 'cuentas')?.valor).toBe(
      'todavía nada al escribir, todavía nada al leer, todavía nada de sitio',
    );
  });

  it('un apunte de una página pesa lo que la página', () => {
    const { datos } = seguirHasta(configuracion({ pedidos: [pon(20)] })).estado;
    const [apunte] = datos.registro;
    expect(apunte !== undefined && 'lsn' in apunte ? bytesDe(apunte, MEDIDAS) : 0).toBe(536);
  });
});

describe('las garantías notan cada estado estropeado', () => {
  const arbol = iniciar(configuracion());
  const lsm = iniciar(configuracion({ motor: 'lsm' }));

  it('si falta algo confirmado', () => {
    const masNueva = { clave: 20, version: 9, borra: false };
    const otra = arbol.confirmadas.map((una) => (una.clave === 20 ? masNueva : una));
    expect(rotas({ ...arbol, confirmadas: otra })).toEqual([NADA_SE_PIERDE]);
    // Que haya algo de más no es un fallo: el apunte pudo llegar al disco y la luz irse antes de contestar.
    expect(rotas({ ...lsm, confirmadas: lsm.confirmadas.slice(1) })).toEqual([]);
    const borrada = arbol.confirmadas.map((una) =>
      una.clave === 20 ? { ...una, version: 9, borra: true } : una,
    );
    expect(rotas({ ...arbol, confirmadas: borrada })).toEqual([NADA_SE_PIERDE]);
  });

  it('pero no se pregunta nada mientras está apagado o recuperándose', () => {
    expect(rotas({ ...arbol, confirmadas: [], luz: false })).toEqual([]);
    expect(rotas({ ...arbol, confirmadas: [], tarea: { tipo: 'recupera', apuntes: 1 } })).toEqual([]);
  });

  it('si una consulta se contestó mal', () => {
    expect(rotas({ ...arbol, equivocadas: [{ clave: 1, version: 2, debia: null }] })).toEqual([
      ULTIMA_VERSION,
    ]);
  });

  it('si una página del disco va por delante del registro', () => {
    if (arbol.datos.clase !== 'arbol') throw new Error('Tenía que ser un árbol');
    const { datos } = arbol;
    const [primera] = Object.values(datos.disco);
    if (primera === undefined || primera === null) throw new Error('Falta la raíz');
    const disco = { ...datos.disco, 1: { ...primera, lsn: 99 } };
    expect(rotas({ ...arbol, datos: { ...datos, disco } })).toEqual([REGISTRO_DELANTE]);
    // Una hoja donde tenía que haber una rama deja las demás a otra altura.
    const torcido = { ...datos.disco, 3: { tipo: 'rama', id: 3, lsn: 0, claves: [], hijos: [2] } } as const;
    expect(rotas({ ...arbol, datos: { ...datos, disco: torcido } })).toContain(ARBOL_BIEN);
  });

  it('si dos tablas de un nivel se pisan', () => {
    if (lsm.datos.clase !== 'lsm') throw new Error('Tenía que ser un LSM');
    const escritura = { clave: 10, version: 1, borra: false };
    const archivos = { 1: { id: 1, celdas: [escritura] }, 2: { id: 2, celdas: [escritura] } };
    const datos = { ...lsm.datos, archivos, manifiesto: [[], [1, 2]] };
    expect(rotas({ ...lsm, datos })).toContain(TABLAS_BIEN);
    const enTandas = { ...lsm.escena, forma: { ...FORMA, politica: 'tamanos' } } as const;
    expect(rotas({ ...lsm, datos, escena: enTandas })).not.toContain(TABLAS_BIEN);
  });
});

describe('al árbol se le exige estar bien mientras no pueda torcerse', () => {
  const seExige = (estado: EstadoDeAlmacen): boolean | undefined =>
    motorDeAlmacen.invariantes.find(({ nombre }) => nombre === ARBOL_BIEN)?.exigible?.(estado);
  const aMedias: AccionDeAlmacen = { tipo: 'cortar-la-luz', aMedias: true };
  const escribirRaiz: AccionDeAlmacen = { tipo: 'escribir-pagina', pagina: RAIZ };
  const confirmando = ({ tarea }: EstadoDeAlmacen): boolean => tarea?.tipo === 'confirma';
  /** Con la escritura ya confirmada, lo siguiente es llevar su página al disco. */
  const tocaLaPagina =
    (clave: number) =>
    ({ confirmadas, version }: EstadoDeAlmacen): boolean =>
      confirmadas.some((una) => una.clave === clave && una.version === version);

  it('se rompe una hoja y las demás siguen en su sitio', () => {
    const partida = configuracion({
      quitadas: ['guardar-la-pagina-entera'],
      controlCada: 1,
      pedidos: [pon(20)],
    });
    const { estado } = hacer(seguirHasta(partida, tocaLaPagina(20)).estado, aMedias, encender);
    const { estado: vuelto } = seguirHasta(estado);
    expect(Object.values(vuelto.datos.clase === 'arbol' ? vuelto.datos.disco : {})).toContain(null);
    expect([seExige(vuelto), rotas(vuelto)]).toEqual([true, [NADA_SE_PIERDE]]);
  });

  it('se rompe una hoja en cada corte hasta que no queda ninguna', () => {
    const partida = configuracion({
      quitadas: ['guardar-la-pagina-entera'],
      controlCada: 1,
      pedidos: [pon(20), pon(50)],
    });
    const { estado: una } = hacer(seguirHasta(partida, tocaLaPagina(20)).estado, aMedias, encender);
    const { estado: otra } = hacer(seguirHasta(una, tocaLaPagina(50)).estado, aMedias, encender);
    const { estado } = seguirHasta(otra);
    expect([seExige(una), seExige(estado)]).toEqual([true, false]);
    expect(rotas(estado)).toEqual([NADA_SE_PIERDE, ARBOL_BIEN]);
  });

  it('se rompe la única página y no queda árbol', () => {
    const partida = configuracion({
      quitadas: ['guardar-la-pagina-entera'],
      controlCada: 1,
      previas: [20, 10],
      pedidos: [pon(20)],
    });
    const { estado } = hacer(seguirHasta(partida, tocaLaPagina(20)).estado, aMedias, encender);
    const { estado: vuelto } = seguirHasta(estado);
    expect([seExige(vuelto), rotas(vuelto)]).toEqual([false, [NADA_SE_PIERDE, ARBOL_BIEN]]);
  });

  it('una rama llega al disco sin apuntarse y sus hojas no', () => {
    const partida = configuracion({
      quitadas: ['apuntar-antes-de-escribir-la-pagina'],
      previas: [10, 20, 30, 40],
      pedidos: [pon(50)],
    });
    const { estado: antes } = hacer(seguirHasta(partida, confirmando).estado, escribirRaiz);
    expect([seExige(antes), rotas(antes)]).toEqual([true, [REGISTRO_DELANTE]]);
    const { estado: vuelto } = seguirHasta(hacer(antes, cortar, encender).estado);
    expect(seExige(vuelto)).toBe(false);
    expect(rotas(vuelto)).toEqual([NADA_SE_PIERDE, REGISTRO_DELANTE, ARBOL_BIEN]);
  });

  it('con una sola hoja sana, un corte no la tuerce', () => {
    const partida = configuracion({
      quitadas: ['apuntar-antes-de-escribir-la-pagina'],
      previas: [10, 20],
      pedidos: [pon(20)],
    });
    const { estado } = hacer(seguirHasta(partida, confirmando).estado, escribirRaiz, cortar, encender);
    expect([seExige(estado), rotas(estado)]).toEqual([true, [REGISTRO_DELANTE]]);
  });

  it('un LSM no tiene árbol que torcer', () => {
    const { estado } = hacer(configuracion({ motor: 'lsm', quitadas: REGLAS }), cortar, encender);
    expect([seExige(estado), rotas(estado)]).toEqual([true, []]);
  });
});

describe('quitar una regla y probar a cortar en cada paso', () => {
  const busqueda = (configuracionDe: ConfiguracionDeAlmacen) =>
    caminoMasCorto(
      motorDeAlmacen,
      {
        id: 'busqueda',
        titulo: '',
        invitacion: '',
        configuracion: configuracionDe,
        horizonte: 60,
        fotogramas: [0],
      },
      (estado) => rotas(estado).length > 0,
      { claveDe, maximo: 10_000 },
    );

  it('con todas las reglas no hay ningún momento malo', { timeout: 60_000 }, () => {
    expect(busqueda(conCortes([])).clase).toBe('no-existe');
    expect(busqueda(conCortesEnLsm([])).clase).toBe('no-existe');
  });

  it.each([
    ['apuntar-antes-de-contestar', NADA_SE_PIERDE],
    ['guardar-la-pagina-entera', NADA_SE_PIERDE],
  ] as const)('en el árbol, sin «%s»', (regla, rota) => {
    const encontrada = busqueda(conCortes([regla]));
    if (encontrada.clase !== 'encontrado') throw new Error('No se ha encontrado');
    const { estado } = hacer(conCortes([regla]), ...encontrada.historia.camino);
    expect(rotas(estado)).toContain(rota);
  });

  it.each([
    ['apuntar-antes-de-contestar', NADA_SE_PIERDE],
    ['estrenar-antes-de-tirar', NADA_SE_PIERDE],
  ] as const)('en el LSM, sin «%s»', (regla, rota) => {
    const encontrada = busqueda(conCortesEnLsm([regla]));
    if (encontrada.clase !== 'encontrado') throw new Error('No se ha encontrado');
    const { estado } = hacer(conCortesEnLsm([regla]), ...encontrada.historia.camino);
    expect(rotas(estado)).toContain(rota);
  });

  it('en el árbol, una página que llega al disco antes que su apunte', () => {
    const encontrada = busqueda(conCortes(['apuntar-antes-de-escribir-la-pagina']));
    if (encontrada.clase !== 'encontrado') throw new Error('No se ha encontrado');
    const [ultimo] = encontrada.historia.camino.slice(-1);
    expect(ultimo).toEqual({ tipo: 'escribir-pagina', pagina: 2 });
    const { estado } = hacer(
      conCortes(['apuntar-antes-de-escribir-la-pagina']),
      ...encontrada.historia.camino,
    );
    expect(rotas(estado)).toEqual([REGISTRO_DELANTE]);
    expect(rotas(hacer(estado, cortar, encender).estado)).toEqual([REGISTRO_DELANTE]);
  });

  it('y con dos cortes, eso hace que se pierda una escritura confirmada', () => {
    const conDos = (quitadas: ConfiguracionDeAlmacen['quitadas']): Recorrido => {
      const partida = configuracion({ previas: [10, 20, 30], quitadas, pedidos: [pon(20)] });
      const primero = hacer(
        partida,
        seguir,
        seguir,
        { tipo: 'escribir-pagina', pagina: RAIZ },
        cortar,
        encender,
      );
      const tras = seguirHasta({ ...primero.estado, pedidos: [pon(30)] });
      return seguirHasta(hacer(tras.estado, cortar, encender).estado);
    };
    const sin = conDos(['apuntar-antes-de-escribir-la-pagina']);
    expect(sin.estado.confirmadas.at(-1)).toEqual({ clave: 30, version: 5, borra: false });
    expect(visible(sin.estado, 30)).toBe(3);
    expect(rotas(sin.estado)).toContain(NADA_SE_PIERDE);
    expect(contado(sin)).toBe(
      'Se lee el apunte 4, la clave 30, y no se repite: por su número, la página ya lo lleva.',
    );
    expect(visible(conDos([]).estado, 30)).toBe(5);
  });
});
