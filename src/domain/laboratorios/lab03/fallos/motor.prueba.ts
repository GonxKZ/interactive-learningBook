import { describe, expect, it } from 'vitest';
import {
  configurar,
  motorDeFallos as motor,
  type AccionDeFallos,
  type ConfiguracionDeFallos,
  type EstadoDeFallos,
  type Orden,
  type Region,
} from './motor.ts';
import { comprometidas, proporcional, reservadas, residentes } from './consultas.ts';

const P = 0x7_f3a0_0000;
const anonima = (resto: Partial<Region> = {}): Region => ({
  nombre: 'datos',
  inicio: P,
  paginas: 4,
  archivo: null,
  compartida: false,
  escribir: true,
  ...resto,
});
const delArchivo = (resto: Partial<Region> = {}): Region =>
  anonima({ nombre: 'mapa', inicio: P + 0x1000, archivo: { nombre: 'notas.txt', desde: 0 }, ...resto });
const NOTAS = { nombre: 'notas.txt', paginas: ['uno', 'dos', 'tres', 'cuatro'] };

const reservar = (region: Region, proceso = 'A'): Orden => ({ tipo: 'reservar', proceso, region });
const leer = (pagina: number, proceso = 'A'): Orden => ({ tipo: 'leer', proceso, pagina });
const escribir = (pagina: number, contenido: string, proceso = 'A'): Orden => ({
  tipo: 'escribir',
  proceso,
  pagina,
  contenido,
});
const fork: Orden = { tipo: 'fork', proceso: 'A', hijo: 'B' };

const partir = (guion: readonly Orden[], resto: Partial<ConfiguracionDeFallos> = {}): EstadoDeFallos =>
  motor.iniciar(configurar({ procesos: ['A'], guion, ...resto }));
function hastaElFinal(estado: EstadoDeFallos): EstadoDeFallos {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    actual = motor.reducir(actual, accion).estado;
  }
  return actual;
}
const correr = (guion: readonly Orden[], resto: Partial<ConfiguracionDeFallos> = {}): EstadoDeFallos =>
  hastaElFinal(partir(guion, resto));
function pasos(estado: EstadoDeFallos): readonly string[] {
  const tipos: string[] = [];
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    const paso = motor.reducir(actual, accion);
    tipos.push(...paso.sucesos.map(({ tipo }) => tipo));
    actual = paso.estado;
  }
  return tipos;
}
const enUso = ({ marcos }: EstadoDeFallos): number => marcos.filter((marco) => marco !== null).length;
const queLeyo = ({ hechos }: EstadoDeFallos) => hechos.map(({ contenido }) => contenido);

describe('reservar', () => {
  it('no gasta ningún marco: solo promete direcciones', () => {
    const estado = correr([reservar(anonima({ paginas: 1000 }))], { compromiso: 'siempre' });
    expect([reservadas(estado, 'A'), comprometidas(estado), residentes(estado, 'A'), enUso(estado)]).toEqual([
      1000, 1000, 0, 0,
    ]);
  });
  it('solo compromete lo que alguien podría llenar: lo privado que se puede escribir y lo anónimo compartido', () => {
    const compromete = (region: Region) => comprometidas(correr([reservar(region)], { archivos: [NOTAS] }));
    expect(compromete(anonima())).toBe(4);
    expect(compromete(anonima({ escribir: false }))).toBe(0);
    expect(compromete(anonima({ compartida: true }))).toBe(4);
    expect(compromete(delArchivo())).toBe(4);
    expect(compromete(delArchivo({ escribir: false }))).toBe(0);
    expect(compromete(delArchivo({ compartida: true }))).toBe(0);
  });
  it('fork compromete otra vez lo privado, y lo compartido no', () => {
    expect(comprometidas(correr([reservar(anonima()), fork]))).toBe(8);
    expect(comprometidas(correr([reservar(anonima({ compartida: true })), fork]))).toBe(4);
  });
  it('sin sobrecompromiso, una reserva que no cabe se rechaza; con él, se acepta', () => {
    const guion = [reservar(anonima({ paginas: 20 }))];
    const regiones = (compromiso: ConfiguracionDeFallos['compromiso']) =>
      correr(guion, { compromiso, marcos: 16 }).procesos[0]?.regiones.length;
    expect([regiones('nunca'), regiones('segun'), regiones('siempre')]).toEqual([0, 0, 1]);
    const dos = [
      reservar(anonima({ paginas: 10 })),
      reservar(anonima({ nombre: 'otra', inicio: P + 100, paginas: 10 })),
    ];
    expect(correr(dos, { compromiso: 'nunca' }).procesos[0]?.regiones).toHaveLength(1);
    expect(correr(dos, { compromiso: 'segun' }).procesos[0]?.regiones).toHaveLength(2);
  });
});

