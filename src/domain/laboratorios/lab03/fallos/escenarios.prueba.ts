import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenaComparada, partidaDe } from '../../nucleo/historias.ts';
import { comprometidas, marcosEnUso, proporcional, reservadas, residentes } from './consultas.ts';
import { mesaDeFallos } from './mesa.ts';
import type { EstadoDeFallos } from './motor.ts';

const { motor, escenarios } = mesaDeFallos;
type Escena = (typeof escenarios)[number];

function escena(id: string): Escena {
  const buscada = escenarios.find((una) => una.id === id);
  if (buscada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return buscada;
}
/** Cómo acaba una historia si nadie interviene, y en cuántos pasos. */
function acabar(una: Escena): { readonly estado: EstadoDeFallos; readonly pasos: number } {
  let estado = partidaDe(motor, una);
  let pasos = 0;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
    pasos += 1;
  }
  return { estado, pasos };
}
function lasDos(id: string): readonly [EstadoDeFallos, EstadoDeFallos] {
  const una = escena(id);
  const otra = escenaComparada(una);
  if (otra === null) throw new Error(`«${id}» no compara nada`);
  return [acabar(una).estado, acabar(otra).estado];
}
const final = (id: string): EstadoDeFallos => acabar(escena(id)).estado;
function respuesta(id: string): { readonly opcion: string | undefined; readonly explicacion: string } {
  const una = escena(id);
  const dada = responderEscena(motor, una);
  if (dada?.clase !== 'respondida') throw new Error('la escena no se puede responder');
  return { opcion: una.prediccion?.opciones[dada.opcion], explicacion: dada.explicacion };
}
const fallosDe = ({ hechos }: EstadoDeFallos) =>
  hechos.map(({ fallo, origen }) => (fallo === null ? 'sin fallo' : `${fallo}: ${origen ?? ''}`));
const senales = ({ procesos }: EstadoDeFallos) => procesos.map(({ nombre, senal }) => [nombre, senal]);

describe('la respuesta de cada escena', () => {
  it.each([
    ['reservar-no-es-tener', '3 páginas: las que ha usado'],
    ['la-primera-vez', 'Dos: uno por página'],
    ['el-cero-compartido', 'Uno'],
    ['escribir-donde-no-hay-nada', 'La segunda: esa dirección no es de ninguna región'],
    ['fallo-mayor', 'Menor: la página ya está en la memoria'],
    ['el-archivo-ya-estaba', 'Uno'],
    ['archivo-proyectado-compartido-y-privado', 'Lo que ha escrito A'],
    ['fork-sin-copiar', 'Una'],
    ['fork-sin-quitar-el-permiso', 'Lo que ha escrito su hijo'],
    ['rss-frente-a-pss', '5 páginas'],
    ['sobrecompromiso', 'Termina A, que es el que más ocupa'],
  ])('%s: %s', (id, esperada) => {
    expect(respuesta(id).opcion).toBe(esperada);
  });
  it('todas las escenas, menos la libre, preguntan algo', () => {
    expect(escenarios.filter(({ prediccion }) => prediccion === undefined).map(({ id }) => id)).toEqual([
      'libre',
    ]);
  });
  it('cada historia cabe entera en su horizonte, y no sobra', () => {
    for (const una of escenarios) {
      const otra = escenaComparada(una);
      const largos = [una, ...(otra === null ? [] : [otra])].map((historia) => acabar(historia).pasos);
      expect([una.id, una.horizonte]).toEqual([una.id, Math.max(...largos)]);
    }
  });
});

