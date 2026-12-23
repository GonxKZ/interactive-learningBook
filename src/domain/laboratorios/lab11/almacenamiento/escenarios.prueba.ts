import { describe, expect, it } from 'vitest';
import { claveDe } from '#aplicacion/laboratorio/datos.ts';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { sinClave } from './comun.ts';
import type { Cuentas } from './comun.ts';
import { escenariosDeAlmacen, llenado } from './escenarios.ts';
import { iniciar } from './estado.ts';
import type { AccionDeAlmacen, ConfiguracionDeAlmacen, EstadoDeAlmacen } from './estado.ts';
import { motorDeAlmacen } from './motor.ts';

type Escena = Escenario<ConfiguracionDeAlmacen, EstadoDeAlmacen, AccionDeAlmacen>;
interface Dada {
  readonly opcion: number;
  readonly explicacion: string;
}

function escena(id: string): Escena {
  const encontrada = escenariosDeAlmacen.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
}

function respuesta(id: string): Dada {
  const dada = responder(motorDeAlmacen, escena(id), { claveDe, maximo: 10_000 });
  if (dada?.clase !== 'respondida') throw new Error(`«${id}» se queda sin respuesta`);
  return dada;
}

/** Cómo acaba una configuración si nadie interviene. */
function finalDe(configuracion: ConfiguracionDeAlmacen): EstadoDeAlmacen {
  let estado = iniciar(configuracion);
  for (let paso = 0; paso < 400; paso += 1) {
    const accion = motorDeAlmacen.siguiente(estado);
    if (accion === null) return estado;
    ({ estado } = motorDeAlmacen.reducir(estado, accion));
  }
  throw new Error('No termina');
}

/** Los dos finales de una escena que compara, o el mismo dos veces si no compara. */
function finales(id: string): readonly [EstadoDeAlmacen, EstadoDeAlmacen] {
  const { configuracion, comparar } = escena(id);
  return [finalDe(configuracion), finalDe(comparar?.configuracion ?? configuracion)];
}

/** Qué se contestaría si la escena hubiera acabado de otro modo. */
function siAcabara(id: string, primera: EstadoDeAlmacen, segunda: EstadoDeAlmacen = primera): Dada {
  const { prediccion } = escena(id);
  if (prediccion === undefined) throw new Error('Sin pregunta');
  const una: Final<EstadoDeAlmacen> = { estado: primera, terminada: true };
  const otra: Final<EstadoDeAlmacen> = { estado: segunda, terminada: true };
  if (prediccion.segun === 'esta-historia') {
    return { opcion: prediccion.correcta([una]), explicacion: prediccion.explicacion([una]) };
  }
  return prediccion.segun === 'las-dos-historias'
    ? { opcion: prediccion.correcta([una, otra]), explicacion: prediccion.explicacion([una, otra]) }
    : { opcion: prediccion.correcta([una, otra]), explicacion: prediccion.explicacion([una, otra]) };
}

const conCuentas = (estado: EstadoDeAlmacen, cambios: Partial<Cuentas>): EstadoDeAlmacen => ({
  ...estado,
  cuentas: { ...estado.cuentas, ...cambios },
});