describe('el compromiso de `fork`', () => {
  const dosDeDiez = [
    reservar(anonima({ paginas: 10 })),
    reservar(anonima({ nombre: 'otra', inicio: P + 100, paginas: 10 })),
  ];
  const procesos = (compromiso: ConfiguracionDeFallos['compromiso'], marcos: number) =>
    correr([...dosDeDiez, fork], { compromiso, marcos }).procesos.length;
  it('mirando cada petición por separado, fork no se rechaza aunque la suma no quepa', () => {
    expect(procesos('segun', 16)).toBe(2);
  });
  it('sin sobrecompromiso hay que poder pagar las dos copias enteras', () => {
    expect([procesos('nunca', 39), procesos('nunca', 40)]).toEqual([1, 2]);
    const { sucesos } = motor.reducir(correr(dosDeDiez, { compromiso: 'nunca', marcos: 39 }), {
      tipo: 'mandar',
      orden: fork,
    });
    expect(sucesos).toEqual([
      { tipo: 'sin-compromiso', proceso: 'A', paginas: 20, prometidas: 20, limite: 39, para: 'fork' },
    ]);
  });
});

describe('memoria anónima', () => {
  it('la primera escritura es un fallo menor que llena un marco de ceros', () => {
    const inicio = partir([reservar(anonima()), escribir(P + 1, 'hola'), escribir(P + 1, 'adiós')]);
    expect(pasos(inicio)).toEqual([
      'reserva',
      'falla',
      'region-encontrada',
      'marco-conseguido',
      'enchufa',
      'acceso-directo',
      'acceso-directo',
    ]);
    const { cuentas, procesos } = hastaElFinal(inicio);
    expect(cuentas).toMatchObject({ menores: 1, mayores: 0, aCero: 1, copias: 0 });
    expect(procesos[0]).toMatchObject({ menores: 1, mayores: 0 });
  });
  it('leer antes de escribir cuesta dos fallos: el primero presta la página de ceros', () => {
    const leida = correr([reservar(anonima()), leer(P)]);
    expect([queLeyo(leida), residentes(leida, 'A'), enUso(leida)]).toEqual([['ceros'], 0, 0]);
    const escrita = correr([reservar(anonima()), leer(P), escribir(P, 'x')]);
    expect(escrita.hechos.map(({ fallo, origen }) => [fallo, origen])).toEqual([
      ['menor', 'ceros-prestada'],
      ['menor', 'a-cero'],
    ]);
    expect([residentes(escrita, 'A'), escrita.cuentas.copias]).toEqual([1, 0]);
  });
  it('MADV_DONTNEED devuelve los marcos, y la próxima lectura encuentra ceros', () => {
    const estado = correr([
      reservar(anonima()),
      escribir(P, 'x'),
      escribir(P + 1, 'y'),
      { tipo: 'olvidar', proceso: 'A', pagina: P, cuantas: 1 },
      leer(P),
      leer(P + 1),
    ]);
    expect(queLeyo(estado).slice(-2)).toEqual(['ceros', 'y']);
    expect(enUso(estado)).toBe(1);
  });
  it('munmap lo devuelve todo, y después la dirección ya no es de nadie', () => {
    const estado = correr([
      reservar(anonima()),
      escribir(P, 'x'),
      { tipo: 'soltar', proceso: 'A', region: 'datos' },
      leer(P),
    ]);
    expect([enUso(estado), reservadas(estado, 'A'), estado.procesos[0]?.senal]).toEqual([0, 0, 'SIGSEGV']);
  });
});

