import { describe, expect, it } from 'vitest';
import { deTres, hacer } from './_pruebas/apoyo.ts';
import type { AccionDeRaft } from './acciones.ts';
import type { EstadoDeRaft } from './estado.ts';
import { motorDeRaft } from './motor.ts';
import { contar, narrarSuceso, queEs } from './narracion.ts';
import type { Carga, Efecto, Entrada, IdServidor } from './reglas.ts';
import type { MensajeContado, MotivoDeRechazo, NoLlega, SucesoDeRaft } from './sucesos.ts';

type Suceso<T extends SucesoDeRaft['tipo']> = Extract<SucesoDeRaft, { tipo: T }>;

/** Las órdenes A, B, C… que se pidieron en un mandato. */
const del = (mandato: number, ...ordenes: readonly number[]): readonly Entrada[] =>
  ordenes.map((orden) => ({ mandato, orden }));

const lleva = (...entradas: readonly Entrada[]): Carga => ({
  tipo: 'entradas',
  mandato: 2,
  posicionAnterior: 1,
  mandatoAnterior: 1,
  entradas,
  confirmado: 1,
});
const latido = lleva();
const pideVoto: Carga = { tipo: 'pide-voto', mandato: 2, ultimaPosicion: 1, ultimoMandato: 1 };
const voto = (concedido: boolean): Carga => ({ tipo: 'voto', mandato: 2, concedido });
const acuse = (aceptadas: boolean): Carga => ({ tipo: 'acuse', mandato: 2, aceptadas, posicion: 1 });

const mensaje = (carga: Carga, de: IdServidor = 's1', a: IdServidor = 's2'): MensajeContado => ({
  id: `${de}-${a}-1`,
  de,
  a,
  carga,
});

const llega = (efecto: Efecto, cambios: Partial<Suceso<'llega'>> = {}): Suceso<'llega'> => ({
  tipo: 'llega',
  mensaje: mensaje(latido),
  efecto,
  deja: null,
  mandatoAnterior: 2,
  mandato: 2,
  contesta: null,
  noLlegan: [],
  ...cambios,
});
const guarda = (cambios: Partial<Extract<Efecto, { tipo: 'guarda' }>> = {}): Efecto => ({
  tipo: 'guarda',
  lider: 's1',
  desde: 2,
  borradas: [],
  nuevas: [],
  aplicadas: [],
  ...cambios,
});
const coincide = (...aplicadas: readonly Entrada[]): Efecto => ({
  tipo: 'sabe-que-coincide',
  con: 's1',
  posicion: 3,
  avanza: true,
  aplicadas,
});

const eleccion = (cambios: Partial<Suceso<'eleccion'>>): Suceso<'eleccion'> => ({
  tipo: 'eleccion',
  candidato: 's1',
  mandato: 2,
  intentos: 1,
  votan: [],
  niegan: [],
  callan: [],
  necesita: 3,
  gana: false,
  depuestos: [],
  retirados: [],
  ...cambios,
});

const guardada = {
  tipo: 'guarda',
  coinciden: 0,
  borradas: [],
  nuevas: [],
  enElSeguidor: [],
  enElLider: [],
} as const;
const copia = (cambios: Partial<Suceso<'copia'>>): Suceso<'copia'> => ({
  tipo: 'copia',
  lider: 's1',
  seguidor: 's2',
  mandato: 2,
  entradas: [],
  resultado: guardada,
  deja: null,
  eraDelMismo: false,
  seRetiraPor: null,
  ...cambios,
});

const enciende = (cambios: Partial<Suceso<'se-enciende'>> = {}): Suceso<'se-enciende'> => ({
  tipo: 'se-enciende',
  servidor: 's2',
  disco: 'intacto',
  mandato: 2,
  voto: null,
  entradas: 3,
  olvidaElVoto: false,
  olvidaElRegistro: false,
  cambian: [],
  ...cambios,
});

const piezas = (suceso: SucesoDeRaft): readonly string[] => narrarSuceso(suceso).piezas ?? [];

describe('los mensajes', () => {
  it('cada uno tiene su nombre', () => {
    const cargas = [pideVoto, voto(true), voto(false), latido, lleva(...del(2, 1)), lleva(...del(2, 1, 2))];
    expect([...cargas, acuse(true), acuse(false)].map(queEs)).toEqual([
      'la petición de voto',
      'el voto',
      'la negativa',
      'el latido',
      'la entrada B',
      'las entradas B y C',
      'la respuesta',
      'el rechazo',
    ]);
  });

  it('lo que les pasa por el camino concuerda con una entrada y con varias', () => {
    const una = mensaje(lleva(...del(2, 1)));
    const dos = mensaje(lleva(...del(2, 1, 2)));
    const frases = (uno: MensajeContado): readonly string[] => [
      contar({ tipo: 'no-hay-nadie', mensaje: uno }),
      contar({ tipo: 'se-pierde', mensaje: uno, aposta: true }),
      contar({ tipo: 'se-retrasa', mensaje: uno, ms: 1500 }),
      contar({ tipo: 'se-duplica', mensaje: uno, copia: 's1-s2-2' }),
    ];
    expect(frases(una)).toEqual([
      'S2 está apagado cuando le llega la entrada B de S1.',
      'Se pierde por el camino la entrada B de S1 a S2.',
      'La entrada B de S1 a S2 llegará 1500 ms más tarde.',
      'La entrada B de S1 a S2 va ahora por duplicado.',
    ]);
    expect(frases(dos)).toEqual([
      'S2 está apagado cuando le llegan las entradas B y C de S1.',
      'Se pierden por el camino las entradas B y C de S1 a S2.',
      'Las entradas B y C de S1 a S2 llegarán 1500 ms más tarde.',
      'Las entradas B y C de S1 a S2 van ahora por duplicado.',
    ]);
  });
});