describe('lo que dicen los textos de las escenas es lo que pasa', () => {
  it('reservar-no-es-tener: 16 páginas de direcciones, 10 prometidas y 3 en la memoria', () => {
    const estado = final('reservar-no-es-tener');
    expect([reservadas(estado, 'A'), comprometidas(estado), residentes(estado, 'A')]).toEqual([16, 10, 3]);
    expect(respuesta('reservar-no-es-tener').explicacion).toMatch(/16.*10.*3/u);
  });
  it('la-primera-vez: la segunda escritura en la misma página no falla', () => {
    expect(fallosDe(final('la-primera-vez'))).toEqual(['menor: a-cero', 'sin fallo', 'menor: a-cero']);
  });
  it('el-cero-compartido: leer cuatro páginas son cuatro fallos y ningún marco', () => {
    const [leyendo, sinLeer] = lasDos('el-cero-compartido');
    expect(fallosDe(leyendo)).toEqual([...Array<string>(4).fill('menor: ceros-prestada'), 'menor: a-cero']);
    expect(fallosDe(sinLeer)).toEqual(['menor: a-cero']);
    expect([marcosEnUso(leyendo), marcosEnUso(sinLeer)]).toEqual([1, 1]);
    expect(respuesta('el-cero-compartido').explicacion).toContain('5 fallos');
  });
  it('escribir-donde-no-hay-nada: la primera escritura se arregla y la segunda termina el proceso', () => {
    const estado = final('escribir-donde-no-hay-nada');
    expect(estado.hechos.map(({ contenido, senal }) => [contenido, senal])).toEqual([
      ['hola', null],
      [null, 'SIGSEGV'],
    ]);
  });
  it('fallo-mayor: los dos procesos acaban usando el mismo marco', () => {
    const estado = final('fallo-mayor');
    expect(fallosDe(estado)).toEqual(['mayor: disco', 'menor: cache']);
    expect([marcosEnUso(estado), proporcional(estado, 'A'), proporcional(estado, 'B')]).toEqual([
      1, 0.5, 0.5,
    ]);
  });
  it('el-archivo-ya-estaba: un fallo menor frente a ocho mayores', () => {
    const [estaba, noEstaba] = lasDos('el-archivo-ya-estaba');
    expect([estaba, noEstaba].map(({ cuentas }) => [cuentas.menores, cuentas.mayores])).toEqual([
      [1, 0],
      [0, 8],
    ]);
  });
  it('archivo-proyectado-compartido-y-privado: el disco sigue sin saberlo', () => {
    const estado = final('archivo-proyectado-compartido-y-privado');
    expect(estado.disco['notas.txt']?.[0]).toBe('leche');
    expect(estado.marcos.flatMap((marco) => marco?.contenido ?? [])).toEqual(['pan', 'vino']);
  });
  it('fork-sin-copiar: una copia frente a tres, y dos fallos frente a ninguno', () => {
    const [alEscribir, todo] = lasDos('fork-sin-copiar');
    const despues = [alEscribir, todo].map(({ hechos }) => hechos.slice(-2).map(({ origen }) => origen));
    expect(despues).toEqual([
      ['copia', 'propia'],
      [null, null],
    ]);
    expect([alEscribir.cuentas.copias, todo.cuentas.copias]).toEqual([1, 3]);
  });
  it('fork-sin-quitar-el-permiso: quitándolo, el padre lee lo suyo', () => {
    const [sin, con] = lasDos('fork-sin-quitar-el-permiso');
    expect([sin, con].map(({ hechos }) => hechos.at(-1)?.contenido)).toEqual(['del hijo', 'del padre']);
  });
  it('rss-frente-a-pss: cada uno dice 4, y las partes suman lo que se ocupa y suben al terminar D', () => {
    const estado = final('rss-frente-a-pss');
    const partes = (de: EstadoDeFallos, nombres: readonly string[]) =>
      nombres.map((nombre) => Number(proporcional(de, nombre).toFixed(9)));
    expect(['A', 'B', 'C'].map((nombre) => residentes(estado, nombre))).toEqual([4, 4, 4]);
    expect(partes(estado, ['A', 'B', 'C'])).toEqual([1.5, 1.5, 2]);
    expect([marcosEnUso(estado), estado.procesos.length]).toEqual([5, 3]);

    const una = escena('rss-frente-a-pss');
    let conD = partidaDe(motor, una);
    for (let paso = 1; paso < una.horizonte; paso += 1) {
      conD = motor.reducir(conD, motor.siguiente(conD) ?? { tipo: 'paso' }).estado;
    }
    expect(partes(conD, ['A', 'B', 'C', 'D'])).toEqual([1.083333333, 1.083333333, 1.75, 1.083333333]);
    expect(marcosEnUso(conD)).toBe(5);
  });
  it('sobrecompromiso: la petición que no cabe se acepta y la paga otro; sin él, se rechaza', () => {
    const [con, sin] = lasDos('sobrecompromiso');
    expect(senales(con)).toEqual([
      ['A', 'SIGKILL'],
      ['B', null],
    ]);
    expect(senales(sin)).toEqual([
      ['A', null],
      ['B', 'SIGSEGV'],
    ]);
  });
});