describe('accesos que no se pueden hacer', () => {
  it.each([
    ['sin región', [leer(P)], 'SIGSEGV'],
    ['escribir en solo lectura', [reservar(anonima({ escribir: false })), escribir(P, 'x')], 'SIGSEGV'],
    ['más allá del final del archivo', [reservar(delArchivo({ paginas: 6 })), leer(P + 0x1004)], 'SIGBUS'],
  ] as const)('%s: no cuenta como fallo y llega una señal', (_, guion, senal) => {
    const { procesos, cuentas, hechos } = correr(guion, { archivos: [NOTAS] });
    expect(procesos[0]?.senal).toBe(senal);
    expect(cuentas).toMatchObject({ menores: 0, mayores: 0 });
    expect(hechos.at(-1)).toMatchObject({ contenido: null, senal });
  });
  it('el proceso termina y devuelve sus marcos', () => {
    const estado = correr([reservar(anonima()), escribir(P, 'x'), leer(P + 100), escribir(P, 'y')]);
    expect([enUso(estado), estado.hechos.length]).toEqual([0, 2]);
  });
});

describe('fork', () => {
  it('no copia ninguna página, y quien escribe primero se lleva la copia', () => {
    const guion = [reservar(anonima()), escribir(P, 'x'), escribir(P + 1, 'y'), fork];
    const antes = correr(guion);
    expect([enUso(antes), residentes(antes, 'B'), proporcional(antes, 'B'), antes.cuentas.copias]).toEqual([
      2, 2, 1, 0,
    ]);
    const hijo = correr([...guion, escribir(P, 'del hijo', 'B'), leer(P), leer(P, 'B')]);
    expect([enUso(hijo), hijo.cuentas.copias, queLeyo(hijo).slice(-2)]).toEqual([3, 1, ['x', 'del hijo']]);
  });
  it('el otro también falla al escribir, pero ya no copia: la página ha quedado para él solo', () => {
    const { hechos, cuentas } = correr([
      reservar(anonima()),
      escribir(P, 'x'),
      fork,
      escribir(P, 'del hijo', 'B'),
      escribir(P, 'del padre'),
    ]);
    expect(hechos.slice(-2).map(({ fallo, origen }) => [fallo, origen])).toEqual([
      ['menor', 'copia'],
      ['menor', 'propia'],
    ]);
    expect(cuentas.copias).toBe(1);
  });
  it('el hijo no hereda las líneas de una región en la que nadie ha escrito', () => {
    const estado = correr([reservar(delArchivo()), leer(P + 0x1000), fork], { archivos: [NOTAS] });
    expect([residentes(estado, 'A'), residentes(estado, 'B')]).toEqual([1, 0]);
  });
  it('copiándolo todo en el momento, se copian también las páginas que nadie va a tocar', () => {
    const guion = [reservar(anonima()), escribir(P, 'x'), escribir(P + 1, 'y'), fork, escribir(P, 'z', 'B')];
    const { cuentas, hechos } = correr(guion, { fork: 'todo' });
    expect([cuentas.copias, hechos.at(-1)?.fallo]).toEqual([2, null]);
  });
  it('copiándolo todo, si no hay marcos para la copia no nace nadie y no se toca nada', () => {
    const inicio = correr([reservar(anonima()), escribir(P, 'x'), escribir(P + 1, 'y')], {
      fork: 'todo',
      marcos: 3,
      compromiso: 'siempre',
    });
    const { estado, sucesos } = motor.reducir(inicio, { tipo: 'mandar', orden: fork });
    expect(sucesos).toEqual([{ tipo: 'fork-sin-sitio', proceso: 'A', hacenFalta: 2, hay: 1 }]);
    expect(estado).toEqual(inicio);
  });
  it('copiándolo todo, cada página del hijo va a un marco distinto, aunque haya que recuperar alguno', () => {
    const estado = correr([reservar(anonima()), escribir(P, 'x'), escribir(P + 1, 'y'), fork], {
      fork: 'todo',
      marcos: 4,
      archivos: [{ ...NOTAS, enMemoria: [0, 1] }],
    });
    expect([enUso(estado), residentes(estado, 'A'), residentes(estado, 'B')]).toEqual([4, 2, 2]);
    expect(proporcional(estado, 'B')).toBe(2);
  });
  it('si fork no quitara el permiso de escritura, lo del hijo aparecería en el padre', () => {
    const guion = [reservar(anonima()), escribir(P, 'x'), fork, escribir(P, 'del hijo', 'B'), leer(P)];
    expect(queLeyo(correr(guion, { protegerAlCopiar: false })).at(-1)).toBe('del hijo');
  });
  it('la memoria compartida se sigue viendo desde los dos', () => {
    const guion = [
      reservar(anonima({ compartida: true })),
      escribir(P, 'x'),
      fork,
      escribir(P, 'del hijo', 'B'),
      leer(P),
    ];
    const estado = correr(guion);
    expect([queLeyo(estado).at(-1), enUso(estado)]).toEqual(['del hijo', 1]);
  });
});