describe('lo que hace quien recibe', () => {
  it('niega el voto y dice por qué', () => {
    const niega = (cambios: Partial<Extract<Efecto, { tipo: 'niega-el-voto' }>>): string =>
      contar(
        llega(
          { tipo: 'niega-el-voto', a: 's1', motivo: 'ya-ha-votado', votado: null, ...cambios },
          { mensaje: mensaje(pideVoto) },
        ),
      );
    expect(niega({ votado: 's2' })).toBe('S2 no vota a S1, porque en el mandato 2 se ha votado a sí mismo.');
    expect(niega({ votado: 's3' })).toBe('S2 no vota a S1, porque en el mandato 2 ya votó a S3.');
    expect(niega({})).toBe('S2 no vota a S1, porque en este mandato ya ha votado.');
    expect(niega({ motivo: 'mandato-viejo' })).toBe(
      'S2 no vota a S1, que pide el voto para un mandato que ya pasó.',
    );
    expect(niega({ motivo: 'registro-atrasado' })).toBe(
      'S2 no vota a S1: el registro de S1 va por detrás del suyo.',
    );
  });

  it('rechaza lo que no casa con su registro', () => {
    const rechaza = (tiene: number | null): string =>
      contar(llega({ tipo: 'no-casa', lider: 's1', posicion: 4, pedido: 3, tiene }));
    expect(rechaza(null)).toBe(
      'S2 rechaza lo que manda S1: va detrás de la posición 4, y S2 no tiene nada en esa posición.',
    );
    expect(rechaza(2)).toBe(
      'S2 rechaza lo que manda S1: en la posición 4 tiene una entrada del mandato 2 y S1 dice que es del 3.',
    );
  });

  it('rechaza a un líder viejo, y el líder reacciona a los rechazos', () => {
    const viejo = (carga: Carga): string =>
      contar(
        llega(
          { tipo: 'rechaza-al-lider-viejo', lider: 's1', mandato: 5 },
          { mensaje: mensaje(carga), mandato: 5 },
        ),
      );
    expect(viejo(latido)).toBe('S2 rechaza el latido de S1, que es del mandato 2. S2 ya va por el 5.');
    expect(viejo(lleva(...del(2, 1, 2)))).toBe(
      'S2 rechaza las entradas B y C de S1, que son del mandato 2. S2 ya va por el 5.',
    );
    expect(contar(llega({ tipo: 'retrocede', con: 's1', siguiente: 3 }))).toBe(
      'S2 retrocede y le vuelve a mandar a S1 lo que hay desde la posición 3.',
    );
    expect(contar(llega({ tipo: 'desoye-el-rechazo', con: 's1', coincide: null, siguiente: 3 }))).toBe(
      'S2 no hace caso del rechazo de S1: ya ha retrocedido hasta la posición 3.',
    );
    expect(contar(llega({ tipo: 'desoye-el-rechazo', con: 's1', coincide: 4, siguiente: 5 }))).toBe(
      'S2 no hace caso del rechazo de S1, que ya le había dicho que tenía lo mismo que él hasta la posición 4.',
    );
  });

  it('borra, apunta y aplica, de una en una o varias', () => {
    const recibe = (efecto: Efecto, carga: Carga = latido): string =>
      contar(llega(efecto, { mensaje: mensaje(carga) }));
    expect(recibe(guarda({ borradas: del(1, 1), nuevas: del(2, 2) }))).toBe(
      'S2 borra B, que choca con lo que manda S1, y escribe C.',
    );
    expect(recibe(guarda({ borradas: del(1, 1, 2), nuevas: del(2, 3), aplicadas: del(1, 0) }))).toBe(
      'S2 borra B y C, que chocan con lo que manda S1, y escribe D. También se entera de que A está confirmada y la aplica.',
    );
    expect(recibe(guarda({ aplicadas: del(1, 0, 1) }))).toBe(
      'S2 se entera de que A y B están confirmadas y las aplica.',
    );
    expect(recibe(guarda())).toBe('S2 recibe el latido de S1.');
    expect(recibe(guarda(), lleva(...del(2, 1)))).toBe('S2 recibe la entrada B de S1, que ya la tenía.');
    expect(recibe(guarda(), lleva(...del(2, 1, 2)))).toBe(
      'S2 recibe las entradas B y C de S1, que ya las tenía.',
    );
  });

  it('el líder solo contesta por lo que ha apuntado en su mandato', () => {
    const confirma = (...aplicadas: readonly Entrada[]): string =>
      contar(llega(coincide(...aplicadas), { mensaje: mensaje(acuse(true)) })).replace(
        'S2 sabe que S1 tiene lo mismo que él hasta la posición 3.',
        '…',
      );
    expect(confirma()).toBe('…');
    expect(confirma(...del(2, 1))).toBe('… Con eso queda confirmada B: S2 la aplica y contesta al cliente.');
    expect(confirma(...del(2, 1, 2))).toBe(
      '… Con eso quedan confirmadas B y C: S2 las aplica y contesta al cliente.',
    );
    expect(confirma(...del(1, 1))).toBe(
      '… Con eso queda confirmada B: S2 la aplica y no contesta a nadie, porque es de un mandato anterior.',
    );
    expect(confirma(...del(1, 1, 2))).toBe(
      '… Con eso quedan confirmadas B y C: S2 las aplica y no contesta a nadie, porque son de mandatos anteriores.',
    );
    expect(confirma(...del(1, 1), ...del(2, 2))).toContain(
      'contesta a quien pidió C. No tiene a quién contestar por B, que es de un mandato anterior.',
    );
    expect(confirma(...del(1, 1, 2, 3), ...del(2, 4))).toContain(
      'contesta a quien pidió E. No tiene a quién contestar por B, C y D, que son de mandatos anteriores.',
    );
    expect(confirma(...del(1, 1, 2, 3, 4), ...del(2, 5))).toContain(
      'contesta a quien pidió F. No tiene a quién contestar por las demás, que son de mandatos anteriores.',
    );
  });

  it('y si no tenía nada cuando escribió, no compara nada', () => {
    expect(
      contar(llega({ tipo: 'sabe-que-coincide', con: 's1', posicion: 0, avanza: false, aplicadas: [] })),
    ).toBe(
      'S2 recibe la respuesta de S1. Cuando le escribió, S2 no tenía nada en su registro, así que no hay nada que comparar.',
    );
  });
});

