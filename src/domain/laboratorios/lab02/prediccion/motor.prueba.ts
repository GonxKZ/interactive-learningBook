import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { PiezaViva } from '../../nucleo/motor.ts';
import * as escenarios from './escenarios.ts';
import type { EscenaDePrediccion } from './escenarios.ts';
import { motorDePrediccion } from './motor.ts';
import type {
  AccionDePrediccion,
  ConfiguracionDePrediccion,
  ConfiguracionDelPredictor,
  EstadoDePrediccion,
  Tira,
} from './tipos.ts';

const { iniciar, reducir, examinar, narrar, piezas, siguiente } = motorDePrediccion;

const PREDICTOR: ConfiguracionDelPredictor = {
  tipo: 'dos-bits',
  contadores: 8,
  bitsDeHistoria: 3,
  historias: [2, 4],
  entradasPorTabla: 8,
  bitsDeEtiqueta: 6,
  pila: 2,
};

const configurar = (
  tira: Tira | string,
  cambios: Partial<ConfiguracionDelPredictor> = {},
): ConfiguracionDePrediccion => ({
  tira: typeof tira === 'string' ? { tipo: 'escrita', filas: tira, repeticiones: 1 } : tira,
  predictor: { ...PREDICTOR, ...cambios },
  ciclosPorFallo: 13,
});
const programa = (...lineas: readonly string[]): Tira => ({ tipo: 'programa', programa: lineas.join('\n') });

const tras = (configuracion: ConfiguracionDePrediccion, ...acciones: readonly AccionDePrediccion[]) =>
  acciones.reduce((estado, accion) => reducir(estado, accion).estado, iniciar(configuracion));
const relato = (estado: EstadoDePrediccion, accion: AccionDePrediccion): readonly string[] =>
  reducir(estado, accion).sucesos.map((suceso) => narrar(suceso).texto);
const ver = (estado: EstadoDePrediccion, id: string): PiezaViva => {
  const pieza = examinar(estado, id);
  if (pieza === null) throw new Error(`No existe «${id}»`);
  return pieza;
};
const cifra = ({ cifras = [] }: PiezaViva, nombre: string): string | undefined =>
  cifras.find((una) => una.nombre === nombre)?.valor;

const APOSTAR = { tipo: 'apostar' } as const;
const RESOLVER = { tipo: 'resolver' } as const;
const SALTO = { tipo: 'salto' } as const;
const varios = (cuantos: number): AccionDePrediccion => ({ tipo: 'varios', cuantos });
const decidir = (tomado: boolean): AccionDePrediccion => ({ tipo: 'decidir', tomado });