describe('archivos proyectados', () => {
  const con = { archivos: [NOTAS] };
  const enCache = { archivos: [{ ...NOTAS, enMemoria: [0, 1, 2, 3] }] };
  const M = P + 0x1000;
  it('si la página no está en la memoria, el fallo es mayor y se lee del disco', () => {
    const { cuentas, hechos } = correr([reservar(delArchivo()), leer(M + 1), leer(M + 1)], con);
    expect(cuentas).toMatchObject({ mayores: 1, menores: 0, lecturasDeDisco: 1 });
    expect(hechos.map(({ fallo, contenido }) => [fallo, contenido])).toEqual([
      ['mayor', 'dos'],
      [null, 'dos'],
    ]);
  });
  it('si ya estaba, es menor, y Linux enchufa de paso las vecinas', () => {
    const estado = correr([reservar(delArchivo()), leer(M), leer(M + 1), leer(M + 3)], enCache);
    expect([estado.cuentas.menores, residentes(estado, 'A')]).toEqual([1, 4]);
    const una = correr([reservar(delArchivo()), leer(M), leer(M + 1), leer(M + 3)], {
      ...enCache,
      alrededor: 1,
    });
    expect([una.cuentas.menores, residentes(una, 'A')]).toEqual([3, 3]);
  });
  it('las vecinas son las de su grupo de 16, no las de más allá', () => {
    const largo = {
      nombre: 'notas.txt',
      paginas: Array.from({ length: 24 }, (_, i) => `${i}`),
      enMemoria: [15, 16, 17],
    };
    const estado = correr([reservar(delArchivo({ paginas: 24 })), leer(M + 16)], {
      archivos: [largo],
      marcos: 24,
    });
    expect(Object.keys(estado.procesos[0]?.tabla ?? {}).toSorted()).toEqual([String(M + 16), String(M + 17)]);
  });
  it.each([
    ['a mitad de un grupo, la ventana empieza donde empieza la región', 10, 5, 10, 25],
    ['al principio de un grupo, la ventana es el grupo', 16, 3, 16, 31],
    ['en el segundo grupo, la ventana es ese grupo', 10, 8, 16, 31],
    ['cerca del final de una tabla, la ventana no pasa a la siguiente', 505, 1, 505, 511],
    ['nada más empezar otra tabla, la ventana empieza con ella', 505, 9, 512, 527],
  ])('%s', (_, inicio, leida, primera, ultima) => {
    const largo = {
      nombre: 'notas.txt',
      paginas: Array.from({ length: 40 }, (__, i) => `${i}`),
      enMemoria: Array.from({ length: 40 }, (__, i) => i),
    };
    const region = delArchivo({ inicio: P + inicio, paginas: 40 });
    const estado = correr([reservar(region), leer(P + inicio + leida)], { archivos: [largo], marcos: 40 });
    const apuntadas = Object.keys(estado.procesos[0]?.tabla ?? {}).map((pagina) => Number(pagina) - P);
    expect([Math.min(...apuntadas), Math.max(...apuntadas), apuntadas.length]).toEqual([
      primera,
      ultima,
      ultima - primera + 1,
    ]);
  });
  it('en privado, lo escrito se queda en el proceso y el archivo no se entera', () => {
    const guion = [
      reservar(delArchivo()),
      escribir(M, 'mío'),
      reservar(delArchivo({ nombre: 'otra', inicio: M + 100 })),
      leer(M + 100),
      leer(M),
    ];
    const estado = correr(guion, enCache);
    expect(queLeyo(estado)).toEqual(['mío', 'uno', 'mío']);
    expect(estado.cuentas.copias).toBe(1);
  });
  it('en compartido, se escribe en la página de la caché, y queda sucia', () => {
    const estado = correr(
      [reservar(delArchivo({ compartida: true })), leer(M), escribir(M, 'para todos')],
      enCache,
    );
    expect(estado.hechos.map(({ fallo }) => fallo)).toEqual(['menor', 'menor']);
    expect(estado.marcos.filter((marco) => marco?.sucio === true)).toMatchObject([
      { contenido: 'para todos' },
    ]);
    expect(estado.disco['notas.txt']?.[0]).toBe('uno');
  });
  it('lo que lee otro programa se queda en la memoria para todos', () => {
    const estado = correr(
      [{ tipo: 'leer-de-fuera', archivo: 'notas.txt', pagina: 2 }, reservar(delArchivo()), leer(M + 2)],
      con,
    );
    expect(estado.cuentas).toMatchObject({ lecturasDeDisco: 1, menores: 1, mayores: 0 });
  });
});