describe('lo que contesta cada escena', () => {
  it.each<readonly [string, number, readonly string[]]>([
    [
      'la-pagina-entera-por-un-byte',
      2,
      ['8216 bytes: 4120 en el registro y 4096 en la página', 'ya solo apunta 124 bytes'],
    ],
    ['apuntar-ahora-ordenar-luego', 1, ['El árbol ha leído 25 páginas', 'De momento van 1024 bytes.']],
    [
      'fundir-niveles',
      0,
      ['por niveles ha escrito 5,4, y el que va por tamaños, 3,3', 'ocupa 1,9 veces', 'y el otro, 2,6'],
    ],
    ['donde-esta-esta-clave', 1, ['Sin filtros, 6.', 'Con ellos, 0.', '10 bits por clave']],
    ['borrar-es-escribir', 1, ['al descubierto la versión 1,', 'tapa la vieja hasta que las dos']],
    ['se-va-la-luz', 2, ['Hay 17 finales posibles', 'pasa en 6 de esos finales']],
    ['media-pagina', 2, ['Desaparecen 3 claves', 'no se pierde ninguna']],
    [
      'el-registro-va-delante',
      1,
      [
        'Se lee la versión 3, y se había confirmado la 5.',
        'El 4 llegó al disco con la página y sin apunte.',
        'ese número no se da dos veces y la 30 vuelve',
      ],
    ],
    ['claves-en-orden', 1, ['Al 53\u00a0%, y al 67\u00a0% si llegan revueltas']],
    [
      'las-tres-cuentas',
      2,
      [
        '40,7 el árbol y 7,2 el LSM',
        '0,7 el árbol y 1,4 el LSM',
        '2,7 el árbol y 1,7 el LSM',
        'el 48\u00a0% es el registro',
      ],
    ],
  ])('%s', (id, opcion, dice) => {
    const dada = respuesta(id);
    expect(dada.opcion).toBe(opcion);
    for (const frase of dice) expect(dada.explicacion).toContain(frase);
  });

  it('en la escena libre no se pregunta nada', () => {
    expect(responder(motorDeAlmacen, escena('libre'), { claveDe, maximo: 10_000 })).toBeNull();
  });
});