describe('lo que se cuenta de cada apuesta', () => {
  it('las reglas fijas dicen su regla', () => {
    const contar = (tipo: ConfiguracionDelPredictor['tipo']) =>
      relato(iniciar(configurar('S', { tipo })), APOSTAR);
    expect(contar('se-toma')).toEqual([
      'El predictor apuesta a que el salto A salta. Su regla es decir siempre que sí.',
    ]);
    expect(contar('no-se-toma')).toEqual([
      'El predictor apuesta a que el salto A no salta. Su regla es decir siempre que no.',
    ]);
    expect(contar('hacia-atras')).toEqual([
      'El predictor apuesta a que el salto A salta. Su regla es que un salto hacia atrás se toma y uno hacia delante no.',
    ]);
  });

  it('una tabla dice qué contador ha mirado y qué opina', () => {
    const bucle = programa('li t0, 3', 'bucle:', 'addi t0, t0, -1', 'bnez t0, bucle');
    expect(relato(iniciar(configurar(bucle)), APOSTAR)).toEqual([
      'El predictor apuesta a que `bnez t0, bucle` no salta. Mira el contador 2, que vale 1: no, sin mucha seguridad.',
    ]);
    expect(relato(iniciar(configurar(bucle, { tipo: 'un-bit' })), APOSTAR)).toEqual([
      'El predictor apuesta a que `bnez t0, bucle` no salta. Mira el contador 2, que vale 0: no.',
    ]);
    expect(relato(tras(configurar(bucle, { tipo: 'gshare' }), SALTO, SALTO), APOSTAR)).toEqual([
      'El predictor apuesta a que `bnez t0, bucle` no salta. Mezcla la dirección con los últimos resultados, NSS, y sale el contador 1, que vale 1: no, sin mucha seguridad.',
    ]);
    const seguro = tras(configurar('SSSS'), varios(3));
    expect(relato(seguro, APOSTAR)[0]).toMatch(/que vale 3: sí\.$/u);
  });

  it('el resultado dice si ha acertado, cuánto cuesta y qué ha aprendido', () => {
    const estado = tras(configurar('SSN'), APOSTAR);
    expect(relato(estado, RESOLVER)).toEqual([
      'El salto A salta. Fallo: lo que ha entrado detrás no servía y se pierden 13 ciclos. El contador 0 sube de 1 a 2.',
    ]);
    expect(relato(tras(configurar('SSN'), SALTO, APOSTAR), RESOLVER)).toEqual([
      'El salto A salta. Acierto. El contador 0 sube de 2 a 3.',
    ]);
    expect(relato(tras(configurar('SSN'), SALTO, SALTO, APOSTAR), RESOLVER)).toEqual([
      'El salto A no salta. Fallo: lo que ha entrado detrás no servía y se pierden 13 ciclos. El contador 0 baja de 3 a 2.',
      'Ya no quedan saltos. De 3 apuestas ha fallado 2.',
    ]);
    expect(relato(tras(configurar('NNN'), SALTO, APOSTAR), RESOLVER)).toEqual([
      'El salto A no salta. Acierto. El contador 0 se queda en 0.',
    ]);
    expect(relato(tras(configurar('S', { tipo: 'se-toma' }), APOSTAR), RESOLVER)[0]).toBe(
      'El salto A salta. Acierto.',
    );
  });

  it('TAGE cuenta qué tabla manda, lo que estrena y cuándo no tiene sitio', () => {
    let estado = iniciar(configurar({ tipo: 'escrita', filas: 'SSSNN', repeticiones: 30 }, { tipo: 'tage' }));
    const frases = new Set<string>();
    while (siguiente(estado) !== null) {
      for (const frase of relato(estado, SALTO)) frases.add(frase);
      estado = reducir(estado, SALTO).estado;
    }
    const alguna = (patron: RegExp): boolean => [...frases].some((frase) => patron.test(frase));
    expect(
      alguna(/Ninguna tabla con etiqueta conoce este caso\. Queda el contador 0, que vale 1: no, sin/u),
    ).toBe(true);
    expect(
      alguna(
        /La tabla 1 ya ha visto este salto después de los mismos 2 resultados, y su contador vale 4\.$/u,
      ),
    ).toBe(true);
    expect(alguna(/su contador vale \d\. Sin ella habría dicho lo contrario\.$/u)).toBe(true);
    expect(
      alguna(
        /Como ha fallado, apunta el caso en la entrada \d de la tabla 1, que distingue por los últimos 2 resultados\.$/u,
      ),
    ).toBe(true);
    expect(
      alguna(
        /La entrada \d de la tabla 2 (sube|baja) de \d a \d\. Ha hecho falta, y su utilidad sube a \d\.$/u,
      ),
    ).toBe(true);
  });

  it('TAGE dice cuándo tira una entrada, cuándo no hay sitio y cuándo la tabla sobraba', () => {
    let estado = iniciar(
      configurar(
        { tipo: 'escrita', filas: 'SNNSNNSN\nNNSSS', repeticiones: 20 },
        { tipo: 'tage', entradasPorTabla: 2, historias: [1, 3], bitsDeEtiqueta: 4 },
      ),
    );
    const frases: string[] = [];
    while (siguiente(estado) !== null) {
      frases.push(...relato(estado, SALTO));
      estado = reducir(estado, SALTO).estado;
    }
    const alguna = (patron: RegExp): boolean => frases.some((frase) => patron.test(frase));
    expect(alguna(/distingue por el último resultado\. Tira la que había, que no servía de nada\.$/u)).toBe(
      true,
    );
    expect(alguna(/^Quiere apuntar el caso con más historia, pero en las tablas 1 y 2 la entrada/u)).toBe(
      true,
    );
    expect(
      alguna(
        /pero en la tabla 2 la entrada que le toca todavía es útil\. No la tira y le quita un punto\.$/u,
      ),
    ).toBe(true);
    expect(alguna(/Sin ella se habría acertado, y su utilidad baja a \d\.$/u)).toBe(true);
  });

  it('las llamadas y las vueltas', () => {
    const ida = programa('jal f', 'jal f', 'j fin', 'f:', 'ret', 'fin:');
    const conPila = iniciar(configurar(ida, { pila: 1 }));
    expect(motorDePrediccion.describir(APOSTAR, conPila)).toBe('Pasa el salto 1, que es una llamada');
    expect(relato(conPila, APOSTAR)).toEqual([
      '`jal f` llama a una función. El predictor apila la dirección de vuelta, 0x1004.',
    ]);
    const dentro = tras(configurar(ida, { pila: 1 }), APOSTAR);
    expect(relato(dentro, APOSTAR)).toEqual([
      '`ret` va a donde diga un registro. El predictor saca de la pila la última dirección guardada, 0x1004, y apuesta por ella.',
    ]);
    expect(relato(reducir(dentro, APOSTAR).estado, RESOLVER)).toEqual(['`ret` va a 0x1004. Acierto.']);
    const sinPila = iniciar(configurar(ida, { pila: 0 }));
    expect(relato(sinPila, SALTO)).toEqual([
      '`jal f` llama a una función. Habrá que volver a 0x1004, y este predictor no tiene dónde apuntarlo.',
    ]);
    expect(relato(tras(sinPila.configuracion, SALTO), APOSTAR)).toEqual([
      '`ret` va a donde diga un registro, y es la primera vez que pasa por aquí. El predictor no tiene ninguna dirección por la que apostar.',
    ]);
    expect(relato(tras(sinPila.configuracion, SALTO, SALTO, SALTO), APOSTAR)).toEqual([
      '`ret` va a donde diga un registro. El predictor no tiene pila y apuesta por el sitio al que fue la última vez, 0x1004.',
    ]);
  });

  it('una pila llena pierde la dirección más vieja, y al vaciarse se repite el último destino', () => {
    const hondo = programa(
      'jal a',
      'j fin',
      'a:',
      'mv s1, ra',
      'jal b',
      'mv ra, s1',
      'ret',
      'b:',
      'ret',
      'fin:',
    );
    const { configuracion } = iniciar(configurar(hondo, { pila: 1 }));
    expect(relato(tras(configuracion, SALTO), SALTO)).toEqual([
      '`jal b` llama a una función. El predictor apila la dirección de vuelta, 0x1010. Estaba llena, y se pierde la más vieja, 0x1004.',
    ]);
    const recursiva = programa(
      'jal a',
      'jal a',
      'j fin',
      'a:',
      'mv s1, ra',
      'jal b',
      'mv ra, s1',
      'ret',
      'b:',
      'ret',
      'fin:',
    );
    const segunda = tras(configurar(recursiva, { pila: 1 }), varios(7));
    expect(relato(segunda, APOSTAR)).toEqual([
      '`ret` va a donde diga un registro. En la pila no queda nada y el predictor apuesta por el sitio al que fue la última vez, 0x1004.',
    ]);
  });

  it('un salto indirecto apuesta por su último destino sin nombrar la pila', () => {
    const indirecto = programa(
      'li a1, 2',
      'li a0, 0x1008',
      'addi a1, a1, -1',
      'bltz a1, fin',
      'jr a0',
      'fin:',
    );
    const estado = tras(configurar(indirecto), varios(3));
    expect(relato(estado, APOSTAR)).toEqual([
      '`jr a0` va a donde diga un registro. El predictor apuesta por el sitio al que fue la última vez, 0x1008.',
    ]);
  });

  it('un programa que se corta lo dice al final', () => {
    const sinFin = tras(configurar(programa('bucle:', 'beqz zero, bucle')), varios(1999));
    expect(relato(sinFin, SALTO).at(-1)).toBe(
      'El programa seguía, pero aquí se deja de grabar. De 2000 apuestas ha fallado 1.',
    );
  });
});