describe('copiar de la caché con la memoria llena', () => {
  it('no se puede recuperar el marco del que se está copiando', () => {
    const estado = correr([reservar(delArchivo()), escribir(P + 0x1000, 'mío')], {
      marcos: 1,
      archivos: [NOTAS],
      compromiso: 'siempre',
    });
    expect(estado.hechos.at(-1)).toMatchObject({ contenido: null, senal: 'SIGKILL' });
    expect(estado.procesos[0]?.senal).toBe('SIGKILL');
    expect(estado.cache['notas.txt']).toEqual({ 0: 0 });
  });
});

describe('PSS', () => {
  it('reparte cada marco entre los que lo usan, y la suma es lo que se ocupa de verdad', () => {
    const guion = [reservar(anonima()), escribir(P, 'x'), escribir(P + 1, 'y'), fork, escribir(P, 'z', 'B')];
    const estado = correr(guion);
    expect(['A', 'B'].map((proceso) => [residentes(estado, proceso), proporcional(estado, proceso)])).toEqual(
      [
        [2, 1.5],
        [2, 1.5],
      ],
    );
    expect(enUso(estado)).toBe(3);
  });
});

describe('cuando se acaban los marcos', () => {
  it('primero se suelta lo que se puede volver a leer del disco', () => {
    const estado = correr([reservar(anonima()), escribir(P, 'x'), escribir(P + 1, 'y')], {
      marcos: 2,
      compromiso: 'siempre',
      archivos: [{ ...NOTAS, enMemoria: [0] }],
    });
    expect(estado.cache['notas.txt']).toEqual({});
    expect(residentes(estado, 'A')).toBe(2);
    expect(estado.cuentas).toMatchObject({ lecturasDeDisco: 0, escriturasEnDisco: 0 });
  });
  it('lo que alguien cambió en un archivo se escribe en el disco antes de soltarlo, y se suelta lo último', () => {
    const M = P + 0x1000;
    const guion = [
      reservar(delArchivo({ compartida: true })),
      escribir(M, 'cambiada'),
      { tipo: 'soltar', proceso: 'A', region: 'mapa' },
      { tipo: 'leer-de-fuera', archivo: 'notas.txt', pagina: 1 },
      reservar(anonima({ paginas: 2 })),
      escribir(P, 'x'),
    ] as const satisfies readonly Orden[];
    const una = correr(guion, { marcos: 2, archivos: [NOTAS] });
    expect(una.cache['notas.txt']).toEqual({ 0: 0 });
    expect(una.disco['notas.txt']?.[0]).toBe('uno');
    const dos = correr([...guion, escribir(P + 1, 'y')], { marcos: 2, archivos: [NOTAS] });
    expect(dos.cache['notas.txt']).toEqual({});
    expect(dos.disco['notas.txt']).toEqual(['cambiada', 'dos', 'tres', 'cuatro']);
    expect(dos.cuentas.escriturasEnDisco).toBe(1);
  });
  it('si no queda nada que soltar, el sistema operativo termina el proceso que más ocupa', () => {
    const guion = [
      reservar(anonima()),
      escribir(P, 'x'),
      fork,
      escribir(P + 1, 'y', 'B'),
      escribir(P + 2, 'z', 'B'),
      escribir(P + 3, 'w'),
    ];
    const estado = correr(guion, { marcos: 3, compromiso: 'siempre' });
    expect(estado.procesos.map(({ nombre, senal }) => [nombre, senal])).toEqual([
      ['A', null],
      ['B', 'SIGKILL'],
    ]);
    expect(estado.hechos.at(-1)).toMatchObject({ proceso: 'A', contenido: 'w' });
  });
  it('si al buscar un marco termina el que compartía la página, no se queda ningún marco perdido', () => {
    const guion = [
      reservar(anonima()),
      escribir(P, 'x'),
      fork,
      escribir(P + 1, 'y', 'B'),
      escribir(P, 'mía'),
    ];
    const estado = correr(guion, { marcos: 2, compromiso: 'siempre' });
    expect(estado.procesos.map(({ senal }) => senal)).toEqual([null, 'SIGKILL']);
    expect([enUso(estado), residentes(estado, 'A')]).toEqual([1, 1]);
  });
});