describe('quien se entera de otro mandato', () => {
  const sube = (deja: Suceso<'llega'>['deja'], efecto: Efecto, carga: Carga): string =>
    contar(llega(efecto, { deja, mandatoAnterior: 1, mensaje: mensaje(carga) }));

  it('un seguidor sube, y vota o no', () => {
    expect(sube('seguidor', { tipo: 'vota', por: 's1' }, pideVoto)).toBe(
      'S2 pasa al mandato 2 al recibir la petición de voto de S1, y le vota.',
    );
    const niega: Efecto = { tipo: 'niega-el-voto', a: 's1', motivo: 'registro-atrasado', votado: null };
    expect(sube('seguidor', niega, pideVoto)).toBe(
      'S2 pasa al mandato 2 al recibir la petición de voto de S1, pero no le vota: el registro de S1 va por detrás del suyo.',
    );
    expect(sube('seguidor', guarda({ nuevas: del(2, 1) }), lleva(...del(2, 1)))).toBe(
      'S2 pasa al mandato 2 al recibir la entrada B de S1. S2 apunta B en su registro.',
    );
  });

  it('un líder y un candidato dejan de serlo', () => {
    const tarde: Efecto = { tipo: 'llega-tarde', de: 's1' };
    expect(sube('lider', tarde, acuse(false))).toBe(
      'S2 ve en el rechazo de S1 que ya van por el mandato 2, y deja de ser líder.',
    );
    expect(sube('candidato', { tipo: 'vota', por: 's1' }, pideVoto)).toBe(
      'S2 ve en la petición de voto de S1 que ya van por el mandato 2, y retira su candidatura. S2 vota a S1 en el mandato 2.',
    );
    expect(contar(llega(tarde))).toBe('S2 recibe una respuesta de S1 que ya no le hace falta.');
  });

  it('en el mismo mandato, solo se cuenta el latido si trae algo', () => {
    const cede = (deja: 'lider' | 'candidato', efecto: Efecto, carga: Carga): string =>
      contar(llega(efecto, { deja, mensaje: mensaje(carga) }));
    const retira = 'S2 ve en el latido de S1 que el mandato 2 ya tiene líder, y retira su candidatura.';
    expect(cede('candidato', guarda(), latido)).toBe(retira);
    expect(cede('candidato', guarda({ aplicadas: del(1, 0) }), latido)).toBe(
      `${retira} S2 se entera de que A está confirmada y la aplica.`,
    );
    const noCasa: Efecto = { tipo: 'no-casa', lider: 's1', posicion: 4, pedido: 3, tiene: null };
    expect(cede('candidato', noCasa, latido)).toContain(`${retira} S2 rechaza lo que manda S1`);
    expect(cede('candidato', guarda({ nuevas: del(2, 1) }), lleva(...del(2, 1)))).toBe(
      'S2 ve en la entrada B de S1 que el mandato 2 ya tiene líder, y retira su candidatura. S2 apunta B en su registro.',
    );
    expect(cede('lider', guarda(), latido)).toBe(
      'S2 ve que no es el único líder del mandato 2, y deja de serlo.',
    );
  });

  it('y si a quien contesta está apagado, se dice', () => {
    const noLlegan: readonly NoLlega[] = [{ a: 's1', carga: acuse(true), porque: 'esta-apagado' }];
    expect(contar(llega(guarda(), { noLlegan }))).toBe(
      'S2 recibe el latido de S1. A S1 no le llega la respuesta, porque está apagado.',
    );
  });
});

