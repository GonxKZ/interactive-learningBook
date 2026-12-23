/**
 * Lo que se lee, comparado con lo que hay. Muchas frases de esta mesa dicen qué pasaría si se fuera la luz: aquí se
 * va de verdad, vuelve, y se mira si era cierto. Se prueba con lo que haga el lector y con reglas quitadas.
 */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Pagina } from './arbol.ts';
import { REGLAS, buscarCelda } from './comun.ts';
import type { Operacion } from './comun.ts';
import { atiende, iniciar, visible } from './estado.ts';
import type { AccionDeAlmacen, ConfiguracionDeAlmacen, EstadoDeAlmacen } from './estado.ts';
import { motorDeAlmacen } from './motor.ts';
import type { SucesoDeAlmacen } from './sucesos.ts';

const clave = fc.integer({ min: 1, max: 14 }).map((orden) => orden * 5);
const pedido: fc.Arbitrary<Operacion> = fc.oneof(
  { weight: 5, arbitrary: fc.record({ tipo: fc.constant('pon' as const), clave }) },
  { weight: 3, arbitrary: fc.record({ tipo: fc.constantFrom('borra', 'lee'), clave }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('recorre' as const), clave, hasta: clave }) },
);

/** Lo que hace el lector, o algo que al azar casi nunca coincide: que la luz se vaya a mitad de una página. */
type Paso = AccionDeAlmacen | { readonly tipo: 'romper-una-pagina' };

const paso: fc.Arbitrary<Paso> = fc.oneof(
  { weight: 14, arbitrary: fc.constant({ tipo: 'seguir' } as const) },
  { weight: 4, arbitrary: pedido.map((operacion) => ({ tipo: 'pedir', operacion }) as const) },
  { weight: 2, arbitrary: fc.record({ tipo: fc.constant('cortar-la-luz' as const), aMedias: fc.boolean() }) },
  { weight: 3, arbitrary: fc.constant({ tipo: 'encender' } as const) },
  {
    weight: 2,
    arbitrary: fc.record({
      tipo: fc.constant('escribir-pagina' as const),
      pagina: fc.integer({ min: 1, max: 6 }),
    }),
  },
  { weight: 1, arbitrary: fc.constant({ tipo: 'poner-al-dia' } as const) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'romper-una-pagina' } as const) },
);

const partida: fc.Arbitrary<ConfiguracionDeAlmacen> = fc
  .record({
    motor: fc.constantFrom('arbol', 'lsm'),
    quitadas: fc.oneof(fc.constant([]), fc.subarray([...REGLAS])),
    marcos: fc.integer({ min: 2, max: 5 }),
    controlCada: fc.integer({ min: 0, max: 4 }),
    politica: fc.constantFrom('niveles', 'tamanos'),
    previas: fc.uniqueArray(clave, { maxLength: 9 }),
  })
  .map(({ politica, ...suyo }) => ({
    ...suyo,
    medidas: { pagina: 512, celda: 100, clave: 92, cabeceraDeApunte: 24 },
    forma: { politica, enMemoria: 3, enNivelCero: 2, razon: 2, porTabla: 2, porPagina: 4, bitsPorClave: 6 },
    deUnaVez: 0,
    cortes: 0,
    pedidos: [],
    guion: [],
  }));

const hacer = (estado: EstadoDeAlmacen, una: AccionDeAlmacen): EstadoDeAlmacen =>
  motorDeAlmacen.reducir(estado, una).estado;

/** Las acciones que hay detrás de un paso. Para romper una página se sigue hasta que toque escribir alguna. */
function accionesDe(estado: EstadoDeAlmacen, este: Paso): readonly AccionDeAlmacen[] {
  if (este.tipo !== 'romper-una-pagina') return [este];
  const romper: AccionDeAlmacen = { tipo: 'cortar-la-luz', aMedias: true };
  const antes: AccionDeAlmacen[] = [];
  for (let actual = estado; antes.length < 12 && hacer(actual, romper) === actual;) {
    antes.push({ tipo: 'seguir' });
    actual = hacer(actual, { tipo: 'seguir' });
  }
  return [...antes, romper, { tipo: 'encender' }];
}