describe('lo que no procede', () => {
  it.each<[string, AccionDeFallos]>([
    ['nada-que-hacer', { tipo: 'paso' }],
    ['nada-que-hacer', { tipo: 'orden-entera' }],
    ['proceso-desconocido', { tipo: 'mandar', orden: leer(P, 'Z') }],
    ['nombre-usado', { tipo: 'mandar', orden: { tipo: 'fork', proceso: 'A', hijo: 'A' } }],
    ['region-desconocida', { tipo: 'mandar', orden: { tipo: 'soltar', proceso: 'A', region: 'nada' } }],
    ['region-imposible', { tipo: 'mandar', orden: reservar(anonima({ paginas: 0 })) }],
    ['region-imposible', { tipo: 'mandar', orden: reservar(anonima({ inicio: -1 })) }],
    ['region-imposible', { tipo: 'mandar', orden: reservar(anonima({ paginas: 4097 })) }],
    ['nombre-imposible', { tipo: 'mandar', orden: reservar(anonima({ nombre: 'Mi región' })) }],
    ['nombre-imposible', { tipo: 'mandar', orden: { tipo: 'fork', proceso: 'A', hijo: 'hijo' } }],
    ['pagina-imposible', { tipo: 'mandar', orden: leer(-1) }],
    ['pagina-imposible', { tipo: 'mandar', orden: { tipo: 'olvidar', proceso: 'A', pagina: P, cuantas: 0 } }],
    ['archivo-desconocido', { tipo: 'mandar', orden: { tipo: 'leer-de-fuera', archivo: 'otro', pagina: 0 } }],
    ['archivo-desconocido', { tipo: 'mandar', orden: reservar(delArchivo()) }],
  ])('%s deja el estado como estaba', (motivo, accion) => {
    const inicio = partir([]);
    expect(motor.reducir(inicio, accion)).toEqual({
      estado: inicio,
      sucesos: [{ tipo: 'no-procede', motivo }],
    });
  });
  it('se puede pedir la penúltima página de los 47 bits de un proceso, y la última no', () => {
    const pedir = (pagina: number) =>
      motor.reducir(partir([]), { tipo: 'mandar', orden: leer(pagina) }).sucesos;
    const imposible = { tipo: 'no-procede', motivo: 'pagina-imposible' };
    expect(pedir(0x7_ffff_fffe)).not.toContainEqual(imposible);
    expect(pedir(0x7_ffff_ffff)).toEqual([imposible]);
  });
  it('dos regiones no pueden pisarse ni llamarse igual', () => {
    const estado = correr([reservar(anonima())]);
    const mandar = (region: Region) =>
      motor.reducir(estado, { tipo: 'mandar', orden: reservar(region) }).sucesos;
    expect(mandar(anonima({ nombre: 'otra', inicio: P + 3 }))).toEqual([
      { tipo: 'no-procede', motivo: 'region-encima' },
    ]);
    expect(mandar(anonima({ inicio: P + 50 }))).toEqual([{ tipo: 'no-procede', motivo: 'nombre-usado' }]);
  });
  it('un proceso que ha terminado con una señal no hace nada más, y el que termina él solo desaparece', () => {
    const despuesDe = (orden: Orden) =>
      motor.reducir(correr([orden]), { tipo: 'mandar', orden: leer(P) }).sucesos;
    expect(despuesDe(leer(P))).toEqual([{ tipo: 'no-procede', motivo: 'proceso-terminado' }]);
    expect(despuesDe({ tipo: 'terminar', proceso: 'A' })).toEqual([
      { tipo: 'no-procede', motivo: 'proceso-desconocido' },
    ]);
  });
  it('a mitad de un fallo no se puede mandar otra cosa', () => {
    const aMedias = motor.reducir(correr([reservar(anonima())]), { tipo: 'mandar', orden: leer(P) }).estado;
    expect(motor.reducir(aMedias, { tipo: 'mandar', orden: leer(P) }).sucesos).toEqual([
      { tipo: 'no-procede', motivo: 'a-medias' },
    ]);
  });
});