describe('lo que se manda a varios', () => {
  const noLlega = (a: IdServidor, porque: NoLlega['porque'], carga: Carga = latido): NoLlega => ({
    a,
    porque,
    carga,
  });
  const late = (cambios: Partial<Suceso<'late'>>): string =>
    contar({ tipo: 'late', lider: 's1', adelantado: false, mensajes: [], noLlegan: [], ...cambios });
  const para = (a: IdServidor, carga: Carga = latido): MensajeContado => mensaje(carga, 's1', a);

  it('se nombran por orden, y juntos los que reciben lo mismo', () => {
    expect(late({ adelantado: true, mensajes: [para('s3'), para('s2')] })).toBe(
      'El reloj de S1 se adelanta. S1 manda su latido a S2 y S3.',
    );
    const conB = lleva(...del(2, 1));
    expect(
      late({
        mensajes: [para('s2', conB), para('s3'), para('s4', lleva(...del(2, 1, 2))), para('s5', conB)],
      }),
    ).toBe(
      'S1 manda su latido a S2, S3, S4 y S5. Con él va lo que puede que les falte: para S2 y S5, B; para S4, B y C.',
    );
  });

  it('se dice a quién no le llega, y por qué', () => {
    expect(late({ mensajes: [para('s2')], noLlegan: [noLlega('s3', 'esta-apagado')] })).toBe(
      'S1 manda su latido a S2 y S3. A S3 no le llega, porque está apagado. S1 no puede saberlo.',
    );
    expect(
      late({
        mensajes: [para('s2')],
        noLlegan: [
          noLlega('s3', 'cable-cortado'),
          noLlega('s4', 'cable-cortado'),
          noLlega('s5', 'esta-apagado'),
        ],
      }),
    ).toBe(
      'S1 manda su latido a S2, S3, S4 y S5. A S3 y S4 no les llega, porque los cables están cortados. A S5 no le llega, porque está apagado. S1 no puede saberlo.',
    );
    expect(late({ noLlegan: [noLlega('s2', 'esta-apagado'), noLlega('s3', 'esta-apagado')] })).toBe(
      'S1 manda su latido a S2 y S3. No le llega a ninguno, porque están apagados. S1 no puede saberlo.',
    );
    expect(late({ noLlegan: [noLlega('s2', 'cable-cortado')] })).toBe(
      'S1 manda su latido a S2. A S2 no le llega, porque el cable está cortado. S1 no puede saberlo.',
    );
  });

  it('una candidatura dice qué la ha provocado', () => {
    const presenta = (cambios: Partial<Suceso<'se-presenta'>>): string =>
      contar({
        tipo: 'se-presenta',
        servidor: 's1',
        mandato: 2,
        repite: false,
        adelantado: false,
        gana: false,
        mensajes: [para('s2', pideVoto), para('s3', pideVoto)],
        noLlegan: [],
        ...cambios,
      });
    const pide = 'Pasa al mandato 2 y se vota a sí mismo. Pide el voto a S2 y S3.';
    expect(presenta({})).toBe(`A S1 se le acaba el plazo sin noticias de un líder. ${pide}`);
    expect(presenta({ repite: true })).toBe(
      `A S1 se le acaba el plazo sin haber reunido una mayoría. ${pide}`,
    );
    expect(presenta({ adelantado: true, repite: true })).toBe(
      `El reloj de S1 se adelanta y le vence el plazo. ${pide}`,
    );
    expect(presenta({ gana: true })).toContain('Como nadie exige una mayoría, con eso ya es líder.');
    expect(presenta({ mensajes: [], noLlegan: [noLlega('s2', 'esta-apagado', pideVoto)] })).toContain(
      'Pide el voto a S2. A S2 no le llega, porque está apagado. S1 no puede saberlo.',
    );
  });

  it('una orden se reparte, o se queda con quien la apunta', () => {
    const apunta: Suceso<'apunta'> = {
      tipo: 'apunta',
      lider: 's1',
      orden: 1,
      posicion: 2,
      mandato: 2,
      aplicadas: [],
      mensajes: [para('s2'), para('s3')],
      noLlegan: [],
    };
    const comienzo = 'Un cliente pide B. S1 la apunta en la posición 2 de su registro';
    expect(contar(apunta)).toBe(`${comienzo} y la manda a S2 y S3.`);
    expect(contar({ ...apunta, mensajes: [] })).toBe(`${comienzo}. De momento solo la tiene él.`);
    expect(contar({ ...apunta, mensajes: [], aplicadas: del(2, 1) })).toBe(
      `${comienzo}. De momento solo la tiene él. Como nadie exige una mayoría, la da ya por confirmada.`,
    );
    expect(piezas(apunta)).toEqual(['cliente', 's1-entrada-2', 'mensaje-s1-s2-1', 'mensaje-s1-s3-1']);
  });
});