describe('lo que contestaría si pasara otra cosa', () => {
  it('la-pagina-entera-por-un-byte', () => {
    const [final] = finales('la-pagina-entera-por-un-byte');
    const con = (enElRegistro: number, enLosDatos: number): number =>
      siAcabara('la-pagina-entera-por-un-byte', conCuentas(final, { enElRegistro, enLosDatos })).opcion;
    expect([con(124, 0), con(124, 4096), con(4120, 4096)]).toEqual([0, 1, 2]);
  });

  it('apuntar-ahora-ordenar-luego', () => {
    const [arbol, lsm] = finales('apuntar-ahora-ordenar-luego');
    const leyendo = (delArbol: number, delLsm: number): number =>
      siAcabara(
        'apuntar-ahora-ordenar-luego',
        conCuentas(arbol, { leidasAlEscribir: delArbol }),
        conCuentas(lsm, { leidasAlEscribir: delLsm }),
      ).opcion;
    expect([leyendo(3, 3), leyendo(3, 0), leyendo(0, 0)]).toEqual([0, 1, 2]);
    const sinVolcar = siAcabara('apuntar-ahora-ordenar-luego', arbol, conCuentas(lsm, { enLosDatos: 0 }));
    expect(sinVolcar.explicacion).not.toContain('De momento');
  });

  it('fundir-niveles', () => {
    const [niveles, tamanos] = finales('fundir-niveles');
    const escribiendo = (uno: number, otro: number): number =>
      siAcabara(
        'fundir-niveles',
        conCuentas(niveles, { enElRegistro: 0, enLosDatos: uno }),
        conCuentas(tamanos, { enElRegistro: 0, enLosDatos: otro }),
      ).opcion;
    expect([escribiendo(120, 100), escribiendo(100, 120), escribiendo(105, 100)]).toEqual([0, 1, 2]);
  });

  it('donde-esta-esta-clave', () => {
    const [con, sin] = finales('donde-esta-esta-clave');
    const leyendo = (una: number, otra: number): number =>
      siAcabara(
        'donde-esta-esta-clave',
        conCuentas(con, { leidasAlConsultar: una }),
        conCuentas(sin, { leidasAlConsultar: otra }),
      ).opcion;
    expect([leyendo(1, 1), leyendo(0, 6), leyendo(6, 6)]).toEqual([0, 1, 2]);
  });

  it('borrar-es-escribir', () => {
    const [pronto, conservada] = finales('borrar-es-escribir');
    expect(siAcabara('borrar-es-escribir', conservada, conservada).opcion).toBe(0);
    expect(siAcabara('borrar-es-escribir', pronto, pronto).explicacion).toContain('tampoco ha servido');
  });

  it('se-va-la-luz', () => {
    const [entero] = finales('se-va-la-luz');
    const { datos } = entero;
    if (datos.clase === 'lsm') throw new Error('Se esperaba un árbol');
    const rota: EstadoDeAlmacen = {
      ...entero,
      datos: { ...datos, cache: [], disco: { ...datos.disco, 2: null } },
    };
    const hoja = datos.disco[2];
    if (hoja?.tipo !== 'hoja') throw new Error('Se esperaba una hoja');
    const olvidada: EstadoDeAlmacen = {
      ...entero,
      datos: {
        ...datos,
        cache: [],
        disco: { ...datos.disco, 2: { ...hoja, celdas: sinClave(hoja.celdas, 25) } },
      },
    };
    expect(siAcabara('se-va-la-luz', entero, rota).opcion).toBe(0);
    expect(siAcabara('se-va-la-luz', entero, olvidada).opcion).toBe(1);
    expect(siAcabara('se-va-la-luz', entero).opcion).toBe(2);
  });

  it('media-pagina', () => {
    const [cambio, entera] = finales('media-pagina');
    expect(siAcabara('media-pagina', entera, entera).opcion).toBe(0);
    const una = cambio.confirmadas.filter(({ clave }) => clave === 20 || clave > 30);
    expect(siAcabara('media-pagina', { ...cambio, confirmadas: una }, entera).opcion).toBe(1);
    expect(siAcabara('media-pagina', cambio, cambio).explicacion).toContain('también se pierden');
  });

  it('el-registro-va-delante', () => {
    const [sin, con] = finales('el-registro-va-delante');
    expect(siAcabara('el-registro-va-delante', con, con).opcion).toBe(0);
    const { datos } = sin;
    if (datos.clase === 'lsm') throw new Error('Se esperaba un árbol');
    const rota: EstadoDeAlmacen = { ...sin, datos: { ...datos, cache: [], disco: { 1: null } } };
    expect(siAcabara('el-registro-va-delante', rota, con).opcion).toBe(2);
    expect(siAcabara('el-registro-va-delante', sin, sin).explicacion).toContain('tampoco vuelve');
  });

  it('claves-en-orden', () => {
    const [orden, azar] = finales('claves-en-orden');
    expect(siAcabara('claves-en-orden', azar, azar).opcion).toBe(2);
    const { datos } = orden;
    if (datos.clase === 'lsm') throw new Error('Se esperaba un árbol');
    const [hojas, caben] = llenado(orden);
    expect(hojas / caben).toBeLessThan(0.6);
    // Las mismas claves, en un árbol al que le caben veinte por hoja en lugar de cuarenta.
    const { escena: puesta } = orden;
    const llenas = {
      ...orden,
      escena: { ...puesta, medidas: { ...puesta.medidas, pagina: puesta.medidas.pagina / 2 } },
    };
    expect(siAcabara('claves-en-orden', llenas, azar).opcion).toBe(0);
    expect(llenado(finales('las-tres-cuentas')[1])).toEqual([0, 0]);
  });

  it('las-tres-cuentas', () => {
    const [arbol, lsm] = finales('las-tres-cuentas');
    expect(siAcabara('las-tres-cuentas', arbol, arbol).opcion).toBe(1);
    const mejor = conCuentas(arbol, { enElRegistro: 0, enLosDatos: 1, leidasAlConsultar: 0 });
    const sinRegistro: EstadoDeAlmacen =
      mejor.datos.clase === 'arbol' ? { ...mejor, datos: { ...mejor.datos, registro: [] } } : mejor;
    expect(siAcabara('las-tres-cuentas', sinRegistro, lsm).opcion).toBe(0);
    const peor = conCuentas(arbol, { leidasAlConsultar: 10 ** 6 });
    expect(siAcabara('las-tres-cuentas', peor, lsm).opcion).toBe(1);
  });
});