/** Se va la luz ahora, vuelve, y se rehace lo que se pueda. */
function trasUnCorte(estado: EstadoDeAlmacen): EstadoDeAlmacen {
  let actual = hacer(estado.luz ? hacer(estado, { tipo: 'cortar-la-luz', aMedias: false }) : estado, {
    tipo: 'encender',
  });
  while (actual.tarea?.tipo === 'recupera') actual = hacer(actual, { tipo: 'seguir' });
  return actual;
}

/** Si no hay luz, vuelve, y se rehace lo que quede por rehacer. */
function alAcabarDeRecuperar(estado: EstadoDeAlmacen): EstadoDeAlmacen {
  let actual = estado.luz ? estado : hacer(estado, { tipo: 'encender' });
  while (actual.tarea?.tipo === 'recupera') actual = hacer(actual, { tipo: 'seguir' });
  return actual;
}

/** Si al seguir leyendo el registro sale un cambio de esa clave más nuevo que el que se tiene. */
function quedaPorLeer(estado: EstadoDeAlmacen, clave: number, version: number): boolean {
  let actual = estado.luz ? estado : hacer(estado, { tipo: 'encender' });
  while (actual.tarea?.tipo === 'recupera') {
    const { estado: siguiente, sucesos } = motorDeAlmacen.reducir(actual, { tipo: 'seguir' });
    if (
      sucesos.some(
        (uno) => uno.tipo === 'rehace' && uno.escritura.clave === clave && uno.escritura.version > version,
      )
    ) {
      return true;
    }
    actual = siguiente;
  }
  return false;
}

/** Las claves de las que ahora no se encuentra lo que se confirmó. */
const faltan = (estado: EstadoDeAlmacen): readonly number[] =>
  estado.confirmadas
    .filter(({ clave: una, version, borra }) => {
      if (estado.tarea?.tipo === 'confirma' && estado.tarea.escritura.clave === una) return false;
      const hay = visible(estado, una);
      return borra ? hay !== null : hay === null || hay < version;
    })
    .map(({ clave: una }) => una);

function todas(estado: EstadoDeAlmacen): readonly PiezaViva[] {
  const bajar = (id: string, padre: string | null): readonly PiezaViva[] => {
    const pieza = motorDeAlmacen.examinar(estado, id);
    if (pieza === null) throw new Error(`«${padre ?? 'la mesa'}» nombra «${id}», y no existe`);
    if (pieza.padre !== padre) throw new Error(`«${id}» no dice que esté dentro de «${padre ?? 'la mesa'}»`);
    return [pieza, ...pieza.partes.flatMap((parte) => bajar(parte, id))];
  };
  return motorDeAlmacen.piezas(estado).flatMap((id) => bajar(id, null));
}

/** Lo que dice una copia de una clave, en una página o en una tabla. */
function juzgarCopia(estado: EstadoDeAlmacen, { id, valor, explicacion }: PiezaViva): boolean {
  const suya = Number(/(\d+)$/u.exec(id)?.[1]);
  const version = Number(/versión (\d+)$/u.exec(valor)?.[1]);
  const lapida = valor.startsWith('lápida');
  const hay = visible(estado, suya);
  const confirmada = buscarCelda(estado.confirmadas, suya);
  if (explicacion.endsWith('esta clave.')) return confirmada?.version === version;
  if (explicacion.includes('no se le ha contestado')) return (confirmada?.version ?? 0) < version;
  const [, donde] = /la nueva está en (.+)\.$/u.exec(explicacion) ?? [];
  if (donde !== undefined) {
    const { datos } = estado;
    if (datos.clase === 'lsm' || (atiende(estado) && (hay === null || hay <= version))) return false;
    // A medio recuperar, la raíz puede estar rota: se mira en las hojas.
    const enHojas = (paginas: readonly (Pagina | null)[]): readonly (readonly [string, number])[] =>
      paginas.flatMap((pagina) => {
        const celda = pagina?.tipo === 'hoja' ? buscarCelda(pagina.celdas, suya) : undefined;
        return pagina === null || celda === undefined
          ? []
          : [[`la página ${pagina.id}`, celda.version] as const];
      });
    const enDisco = enHojas(Object.values(datos.disco));
    const enCache = enHojas(datos.cache.map(({ pagina }) => pagina));
    const ultima = hay ?? Math.max(0, ...[...enDisco, ...enCache].map(([, una]) => una));
    const estaEn = (sitios: readonly (readonly [string, number])[], sitio?: string): boolean =>
      sitios.some(([pagina, una]) => una === ultima && (sitio === undefined || pagina === sitio));
    if (ultima <= version || (hay === null && ultima < (confirmada?.version ?? 0))) return false;
    return donde === 'memoria' ? estaEn(enCache) && !estaEn(enDisco) : estaEn(enDisco, donde);
  }
  if (explicacion.includes('falta rehacerlo')) return quedaPorLeer(estado, suya, version);
  if (explicacion.includes('no hay otra:')) {
    return (confirmada?.version ?? 0) > version && faltan(alAcabarDeRecuperar(estado)).includes(suya);
  }
  if (!atiende(estado)) return true;
  if (explicacion.startsWith('Es la que vale')) return hay === version;
  if (explicacion.startsWith('Una lápida')) return hay === null;
  if (explicacion.startsWith('Ya no vale')) return hay !== version;
  if (explicacion.startsWith('Ya no tendría que valer')) {
    return hay === (lapida ? null : version) && (confirmada?.version ?? 0) > version;
  }
  return true;
}