describe('las acciones', () => {
  it('se describen antes de hacerlas', () => {
    const estado = tras(configurar('SN'), SALTO);
    const { describir } = motorDePrediccion;
    expect(describir(APOSTAR, estado)).toBe('El predictor apuesta por el salto 2');
    expect(describir(RESOLVER, estado)).toBe('Se sabe qué hace el salto 2');
    expect(describir(SALTO, estado)).toBe('Pasa entero el salto 2');
    expect(describir(varios(1), estado)).toBe('Pasa 1 salto seguido');
    expect(describir(varios(Number.NaN), estado)).toBe('Pasa 1 salto seguido');
    expect(describir(varios(1e9), estado)).toBe('Pasan 2000 saltos seguidos');
    expect(describir(varios(5), estado)).toBe('Pasan 5 saltos seguidos');
    expect(describir(decidir(true), estado)).toBe('Decides que el salto 2 se toma');
    expect(describir(decidir(false), estado)).toBe('Decides que el salto 2 no se toma');
  });

  it('varios saltos de golpe se cuentan juntos', () => {
    const estado = iniciar(configurar('SSSS\nNNNN'));
    expect(relato(estado, varios(5))).toEqual(['Pasan 5 saltos y falla 1.']);
    expect(relato(tras(estado.configuracion, varios(5)), varios(99))).toEqual([
      'Pasan 3 saltos y los acierta todos.',
      'Ya no quedan saltos. De 8 apuestas ha fallado 1.',
    ]);
    for (const raro of [Number.NaN, -4, 0])
      expect(tras(estado.configuracion, varios(raro)).resueltos).toHaveLength(1);
  });

  it('lo que no se puede hacer no cambia nada y se dice por qué', () => {
    const quieto = (estado: EstadoDePrediccion, accion: AccionDePrediccion, frase: string): void => {
      const despues = reducir(estado, accion);
      expect(despues.estado).toBe(estado);
      expect(despues.sucesos.map((suceso) => narrar(suceso))).toEqual([{ texto: frase, piezas: [] }]);
    };
    const escrita = iniciar(configurar('SN'));
    quieto(
      tras(escrita.configuracion, APOSTAR),
      APOSTAR,
      'El predictor ya ha apostado. Falta ver qué hace el salto.',
    );
    quieto(
      escrita,
      decidir(true),
      'En esta tira los resultados ya están decididos. Para decidirlos tú, elige la tira en la que el salto eres tú.',
    );
    const fin = tras(escrita.configuracion, varios(2));
    quieto(fin, SALTO, 'Ya no quedan saltos en la tira. Cambia algo o vuelve al principio.');
    expect(siguiente(fin)).toBeNull();
    expect(motorDePrediccion.alternativas?.(fin)).toEqual([]);
    const lector = iniciar(configurar({ tipo: 'lector' }));
    quieto(lector, SALTO, 'Falta tu parte: di si el salto se toma o no.');
    quieto(lector, varios(3), 'Falta tu parte: di si el salto se toma o no.');
    const mal = iniciar(configurar('SX'));
    quieto(
      mal,
      APOSTAR,
      'No se puede leer la tira. En la línea 1: Aquí solo valen S, si el salto se toma, y N, si no. Hay una «X».',
    );
    expect(siguiente(mal)).toBeNull();
  });

  it('en la tira del lector se puede decidir antes o después de ver la apuesta', () => {
    const lector = iniciar(configurar({ tipo: 'lector' }));
    expect(siguiente(lector)).toEqual(APOSTAR);
    const vista = reducir(lector, APOSTAR).estado;
    expect(siguiente(vista)).toEqual(decidir(true));
    expect(motorDePrediccion.alternativas?.(vista)).toEqual([decidir(true), decidir(false)]);
    expect(relato(vista, decidir(true))).toEqual([
      'Tu salto salta. Fallo: lo que ha entrado detrás no servía y se pierden 13 ciclos. El contador 4 sube de 1 a 2.',
    ]);
    expect(relato(lector, decidir(true))).toHaveLength(2);
    expect(reducir(lector, decidir(true)).estado).toEqual(reducir(vista, decidir(true)).estado);
    expect(relato(lector, APOSTAR)[0]).toMatch(/^El predictor apuesta a que tu salto no salta\./u);
  });
});