describe('las rondas', () => {
  it('una elección cuenta los votos, las negativas y quién se retira', () => {
    expect(contar(eleccion({ votan: ['s2'], callan: ['s3'] }))).toBe(
      'S1 se presenta para el mandato 2. Le vota S2. S3 no se entera. Contando el suyo tiene 2 votos, y necesita 3.',
    );
    const disputada = eleccion({
      intentos: 2,
      mandato: 4,
      gana: true,
      votan: ['s2', 's3'],
      niegan: [{ de: 's4', motivo: 'registro-atrasado' }],
      callan: ['s4', 's5'],
      depuestos: ['s2'],
      retirados: ['s3'],
    });
    expect(contar(disputada)).toBe(
      'S1 se presenta 2 veces, hasta pasar del mandato de todos los que le oyen: llega al 4. Le votan S2 y S3. S4 no vota a S1: el registro de S1 va por detrás del suyo. S4 y S5 no se enteran. Contando el suyo tiene 3 votos y es el nuevo líder. S2 deja de ser líder. S3 retira su candidatura.',
    );
    expect(piezas(disputada)).toEqual(['s1', 's2', 's3']);
    expect(contar(eleccion({ depuestos: ['s2', 's3'], retirados: ['s4', 's5'] }))).toContain(
      'S2 y S3 dejan de ser líder. S4 y S5 retiran su candidatura.',
    );
  });

  it('una copia cuenta lo que se manda y lo que pasa con ello', () => {
    expect(contar(copia({}))).toBe(
      'S1 manda un latido a S2. S1 no tiene nada en su registro, y no hay nada que comparar.',
    );
    expect(contar(copia({ resultado: { ...guardada, coinciden: 2 } }))).toBe(
      'S1 manda un latido a S2. Los dos registros coinciden hasta la posición 2.',
    );
    expect(
      contar(copia({ entradas: del(2, 1), resultado: { ...guardada, coinciden: 2, nuevas: del(2, 1) } })),
    ).toBe('S1 manda a S2 la entrada B. S2 apunta B en su registro.');
    const borra = { ...guardada, coinciden: 3, borradas: del(1, 3), nuevas: del(2, 1, 2) };
    expect(contar(copia({ entradas: del(2, 1, 2), resultado: borra }))).toBe(
      'S1 manda a S2 las entradas B y C. S2 borra D y escribe B y C.',
    );
  });

  it('en una copia se confirma y se aplica, de una en una o varias', () => {
    const confirma = (enElLider: readonly Entrada[], enElSeguidor: readonly Entrada[]): string =>
      contar(copia({ resultado: { ...guardada, coinciden: 2, enElLider, enElSeguidor } }));
    expect(confirma(del(2, 1), del(2, 0))).toContain(
      'S1 da por confirmada B y contesta al cliente. S2 se entera de que A está confirmada y la aplica.',
    );
    expect(confirma(del(2, 1, 2), del(2, 0, 1))).toContain(
      'S1 da por confirmadas B y C y contesta al cliente. S2 se entera de que A y B están confirmadas y las aplica.',
    );
  });

  it('una copia puede acabar con un líder', () => {
    expect(contar(copia({ resultado: { tipo: 'lider-viejo', mandato: 5 } }))).toBe(
      'S1 manda un latido a S2. S2 lo rechaza, porque ya va por el mandato 5. S1 deja de ser líder.',
    );
    expect(contar(copia({ deja: 'lider' }))).toContain(' S2 ve el mandato 2 y deja de ser líder. ');
    expect(contar(copia({ deja: 'lider', eraDelMismo: true }))).toContain(
      ' S2 ve que no es el único líder del mandato 2, y deja de serlo. ',
    );
    expect(contar(copia({ deja: 'candidato' }))).toContain(
      ' S2 ve que el mandato 2 ya tiene líder, y retira su candidatura. ',
    );
    expect(contar(copia({ seRetiraPor: 6 }))).toMatch(
      / S1 ve en la respuesta que S2 va por el mandato 6, y deja de ser líder\.$/u,
    );
  });

  it('si no casa, dice por qué y qué hará el líder', () => {
    const noCasa = (tiene: number | null, seRetiraPor: number | null = null): string =>
      contar(copia({ resultado: { tipo: 'no-casa', posicion: 4, pedido: 3, tiene }, seRetiraPor }));
    expect(noCasa(null)).toBe(
      'S1 manda un latido a S2. S2 lo rechaza: no tiene nada en la posición 4. S1 probará con una posición menos.',
    );
    expect(noCasa(2)).toBe(
      'S1 manda un latido a S2. S2 lo rechaza: en la posición 4 tiene una entrada del mandato 2, y S1 dice que es del 3. S1 probará con una posición menos.',
    );
    expect(noCasa(2, 6)).toMatch(/S1 ve en la respuesta que S2 va por el mandato 6, y deja de ser líder\.$/u);
  });
});