/** Si dos tablas de un nivel tienen claves del mismo tramo. */
function sePisanEn({ datos }: EstadoDeAlmacen, nivel: number): boolean {
  if (datos.clase === 'arbol') return false;
  const tramos = (datos.manifiesto[nivel] ?? []).map((id) =>
    (datos.archivos[id]?.celdas ?? []).map(({ clave: una }) => una),
  );
  return tramos.some((uno, orden) =>
    tramos
      .slice(orden + 1)
      .some((otro) => Math.min(...uno) <= Math.max(...otro) && Math.min(...otro) <= Math.max(...uno)),
  );
}

/** Lo que está mal en las fichas de un instante. */
function juzgarFichas(estado: EstadoDeAlmacen): readonly string[] {
  const mal: string[] = [];
  const despues = trasUnCorte(estado);
  const perdidas = faltan(despues);
  for (const pieza of todas(estado)) {
    const { id, explicacion } = pieza;
    const exigir = (cierto: boolean): void => {
      if (!cierto) mal.push(`${id}, ${pieza.valor}: ${explicacion}`);
    };
    if (id === 'clientes' && atiende(estado)) {
      exigir(/perdido|ha vuelto|han vuelto|no valen/u.test(explicacion) === faltan(estado).length > 0);
    }
    if (explicacion.includes('ya no se puede perder')) exigir(perdidas.length === 0);
    if (explicacion.includes('no hay nada que rehacer') && atiende(estado)) {
      exigir(estado.confirmadas.every((una) => visible(despues, una.clave) === visible(estado, una.clave)));
    }
    if (id === 'clientes' && explicacion.includes('todavía no valen')) {
      let acabada = estado;
      while (acabada.tarea?.tipo === 'obra') acabada = hacer(acabada, { tipo: 'seguir' });
      exigir(perdidas.length > 0 && faltan(acabada).length < faltan(estado).length);
    }
    const [, apunte, llevan = ''] =
      /no sabe nada del apunte (\d+), que ya llevan? las? páginas? (.+)\.$/u.exec(explicacion) ?? [];
    if (apunte !== undefined && estado.datos.clase === 'arbol') {
      const { disco, registro } = estado.datos;
      exigir(!registro.some(({ lsn }) => lsn === Number(apunte)));
      exigir((llevan.match(/\d+/gu) ?? []).every((una) => disco[Number(una)]?.lsn === Number(apunte)));
    }
    if (id.includes('-clave-') || id.startsWith('nueva-')) exigir(juzgarCopia(estado, pieza));
    if (explicacion.includes('no se pisan')) exigir(!sePisanEn(estado, Number(id.slice('nivel-'.length))));
    if (!id.startsWith('marco-') || estado.datos.clase === 'lsm') continue;
    const pagina = estado.datos.cache.find((marco) => `marco-${marco.pagina.id}` === id)?.pagina;
    const suyas = pagina?.tipo === 'hoja' ? pagina.celdas : [];
    // A medio recuperar, la página todavía puede tener una versión que otro apunte va a cambiar.
    // Sin apuntar antes de escribir la página, un número se puede dar dos veces, y entonces no se rehacen.
    const seRepiten = estado.escena.quitadas.includes('apuntar-antes-de-escribir-la-pagina');
    if (explicacion.includes('habrá que rehacerlos') && atiende(estado) && !seRepiten) {
      exigir(suyas.every((celda) => visible(despues, celda.clave) === celda.version));
    }
    if (explicacion.includes('no habrá dónde')) {
      exigir(suyas.every((celda) => visible(despues, celda.clave) !== celda.version));
    }
    if (explicacion.includes('ya se les ha dicho')) exigir(estado.datos.porEscribir.length > 0);
    if (explicacion.includes('a nadie') && estado.tarea?.tipo === 'confirma') {
      const { clave: una, version, borra } = estado.tarea.escritura;
      // Al partirse una hoja cambian varias páginas, y la clave nueva está solo en una de ellas.
      const suya = suyas.some((celda) => celda.clave === una);
      exigir(borra || !suya || visible(despues, una) !== version);
    }
  }
  return mal;
}