describe('las piezas', () => {
  it('cada predictor enseña solo lo que tiene', () => {
    const de = (tira: Tira | string, cambios: Partial<ConfiguracionDelPredictor>) =>
      piezas(iniciar(configurar(tira, cambios)));
    const fijas = ['tira', 'programa', 'apuesta', 'cuentas'];
    expect(de('S', { tipo: 'se-toma' })).toEqual(fijas);
    expect(de('S', { tipo: 'un-bit' })).toEqual([...fijas, 'contadores']);
    expect(de('S', { tipo: 'gshare' })).toEqual([...fijas, 'contadores', 'historia']);
    expect(de('S', { tipo: 'gshare', bitsDeHistoria: 0 })).toEqual([...fijas, 'contadores']);
    expect(de('S', { tipo: 'tage' })).toEqual([...fijas, 'contadores', 'historia', 'tabla-1', 'tabla-2']);
    expect(de(programa('jal f', 'f:', 'nop'), {})).toEqual([...fijas, 'contadores']);
    expect(de(programa('jal f', 'j fin', 'f:', 'ret', 'fin:'), {})).toEqual([
      ...fijas,
      'contadores',
      'pila',
      'destinos',
    ]);
    const sinNada = iniciar(configurar('S', { tipo: 'se-toma' }));
    for (const id of [
      'contadores',
      'historia',
      'pila',
      'destinos',
      'tabla-1',
      'contador-0',
      'salto-0',
      'salto-2',
      'sitio-9',
      'pila/0',
      'x',
      'tira/1/2',
      'salto-01',
    ])
      expect([id, examinar(sinNada, id)]).toEqual([id, null]);
  });

  it('la tira no enseña los saltos que no han pasado', () => {
    const estado = tras(configurar('SNS'), SALTO);
    expect(ver(estado, 'tira')).toMatchObject({ valor: '1 de 3', partes: ['salto-1', 'salto-2'] });
    expect(ver(estado, 'salto-1')).toMatchObject({
      nombre: 'Salto 1: salto A',
      valor: 'Se toma, fallado',
      padre: 'tira',
    });
    expect(ver(estado, 'salto-2').valor).toBe('Todavía no se sabe');
    expect(examinar(estado, 'salto-3')).toBeNull();
    const fin = tras(configurar('SNS'), varios(3));
    expect(ver(fin, 'tira').partes).toEqual(['salto-1', 'salto-2', 'salto-3']);
    expect(ver(fin, 'salto-2').valor).toBe('No se toma, fallado');
    const lector = tras(configurar({ tipo: 'lector' }), decidir(false));
    expect(ver(lector, 'tira')).toMatchObject({ valor: '1 salto tuyo', partes: ['salto-1'] });
    expect(ver(lector, 'salto-1').valor).toBe('No se toma, acertado');
  });

  it('una tira larga enseña los últimos 48', () => {
    const { partes } = ver(
      tras(configurar({ tipo: 'escrita', filas: 'S', repeticiones: 100 }), varios(70)),
      'tira',
    );
    expect([partes.length, partes[0], partes.at(-1)]).toEqual([48, 'salto-24', 'salto-71']);
  });

  it('cada salto del programa lleva su cuenta', () => {
    const estado = tras(
      configurar(
        programa(
          'li t0, 3',
          'bucle:',
          'addi t0, t0, -1',
          'bnez t0, bucle',
          'jal f',
          'j fin',
          'f:',
          'ret',
          'fin:',
        ),
      ),
      varios(9),
    );
    expect(ver(estado, 'programa')).toMatchObject({
      valor: '3 instrucciones de salto',
      partes: ['sitio-0', 'sitio-1', 'sitio-2'],
    });
    expect(ver(estado, 'sitio-0')).toMatchObject({
      nombre: 'Salto de 0x1008: bnez t0, bucle',
      valor: '2 fallos en 3 veces',
    });
    expect(cifra(ver(estado, 'sitio-0'), 'Veces que se ha tomado')).toBe('2');
    expect(ver(estado, 'sitio-1')).toMatchObject({ valor: 'No hace falta apostar', cifras: [] });
    expect(ver(estado, 'sitio-2')).toMatchObject({ valor: '0 fallos en 1 vez', cifras: [] });
    expect(ver(estado, 'salto-4').valor).toBe('Va a 0x1014');
    expect(ver(estado, 'salto-5').valor).toBe('Va a 0x1010, acertado');
    expect(ver(iniciar(estado.configuracion), 'sitio-0').valor).toBe('Aún no ha pasado');
  });

  it('la apuesta señala el contador del que sale, y entre salto y salto dice cómo fue', () => {
    const inicial = iniciar(configurar('SSN'));
    expect(ver(inicial, 'apuesta')).toMatchObject({ valor: 'Sin hacer', relaciones: [] });
    const apostada = reducir(inicial, APOSTAR).estado;
    expect(ver(apostada, 'apuesta')).toMatchObject({
      valor: 'No salta',
      relaciones: [{ tipo: 'copia', hacia: 'contador-0', explicacion: 'Vale 1 y dice que no.' }],
    });
    expect(ver(apostada, 'contador-0')).toMatchObject({
      valor: '1: no, sin mucha seguridad',
      relaciones: [{ tipo: 'controla', hacia: 'apuesta' }],
    });
    expect(ver(apostada, 'contador-1').relaciones).toEqual([]);
    expect(ver(tras(inicial.configuracion, SALTO), 'apuesta').valor).toBe('La última fue que no, y falló');
    expect(ver(tras(inicial.configuracion, SALTO, SALTO), 'apuesta').valor).toBe(
      'La última fue que sí, y acertó',
    );
    expect(ver(tras(inicial.configuracion, SALTO, APOSTAR), 'apuesta').valor).toBe('Salta');
    expect(ver(tras(configurar('S', { tipo: 'se-toma' }), APOSTAR), 'apuesta')).toMatchObject({
      valor: 'Salta',
      relaciones: [],
    });
  });

  it('las cuentas dicen los aciertos y los ciclos', () => {
    expect(ver(iniciar(configurar('SSN')), 'cuentas')).toMatchObject({
      valor: 'Ninguna apuesta todavía',
      cifras: [],
    });
    const fin = ver(tras(configurar('SSN'), varios(3)), 'cuentas');
    expect(fin.valor).toBe('2 fallos en 3 apuestas');
    expect([cifra(fin, 'Aciertos'), cifra(fin, 'Ciclos perdidos')]).toEqual(['33,3 %', '26']);
    expect(cifra(ver(tras(configurar('NN'), varios(2)), 'cuentas'), 'Aciertos')).toBe('100 %');
  });

  it('la tabla enseña todos los contadores si caben, y si no, los que se han movido', () => {
    expect(ver(iniciar(configurar('S')), 'contadores')).toMatchObject({
      valor: '8 contadores de dos bits',
      nombre: 'Tabla de contadores',
    });
    expect(ver(iniciar(configurar('S')), 'contadores').partes).toHaveLength(8);
    expect(ver(iniciar(configurar('S', { tipo: 'un-bit', contadores: 1 })), 'contadores').valor).toBe(
      '1 contador de un bit',
    );
    const grande = configurar('SS\nNN\nSS', { contadores: 128 });
    expect(ver(iniciar(grande), 'contadores').partes).toEqual([]);
    expect(ver(tras(grande, APOSTAR), 'contadores').partes).toEqual(['contador-0']);
    expect(ver(tras(grande, varios(3), APOSTAR), 'contadores').partes).toEqual([
      'contador-0',
      'contador-1',
      'contador-2',
    ]);
    expect(
      ver(tras(configurar('S\nN', { contadores: 128, tipo: 'un-bit' }), varios(2)), 'contadores').partes,
    ).toEqual(['contador-0']);
    expect(examinar(iniciar(grande), 'contador-5')).toBeNull();
  });

  it('la historia se lee de izquierda a derecha, con el último resultado al final', () => {
    const estado = tras(configurar('SSN', { tipo: 'gshare', bitsDeHistoria: 4 }), varios(3));
    expect(ver(estado, 'historia')).toMatchObject({ valor: 'NSSN', relaciones: [{ hacia: 'contadores' }] });
    const tage = tras(configurar('SSN', { tipo: 'tage' }), varios(3));
    expect(ver(tage, 'historia')).toMatchObject({ valor: 'NSSN', relaciones: [{ hacia: 'tabla-1' }] });
  });

  it('TAGE enseña sus entradas ocupadas y cuál compite con cuál', () => {
    let estado = iniciar(configurar({ tipo: 'escrita', filas: 'SSSN', repeticiones: 20 }, { tipo: 'tage' }));
    while (estado.apuesta?.suplente?.tabla !== 1) {
      const accion = siguiente(estado);
      if (accion === null) throw new Error('Ninguna apuesta tiene suplente en la tabla 1');
      ({ estado } = reducir(estado, accion));
    }
    const { decide, suplente } = estado.apuesta;
    const id = `tabla-2/${String(decide?.entrada)}`;
    expect(ver(estado, 'apuesta').relaciones.map(({ tipo, hacia }) => [tipo, hacia])).toEqual([
      ['copia', id],
      ['compite', `tabla-1/${String(suplente.entrada)}`],
    ]);
    const entrada = ver(estado, id);
    expect(entrada).toMatchObject({ padre: 'tabla-2', relaciones: [{ tipo: 'controla', hacia: 'apuesta' }] });
    expect(entrada.valor).toMatch(/^[0-3]: no$|^[4-7]: sí$/u);
    expect(cifra(entrada, 'Etiqueta')).toBe(`0x${(decide?.etiqueta ?? 0).toString(16)}`);
    expect(ver(estado, `tabla-1/${String(suplente.entrada)}`).relaciones).toEqual([]);
    const tabla = ver(estado, 'tabla-2');
    expect(tabla.partes).toContain(id);
    expect(tabla.valor).toBe(
      `${String(tabla.partes.length)} ${tabla.partes.length === 1 ? 'entrada ocupada' : 'entradas ocupadas'} de 8`,
    );
    expect(ver(estado, 'contadores').nombre).toBe('Tabla 0, sin etiquetas');
    expect(examinar(estado, 'tabla-3')).toBeNull();
    expect(examinar(estado, 'tabla-2/99')).toBeNull();
  });

  it('la pila y los últimos destinos', () => {
    const hondo = programa(
      'jal a',
      'j fin',
      'a:',
      'mv s1, ra',
      'jal b',
      'mv ra, s1',
      'ret',
      'b:',
      'ret',
      'fin:',
    );
    const vacia = iniciar(configurar(hondo));
    expect(ver(vacia, 'pila')).toMatchObject({ valor: 'Vacía', partes: [] });
    expect(ver(vacia, 'destinos').valor).toBe('Ninguno todavía');
    expect(ver(iniciar(configurar(hondo, { pila: 0 })), 'pila').valor).toBe('No hay');
    const llena = tras(vacia.configuracion, varios(2));
    expect(ver(llena, 'pila')).toMatchObject({ valor: '2 de 2', partes: ['pila/0', 'pila/1'] });
    expect(ver(llena, 'pila/1')).toMatchObject({
      valor: '0x1010',
      padre: 'pila',
      nombre: 'Dirección 2 de la pila',
    });
    expect(ver(llena, 'pila/1').explicacion).toContain('la usará la próxima vuelta');
    expect(ver(llena, 'pila/0').explicacion).toContain('Espera a que vuelvan');
    const apuesta = reducir(llena, APOSTAR).estado;
    expect(ver(apuesta, 'apuesta')).toMatchObject({
      valor: 'Irá a 0x1010',
      relaciones: [{ tipo: 'copia', hacia: 'pila' }],
    });
    const despues = tras(vacia.configuracion, varios(3));
    expect(ver(despues, 'destinos').valor).toBe('0x1018 fue a 0x1010');
    expect(ver(despues, 'apuesta').valor).toBe('La última fue un destino, y acertó');
    const sinPila = tras(configurar(hondo, { pila: 0 }), varios(2), APOSTAR);
    expect(ver(sinPila, 'apuesta')).toMatchObject({ valor: 'No sabe adónde irá', relaciones: [] });
    const repetido = programa(
      'li a1, 2',
      'li a0, 0x1008',
      'addi a1, a1, -1',
      'bltz a1, fin',
      'jr a0',
      'fin:',
    );
    expect(ver(tras(configurar(repetido), varios(3), APOSTAR), 'apuesta')).toMatchObject({
      valor: 'Irá a 0x1008',
      relaciones: [{ tipo: 'copia', hacia: 'destinos' }],
    });
  });
});