describe('las averías', () => {
  it('se apaga, y se enciende con lo que haya guardado', () => {
    const apaga = (papel: 'lider' | 'seguidor'): string =>
      contar({ tipo: 'se-apaga', servidor: 's1', papel, mandato: 2, vuelve: false });
    expect(apaga('lider')).toBe('S1, el líder del mandato 2, se apaga.');
    expect(apaga('seguidor')).toBe('S1 se apaga.');
    const lee = 'S2 se enciende y lee su disco: mandato 2 y 3 entradas.';
    expect(contar(enciende())).toBe(lee);
    expect(contar(enciende({ olvidaElVoto: true }))).toBe(
      `${lee} No había guardado el mandato ni a quién votó.`,
    );
    expect(contar(enciende({ olvidaElRegistro: true }))).toBe(`${lee} No había guardado el registro.`);
    expect(contar(enciende({ olvidaElVoto: true, olvidaElRegistro: true }))).toBe(
      `${lee} No había guardado ni el voto ni el registro.`,
    );
    expect(contar(enciende({ disco: 'vacio', olvidaElVoto: true }))).toBe(
      'S2 se enciende con el disco vacío. No recuerda ni a quién votó ni lo que tenía apuntado.',
    );
  });

  it('los cables se cortan y se arreglan, uno o varios', () => {
    const corta = (cambios: Partial<Suceso<'se-cortan'>>): string =>
      contar({ tipo: 'se-cortan', cables: ['s1-s2'], lados: null, perdidos: [], ...cambios });
    const uno = mensaje(latido);
    expect(corta({ perdidos: [uno] })).toBe(
      'Se corta el cable entre S1 y S2. Se pierde 1 mensaje que iba por ahí.',
    );
    expect(corta({ cables: ['s1-s2', 's1-s3'], perdidos: [uno, uno] })).toBe(
      'Se cortan 2 cables. Se pierden 2 mensajes que iban por ahí.',
    );
    expect(corta({ cables: ['s1-s3', 's2-s3'], lados: [['s1', 's2'], ['s3']] })).toBe(
      'La red se parte en dos: S1 y S2 a un lado y S3 al otro.',
    );
    const arregla = (cables: readonly string[], enteros: boolean): string =>
      contar({ tipo: 'se-reparan', cables, enteros });
    expect(arregla(['s1-s2'], true)).toBe('Se arregla el cable entre S1 y S2.');
    expect(arregla(['s1-s2', 's1-s3'], true)).toBe('Se arreglan todos los cables.');
    expect(arregla(['s1-s2', 's1-s3'], false)).toBe('Se arreglan 2 cables.');
  });

  it('los latidos sin novedad se resumen', () => {
    const resumen = (cambios: Partial<Suceso<'rutina'>>): string =>
      contar({ tipo: 'rutina', atendidos: [], repetidos: [], callados: [], ...cambios });
    expect(resumen({ atendidos: ['s2'], repetidos: ['s3'], callados: ['s4'] })).toBe(
      'S2 recibe el latido y vuelve a poner en marcha su plazo. S3 recibe otra vez algo que ya tenía. S4 no contesta: está apagado.',
    );
    expect(resumen({ atendidos: ['s2', 's3'], repetidos: ['s2', 's3'], callados: ['s4', 's5'] })).toBe(
      'S2 y S3 reciben el latido y vuelven a poner en marcha su plazo. S2 y S3 reciben otra vez algo que ya tenían. S4 y S5 no contestan: están apagados.',
    );
    expect(contar({ tipo: 'silencio' })).toBe('Pasa el tiempo y no cambia nada.');
  });

  it('lo que no se puede hacer se explica', () => {
    const no = (motivo: MotivoDeRechazo, servidor: IdServidor | null = 's2'): string =>
      contar({ tipo: 'no-procede', motivo, servidor });
    expect(no('no-esta')).toBe('En esta escena no hay ningún S2.');
    expect(no('esta-apagado', null)).toBe('Ese servidor está apagado y no puede hacer nada.');
    expect(no('esta-encendido')).toBe('S2 ya está encendido.');
    expect(no('no-es-lider')).toBe('S2 no es el líder, y solo el líder apunta órdenes nuevas.');
    expect(no('ya-es-lider')).toBe('S2 ya se tiene por líder y no se presenta.');
    expect(no('es-el-mismo')).toBe('S2 no puede mandarse mensajes a sí mismo.');
    expect(no('no-llega')).toBe('No se puede llegar a S2: está apagado o tiene el cable cortado.');
    expect(no('no-hay-cable')).toBe('Ahí no hay ningún cable que cortar.');
    expect(no('ya-esta-cortado')).toBe('Ese cable ya estaba cortado.');
    expect(no('no-esta-cortado')).toBe('No hay ningún cable que arreglar.');
    expect(no('no-esta-de-camino')).toBe('Ese mensaje ya no está de camino.');
    expect(no('no-hay-reloj')).toBe('En esta escena no hay reloj, y nada ocurre por sí solo.');
    expect(no('va-por-mensajes')).toBe('En esta escena los mensajes van de uno en uno.');
    expect(no('no-queda-nada')).toBe('No hay nada en marcha: todos están apagados.');
  });
});