describe('un marco que usan varios desde `fork`', () => {
  it.each([
    [true, /sin que se copie antes/u],
    [false, /los demás verán lo que escriba/u],
  ])('con `protegerAlCopiar: %s` dice lo que pasará al escribir en él', (protegerAlCopiar, dice) => {
    const estado = correr([reservar(anonima()), escribir(P, 'uno'), fork], { protegerAlCopiar });
    const marco = estado.marcos.findIndex((uno) => uno?.contenido === 'uno');
    expect(motor.examinar(estado, `ram/marco-${marco}`)?.explicacion).toMatch(dice);
  });
});

describe('lo que se dice de una página que ya ha tenido otra vida', () => {
  const contarTodo = (guion: readonly Orden[]): string => {
    const textos: string[] = [];
    let estado = partir(guion);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      const paso = motor.reducir(estado, accion);
      textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
      ({ estado } = paso);
    }
    const piezas = estado.procesos.map(({ nombre }) =>
      motor.examinar(estado, `proceso-${nombre.toLowerCase()}/datos/pagina-0`),
    );
    return [...textos, ...piezas.map((una) => una?.explicacion ?? '')].join('\n');
  };
  const olvidar: Orden = { tipo: 'olvidar', proceso: 'A', pagina: P, cuantas: 1 };

  it('tras escribir y devolverla, no se dice que nadie haya escrito', () => {
    const dicho = contarTodo([reservar(anonima()), escribir(P, 'uno'), olvidar, leer(P)]);
    expect(dicho).toContain('página de ceros');
    expect(dicho).not.toMatch(/nadie ha escrito|primera vez/iu);
  });
  it('de un hijo que hereda la página de ceros no se dice que la haya leído', () => {
    const conPropias = [reservar(anonima()), escribir(P + 1, 'uno'), leer(P), fork];
    const dicho = contarTodo(conPropias);
    expect(dicho.split('\n').at(-1)).toContain('página de ceros');
    expect(dicho).not.toMatch(/la ha leído/iu);
  });
});

