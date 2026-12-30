import { describe, expect, it } from 'vitest';
import { escenariosDeCache } from '#dominio/laboratorios/lab02/cache/escenarios.ts';
import { mesaDeCache } from '#dominio/laboratorios/lab02/cache/mesa.ts';
import { defectosDeMesa } from '#dominio/laboratorios/lab02/cache/motor.ts';
import type { ConfiguracionDeMesa } from '#dominio/laboratorios/lab02/cache/tipos.ts';
import { acciones, ajustes } from './ajustes.ts';

const { motor } = mesaDeCache;

const libre = escenariosDeCache.find(({ id }) => id === 'libre')?.configuracion;

function mesaLibre(): ConfiguracionDeMesa {
  if (libre === undefined) throw new Error('No está la escena libre');
  return libre;
}

function poner(mesa: ConfiguracionDeMesa, id: string, valor: string): ConfiguracionDeMesa {
  const ajuste = ajustes.find((uno) => uno.id === id);
  if (ajuste === undefined || ajuste.clase === 'numero' || ajuste.clase === 'activar') {
    throw new Error(`No hay ajuste «${id}»`);
  }
  const puesta = ajuste.poner(mesa, valor);
  if ('error' in puesta) throw new Error(puesta.error);
  return puesta;
}

const elecciones = ajustes.flatMap((ajuste) =>
  ajuste.clase === 'elegir' ? ajuste.opciones.map(({ valor }) => [ajuste.id, valor] as const) : [],
);

describe('los ajustes', () => {
  it('la escena empieza en una combinación que se puede elegir', () => {
    for (const ajuste of ajustes) {
      if (ajuste.clase !== 'elegir') continue;
      expect(ajuste.opciones.map(({ valor }) => valor)).toContain(ajuste.leer(mesaLibre()));
    }
  });

  it.each(elecciones)(
    '«%s» en «%s» se lee como se pone y deja una caché que funciona con cualquier otra',
    (id, valor) => {
      for (const [otro, suyo] of elecciones) {
        const mesa = poner(poner(mesaLibre(), otro, suyo), id, valor);
        expect(defectosDeMesa(mesa), `${otro} = ${suyo}`).toEqual([]);
        const ajuste = ajustes.find((uno) => uno.id === id);
        expect(ajuste?.leer(mesa), `${otro} = ${suyo}`).toBe(valor);
      }
    },
  );

  it('con una L2 exclusiva no se puede escribir en el acto, y elegirlo la cambia', () => {
    const exclusiva = poner(mesaLibre(), 'segundo', 'exclusiva');
    const directa = poner(exclusiva, 'escritura', 'directa');
    expect(directa.carriles[0].cache.niveles[1]?.inclusion).toBe('no-inclusiva');
    expect(poner(directa, 'segundo', 'exclusiva').carriles[0].cache.niveles[0].escritura).toBe('diferida');
  });

  it('lee los números que escribas, y si no puede dice cuál está mal', () => {
    const texto = ajustes.find(({ id }) => id === 'lecturas');
    if (texto?.clase !== 'texto') throw new Error('Falta el ajuste de las lecturas');
    expect(texto.disponible?.(mesaLibre())).toBe(false);
    const mesa = poner(mesaLibre(), 'lecturas', ' 3, 5;63 ');
    expect(texto.disponible?.(mesa)).toBe(true);
    expect(texto.leer(mesa)).toBe('3 5 63');
    // Con otro programa enseña unas de muestra, que también valen.
    expect(texto.poner(mesaLibre(), texto.leer(mesaLibre()))).not.toHaveProperty('error');
    expect(texto.poner(mesa, '3 64')).toEqual({ error: '«64» no es un número del 0 al 63.' });
    // El aviso lleva las marcas del libro, así que los corchetes van protegidos.
    expect(texto.poner(mesa, 'a[3]')).toEqual({ error: String.raw`«a\[3\]» no es un número del 0 al 63.` });
    expect(texto.poner(mesa, '  ')).toEqual({ error: 'Escribe al menos un número.' });
    expect(texto.poner(mesa, '1 '.repeat(41))).toEqual({ error: 'Caben 40 lecturas, y hay 41.' });
  });
});

describe('lo que puede pedir el lector', () => {
  const alAcabarElPrimero = () => {
    let estado = motor.iniciar({ ...mesaLibre(), ritmo: 'acceso' });
    expect(acciones(estado)).toEqual([]);
    ({ estado } = motor.reducir(estado, { tipo: 'acceso' }));
    return estado;
  };

  it('la línea de al lado, otra del mismo conjunto y una escritura', () => {
    const estado = alAcabarElPrimero();
    expect(acciones(estado).map((accion) => motor.describir(accion, estado))).toEqual([
      'Tú lees `a[1][0]`',
      'Tú lees `a[2][0]`',
      'Tú escribes 99 en `a[0][0]`',
    ]);
  });

  it('nada mientras la caché está con otro acceso, ni donde no hay con qué comparar', () => {
    const { estado } = motor.reducir(motor.iniciar(mesaLibre()), { tipo: 'movimiento' });
    expect(acciones(estado)).toEqual([]);
    const sinGemela = motor.iniciar({ ...mesaLibre(), gemela: false, ritmo: 'acceso' });
    expect(acciones(motor.reducir(sinGemela, { tipo: 'acceso' }).estado)).toEqual([]);
  });
});