describe('las piezas que señala cada suceso', () => {
  const uno = mensaje(latido);
  const deLlegada = (efecto: Efecto, cambios: Partial<Suceso<'llega'>> = {}): readonly string[] =>
    piezas(llega(efecto, cambios)).filter((pieza) => pieza !== 'mensaje-s1-s2-1');

  it('un mensaje que llega: él, su respuesta y lo que cambia en quien lo recibe', () => {
    expect(piezas(llega(guarda(), { contesta: 's2-s1-1' }))).toEqual(['mensaje-s1-s2-1', 'mensaje-s2-s1-1']);
    expect(piezas(llega(guarda(), { mensaje: { ...uno, fugaz: true } }))).toEqual([]);
    expect(deLlegada(guarda(), { deja: 'candidato' })).toEqual(['s2']);
    expect(deLlegada(guarda(), { mandatoAnterior: 1 })).toEqual(['s2']);
    expect(deLlegada({ tipo: 'cuenta-un-voto', de: 's1', votos: 2, necesita: 3, gana: false })).toEqual([
      's2',
    ]);
  });

  it('lo que se apunta, lo que se aplica y a quién se contesta', () => {
    const trae = { mensaje: mensaje(lleva(...del(2, 1, 2))) };
    expect(deLlegada(guarda({ nuevas: del(2, 1, 2) }), trae)).toEqual(['s2-entrada-3']);
    expect(deLlegada(guarda(), trae)).toEqual([]);
    expect(deLlegada(guarda({ aplicadas: del(2, 0) }))).toEqual(['s2-letrero']);
    expect(deLlegada(coincide())).toEqual([]);
    expect(deLlegada(coincide(...del(1, 0)))).toEqual(['s2-letrero']);
    expect(deLlegada(coincide(...del(1, 0), ...del(2, 1)))).toEqual(['s2-letrero', 'cliente']);
  });

  it('una copia', () => {
    const enCopia = (cambios: Partial<Suceso<'copia'>>): readonly string[] => piezas(copia(cambios));
    expect(enCopia({})).toEqual([]);
    expect(enCopia({ deja: 'lider', seRetiraPor: 6 })).toEqual(['s2', 's1']);
    expect(enCopia({ deja: 'lider', resultado: { tipo: 'lider-viejo', mandato: 5 } })).toEqual(['s2']);
    expect(enCopia({ resultado: { ...guardada, coinciden: 3 } })).toEqual([]);
    expect(enCopia({ resultado: { ...guardada, nuevas: del(2, 1) } })).toEqual([]);
    expect(
      enCopia({
        resultado: {
          ...guardada,
          coinciden: 3,
          nuevas: del(2, 1),
          enElSeguidor: del(1, 0),
          enElLider: del(2, 1),
        },
      }),
    ).toEqual(['s2-entrada-3', 's2-letrero', 's1-letrero', 'cliente']);
    expect(enCopia({ resultado: { ...guardada, enElLider: del(1, 0) } })).toEqual(['s1-letrero']);
  });

  it('y los demás', () => {
    const presenta: Suceso<'se-presenta'> = {
      tipo: 'se-presenta',
      servidor: 's1',
      mandato: 2,
      repite: false,
      adelantado: false,
      gana: false,
      mensajes: [uno],
      noLlegan: [],
    };
    expect(piezas(presenta)).toEqual(['s1', 'mensaje-s1-s2-1']);
    expect(piezas({ tipo: 'late', lider: 's1', adelantado: false, mensajes: [uno], noLlegan: [] })).toEqual([
      'mensaje-s1-s2-1',
    ]);
    expect(piezas({ tipo: 'se-pierde', mensaje: uno, aposta: true })).toEqual(['mensaje-s1-s2-1']);
    expect(piezas({ tipo: 'se-retrasa', mensaje: uno, ms: 5 })).toEqual(['mensaje-s1-s2-1']);
    expect(piezas({ tipo: 'se-duplica', mensaje: uno, copia: 's1-s2-2' })).toEqual(['mensaje-s1-s2-2']);
    const apaga = { tipo: 'se-apaga', servidor: 's1', papel: 'lider', mandato: 2 } as const;
    expect(piezas({ ...apaga, vuelve: false })).toEqual(['s1']);
    expect(piezas({ ...apaga, vuelve: true })).toEqual([]);
    expect(piezas(enciende({ cambian: ['s2', 's2-letrero'] }))).toEqual(['s2', 's2-letrero']);
    expect(piezas({ tipo: 'se-cortan', cables: ['s1-s2'], lados: null, perdidos: [uno] })).toEqual([
      'cable-s1-s2',
      'mensaje-s1-s2-1',
    ]);
    expect(piezas({ tipo: 'se-reparan', cables: ['s1-s2'], enteros: true })).toEqual(['cable-s1-s2']);
    expect(narrarSuceso({ tipo: 'silencio' })).toEqual({ texto: 'Pasa el tiempo y no cambia nada.' });
  });
});