describe('lo que se dice va con lo que se ve al lado', () => {
  /** Lo que se cuenta al cumplir una orden entera. */
  const alMandar = (estado: EstadoDeFallos, orden: Orden): string => {
    const empezada = motor.reducir(estado, { tipo: 'mandar', orden });
    const seguida =
      empezada.estado.enCurso === null ? null : motor.reducir(empezada.estado, { tipo: 'orden-entera' });
    return [...empezada.sucesos, ...(seguida?.sucesos ?? [])]
      .map((suceso) => motor.narrar(suceso).texto)
      .join('\n');
  };
  const comun = anonima({ nombre: 'comun', inicio: P + 100, compartida: true });

  it('un fallo es menor porque no se ha leído del disco, aunque se haya escrito en él', () => {
    const notas = delArchivo({ compartida: true });
    const guion = [reservar(notas), escribir(notas.inicio, 'cambiada')];
    const soltada: Orden = { tipo: 'soltar', proceso: 'A', region: 'mapa' };
    const lleno = correr([...guion, soltada, reservar(anonima())], {
      archivos: [NOTAS],
      marcos: 1,
      compromiso: 'siempre',
    });
    const dicho = alMandar(lleno, escribir(P, 'hola'));
    expect(dicho).toContain('primero se escribe en el disco');
    expect(dicho).toContain('Es un fallo menor, porque no ha hecho falta leer nada del disco.');
  });

  it.each([
    ['segun', 'El proceso A pide 9 páginas de una vez y la memoria entera tiene 8 marcos.'],
    ['nunca', 'El proceso A pide 9 páginas, ya hay 4 prometidas y la memoria entera tiene 8 marcos.'],
  ] as const)('con el compromiso «%s», una negativa solo cuenta lo que se ha mirado', (compromiso, dice) => {
    const estado = correr([reservar(anonima())], { compromiso, marcos: 8 });
    expect(alMandar(estado, reservar(anonima({ nombre: 'otra', inicio: P + 50, paginas: 9 })))).toContain(
      dice,
    );
  });

  it('`fork` dice qué páginas no apunta, y solo si no hay ninguna dice que no hay nada que repartir', () => {
    const conComun = correr([reservar(comun), escribir(comun.inicio, 'hola')]);
    expect(alMandar(conComun, fork)).toBe(
      'Nace el proceso B, con las mismas regiones que A. Las páginas de `comun` no se apuntan en la tabla de B. Las encontrará él cuando las use, con un fallo.',
    );
    const conLasDos = correr([...[reservar(comun), reservar(anonima())], leer(comun.inicio), leer(P)]);
    expect(alMandar(conLasDos, fork)).toContain('Las páginas de `datos` y `comun` no se apuntan');
    const mezcla = correr([
      ...[reservar(comun), reservar(anonima()), leer(comun.inicio), escribir(P, 'mía')],
    ]);
    expect(alMandar(mezcla, fork)).toMatch(/usan el mismo marco.*Las páginas de `comun` no se apuntan/u);
    expect(alMandar(correr([reservar(comun)]), fork)).toContain('no hay ningún marco que repartir');
  });

  it('un segundo `fork` dice cuántas páginas pierden el permiso y por qué no son todas', () => {
    const tres = [0, 1, 2].map((indice) => escribir(P + indice, `la ${indice}`));
    const estado = correr([reservar(anonima()), ...tres, fork, escribir(P, 'cambiada')]);
    const dicho = alMandar(estado, { tipo: 'fork', proceso: 'A', hijo: 'C' });
    expect(dicho).toContain('los mismos 3 marcos');
    expect(dicho).toContain('el permiso de escribir en 1 página, porque en las demás no lo tenían.');
  });

  it('la ficha del fallo distingue lo que deja la región de lo que deja la tabla', () => {
    const estado = correr([reservar(anonima()), escribir(P, 'uno'), fork]);
    let { estado: actual } = motor.reducir(estado, { tipo: 'mandar', orden: escribir(P, 'dos') });
    const dichos: string[] = [];
    while (actual.enCurso !== null) {
      dichos.push(motor.examinar(actual, 'fallo')?.explicacion ?? 'no está');
      actual = motor.reducir(actual, { tipo: 'paso' }).estado;
    }
    const [alEmpezar, ...resto] = dichos;
    expect(alEmpezar).toContain('la tabla de páginas no le deja escribir ahí');
    expect(resto.at(-1)).toContain('La tabla de páginas ya está arreglada');
    expect(dichos.filter((dicho) => dicho.includes('no tiene permiso'))).toEqual([]);
    expect(resto.at(-1)).not.toMatch(/no dice dónde está|no le deja/u);
  });

  it('más allá del final de un archivo que no se puede escribir, cada acceso acaba en su señal', () => {
    const corta = delArchivo({ paginas: 6, escribir: false });
    const estado = correr([reservar(corta)], { archivos: [NOTAS] });
    const dicho = motor.examinar(estado, 'proceso-a/mapa/pagina-5')?.explicacion;
    expect(dicho).toMatch(/leerla termina el proceso con SIGBUS.*escribir en ella, con SIGSEGV/u);
    const senal = (orden: Orden) => {
      const { estado: antes } = motor.reducir(estado, { tipo: 'mandar', orden });
      return hastaElFinal(antes).hechos.at(-1)?.senal;
    };
    expect([senal(leer(corta.inicio + 5)), senal(escribir(corta.inicio + 5, 'x'))]).toEqual([
      'SIGBUS',
      'SIGSEGV',
    ]);
  });

  it('la página de ceros dice que no está en la cuenta de los marcos', () => {
    const estado = correr([reservar(anonima()), leer(P)]);
    expect(enUso(estado)).toBe(0);
    expect(motor.examinar(estado, 'ram/ceros')?.explicacion).toContain('no está en la cuenta de los marcos');
  });
});