/** Lo que está mal en la frase de un suceso. */
function juzgarSuceso(suceso: SucesoDeAlmacen, antes: EstadoDeAlmacen): readonly string[] {
  const { texto } = motorDeAlmacen.narrar(suceso);
  const { datos } = antes;
  const cierto = ((): boolean => {
    if (texto.startsWith('La memoria se ha llenado')) {
      return datos.clase === 'lsm' && datos.memtable.length >= antes.escena.forma.enMemoria;
    }
    if (datos.clase === 'lsm') return !texto.includes('nada que perder') || datos.memtable.length === 0;
    const enDisco = Object.values(datos.disco);
    if (texto.includes('nada que perder')) {
      return datos.porEscribir.length === 0 && !datos.cache.some(({ sucia }) => sucia);
    }
    if (texto.includes('la página está rota')) return enDisco.includes(null);
    if (suceso.tipo !== 'cambia') return true;
    const { clave: una } = suceso.escritura;
    if (texto.includes('No hay nada que quitar')) return visible(antes, una) === null;
    const esta = enDisco.some(
      (pagina) => pagina?.tipo === 'hoja' && buscarCelda(pagina.celdas, una) !== undefined,
    );
    if (texto.includes('tiene la de antes')) return esta;
    return !/todavía no la tiene|del disco no está/u.test(texto) || !esta;
  })();
  return cierto ? [] : [texto];
}

test.prop([partida, fc.array(paso, { minLength: 20, maxLength: 60, size: 'max' })], { numRuns: 100 })(
  'las frases, las fichas y las garantías dicen lo que hay',
  (configuracion, lista) => {
    let estado = iniciar(configuracion);
    const mal: string[] = [];
    const revisar = (): void => {
      for (const { nombre, seCumple, exigible } of motorDeAlmacen.invariantes) {
        if ((exigible?.(estado) ?? true) && !seCumple(estado)) mal.push(`incumple: ${nombre}`);
      }
      mal.push(...juzgarFichas(estado));
    };
    revisar();
    for (const este of lista) {
      for (const una of accionesDe(estado, este)) {
        const { estado: siguiente, sucesos } = motorDeAlmacen.reducir(estado, una);
        for (const suceso of sucesos) mal.push(...juzgarSuceso(suceso, estado));
        estado = siguiente;
        revisar();
        // Un `expect` en cada paso tardaría más que la propia mesa.
        if (mal.length > 0) expect(mal).toEqual([]);
      }
    }
    // Quitar reglas estropea los datos, pero nunca deja a los clientes esperando para siempre.
    let pasos = 0;
    for (let sigue = motorDeAlmacen.siguiente(estado); sigue !== null && pasos < 2000; pasos += 1) {
      estado = hacer(estado, sigue);
      sigue = motorDeAlmacen.siguiente(estado);
    }
    expect(motorDeAlmacen.siguiente(estado)).toBeNull();
    expect(estado.pedidos).toEqual([]);
  },
  60_000,
);