describe('las preguntas de las escenas', () => {
  const respuesta = (escena: EscenaDePrediccion): readonly [string | undefined, string] => {
    const dada = responderEscena(motorDePrediccion, escena);
    if (dada?.clase !== 'respondida') throw new Error(JSON.stringify(dada));
    return [escena.prediccion?.opciones[dada.opcion], dada.explicacion];
  };

  it('se contestan con las cifras que salen del motor', () => {
    expect(respuesta(escenarios.elArrayOrdenado)).toEqual([
      'La mitad, más o menos',
      expect.stringContaining('Se equivoca 16 de 32'),
    ]);
    expect(respuesta(escenarios.elBucleDeSiempre)).toEqual([
      '10, dos por cada salida',
      expect.stringContaining('6 fallos'),
    ]);
    expect(respuesta(escenarios.dosSaltosUnContador)).toEqual([
      'Ninguna',
      expect.stringContaining('hay 1 fallo en total'),
    ]);
    expect(respuesta(escenarios.unoDependeDelOtro)).toEqual([
      'Solo `bgez`, el segundo',
      expect.stringContaining('pasa de 10 fallos a 2'),
    ]);
    expect(respuesta(escenarios.mirarMasAtras)).toEqual([
      'La que mira 16',
      expect.stringContaining('6 fallos de TAGE contra 16'),
    ]);
    expect(respuesta(escenarios.enganaAlPredictor)).toEqual([
      'Ninguna',
      expect.stringContaining('Acierta 0 de 20'),
    ]);
    expect(respuesta(escenarios.laPilaDeRetornos)).toEqual([
      'Las 9',
      expect.stringContaining('Con la pila son 0'),
    ]);
    expect(respuesta(escenarios.masHondoQueLaPila)).toEqual([
      '3',
      expect.stringContaining('con ocho sitios, 0'),
    ]);
  });

  it('las dos listas suman lo mismo', () => {
    const { configuracion, comparar } = escenarios.elArrayOrdenado;
    const datosDe = ({ tira }: ConfiguracionDePrediccion): readonly number[] =>
      tira.tipo === 'programa' ? (tira.datos ?? []) : [];
    const izquierda = datosDe(configuracion);
    const derecha = comparar === undefined ? [] : datosDe(comparar.configuracion);
    expect(derecha).toEqual(izquierda.toSorted((a, b) => a - b));
    expect(derecha).not.toEqual(izquierda);
  });
});