describe('lo que anuncia cada acción', () => {
  const inicial = hacer(deTres()).estado;
  const conLatido = hacer(deTres(), { tipo: 'seguir' }).estado;
  const anuncia = (accion: AccionDeRaft, estado: EstadoDeRaft = inicial): string =>
    motorDeRaft.describir(accion, estado);

  it('las que cambian un mensaje dicen cuál', () => {
    expect(anuncia({ tipo: 'entregar', mensaje: 's1-s2-1' }, conLatido)).toBe('Llega a S2 el latido de S1');
    expect(anuncia({ tipo: 'perder', mensaje: 's1-s2-1' }, conLatido)).toBe('Perder el latido de S1 a S2');
    expect(anuncia({ tipo: 'duplicar', mensaje: 's1-s2-1' }, conLatido)).toBe(
      'Duplicar el latido de S1 a S2',
    );
    expect(anuncia({ tipo: 'entregar', mensaje: 's1-s2-9' }, conLatido)).toBe(
      'Entregar un mensaje que ya no está de camino',
    );
  });

  it('si van dos iguales por el mismo cable, dicen su número', () => {
    const { estado } = hacer(conLatido, { tipo: 'duplicar', mensaje: 's1-s2-1' });
    expect(anuncia({ tipo: 'perder', mensaje: 's1-s2-1' }, estado)).toBe(
      'Perder el latido de S1 a S2, mensaje 1',
    );
    expect(anuncia({ tipo: 'perder', mensaje: 's1-s3-1' }, estado)).toBe('Perder el latido de S1 a S3');
  });

  it('seguir dice lo que va a pasar', () => {
    expect(anuncia({ tipo: 'seguir' })).toBe('S1 manda su latido');
    // Los latidos que no traen nada se resumen, y no se anuncian.
    expect(anuncia({ tipo: 'seguir' }, conLatido)).toBe('S1 manda su latido');
    const pedida = hacer(deTres(), { tipo: 'pedir', servidor: 's1' }).estado;
    expect(anuncia({ tipo: 'seguir' }, pedida)).toMatch(/^S[23] recibe la entrada B de S1$/u);
    const { estado } = hacer(deTres(), { tipo: 'apagar', servidor: 's1' });
    expect(anuncia({ tipo: 'seguir' }, estado)).toMatch(/^S[23] se presenta para el mandato 2$/u);
  });

  it('las demás', () => {
    expect(anuncia({ tipo: 'cortar', uno: 's1', otro: 's2' })).toBe('Cortar el cable entre S1 y S2');
    expect(anuncia({ tipo: 'reparar', uno: 's1', otro: 's2' })).toBe('Arreglar el cable entre S1 y S2');
    expect(anuncia({ tipo: 'partir', lado: ['s1', 's2'] })).toBe('Separar S1 y S2 de los demás');
    expect(anuncia({ tipo: 'partir', lado: [] })).toBe('Separar la red');
    expect(anuncia({ tipo: 'reparar-todo' })).toBe('Arreglar todos los cables');
    expect(anuncia({ tipo: 'apagar', servidor: 's1' })).toBe('Apagar S1');
    expect(anuncia({ tipo: 'encender', servidor: 's1', disco: 'intacto' })).toBe('Encender S1');
    expect(anuncia({ tipo: 'encender', servidor: 's1', disco: 'vacio' })).toBe(
      'Encender S1 con el disco vacío',
    );
    expect(anuncia({ tipo: 'reiniciar', servidor: 's1', disco: 'intacto' })).toBe('Reiniciar S1');
    expect(anuncia({ tipo: 'reiniciar', servidor: 's1', disco: 'vacio' })).toBe(
      'Reiniciar S1 con el disco vacío',
    );
    expect(anuncia({ tipo: 'adelantar', servidor: 's1' })).toBe('Adelantar el latido de S1');
    expect(anuncia({ tipo: 'adelantar', servidor: 's2' })).toBe(
      'Adelantar el reloj de S2 hasta que venza su plazo',
    );
    expect(anuncia({ tipo: 'pedir', servidor: 's1' })).toBe('S1 recibe de un cliente la orden B');
    expect(anuncia({ tipo: 'convocar', servidor: 's1', alcanza: [] })).toBe(
      'S1 se presenta y no se entera nadie',
    );
    expect(anuncia({ tipo: 'convocar', servidor: 's1', alcanza: ['s2', 's3'] })).toBe(
      'S1 se presenta y pide el voto a S2 y S3',
    );
    expect(anuncia({ tipo: 'copiar', de: 's1', a: 's2' })).toBe('S1 manda a S2 lo que le falta');
  });
});