describe('los invariantes', () => {
  const estado = tras(configurar('SSN\nNSS', { tipo: 'gshare' }), varios(3), APOSTAR);
  const cumplen = (otro: EstadoDePrediccion): readonly boolean[] =>
    motorDePrediccion.invariantes.map(({ seCumple }) => seCumple(otro));

  it('notan una cuenta de más, un recuerdo inventado y una apuesta que hace trampa', () => {
    expect(cumplen(estado)).toEqual([true, true, true]);
    expect(
      cumplen({ ...estado, cuentas: estado.cuentas.map((una) => ({ ...una, veces: una.veces + 1 })) })[0],
    ).toBe(false);
    expect(
      cumplen({ ...estado, cuentas: estado.cuentas.map((una) => ({ ...una, fallos: una.fallos + 1 })) })[0],
    ).toBe(false);
    expect(cumplen({ ...estado, recuerdos: { ...estado.recuerdos, historia: 0 } })[1]).toBe(false);
    const { apuesta } = estado;
    if (apuesta === null) throw new Error('Falta la apuesta');
    expect(cumplen({ ...estado, apuesta: { ...apuesta, tomado: !apuesta.tomado } })[2]).toBe(false);
    expect(cumplen({ ...estado, tira: [] })[2]).toBe(false);
  });
});
