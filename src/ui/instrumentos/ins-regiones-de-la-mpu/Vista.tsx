/**
 * Los 8 KiB de SRAM enteros, un byte al lado de otro, en filas de 96 como las de la pantalla. Así la pantalla se ve
 * dentro de la memoria, y la pila es la barra de la izquierda, que baja desde la dirección más alta.
 *
 * Debajo está ampliado el sitio donde empieza la pantalla, que es donde se encuentra con las variables. Allí cada
 * renglón son los ocho bytes de una partícula.
 */
import { useState } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { enHexadecimal, leerDireccion } from '#dominio/cortex-m/mapa.ts';
import type { Colocable, Estado } from '#dominio/instrumentos/ins-regiones-de-la-mpu/estado.ts';
import { mesaDeLaMpu } from '#dominio/instrumentos/ins-regiones-de-la-mpu/instrumento.ts';
import {
  cuantasLlenas,
  estropeadas,
  palabraEn,
} from '#dominio/instrumentos/ins-regiones-de-la-mpu/memoria.ts';
import {
  BYTES_DE_PUNTOS,
  BYTES_DE_SRAM,
  COLUMNAS,
  contiene,
  FIN_DE_SRAM,
  PARTICULAS,
  principioDeLosPuntos,
  sePisan,
  SRAM,
  tramosDe,
} from '#dominio/instrumentos/ins-regiones-de-la-mpu/programa.ts';
import type { Tramo } from '#dominio/instrumentos/ins-regiones-de-la-mpu/programa.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { conocidos, contorno, escritos, filasDe, sitioDe } from './filas.ts';
import type { Filas } from './filas.ts';
import { conSuPieza, guardadaEn, loEscrito, pasosDelPrograma } from './lupa.ts';
import type { RenglonConPieza } from './lupa.ts';

type Props = PropsDeVista<typeof mesaDeLaMpu>;

// — El programa y quien lo vigila ————————————————————————————————————————————————————————————————

const SENALES = {
  bien: 'M1.5 6.5L4.75 9.75 10.5 2.5',
  mal: 'M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5',
} as const;

const Senal = ({ como }: { readonly como: keyof typeof SENALES }) => (
  <svg className="mpu__senal" viewBox="0 0 12 12" aria-hidden="true">
    <path d={SENALES[como]} />
  </svg>
);

function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="mpu__programa" {...pieza('programa')}>
      <code data-de="main">main</code>
      <code data-de="dibujar">dibujar</code>
      <code data-de="main">main</code>
      {pasosDelPrograma(estado).map(({ fase, nombre, como }) => (
        <span key={fase} className="mpu__paso" data-como={como.replace(' ', '-')}>
          {como === 'hecho' && <Senal como="bien" />}
          {como === 'falla' && <Senal como="mal" />}
          {nombre}
        </span>
      ))}
    </div>
  );
}

function loQueHaceLaMpu({ configuracion: { guardia }, fallo }: Estado): string {
  if (fallo?.clase === 'mpu') return `no pasa ${enHexadecimal(fallo.direccion)}`;
  return guardia === null ? 'apagada, pasa todo' : 'mira cada acceso';
}

function Vigilante({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const para = estado.fallo?.clase === 'mpu';
  return (
    <div className="mpu__vigilante" data-apagada={estado.configuracion.guardia === null ? '' : undefined}>
      <span className="mpu__puerta" data-cerrada={para ? '' : undefined} {...pieza('mpu')}>
        <b>MPU</b>
        <span data-valor>{loQueHaceLaMpu(estado)}</span>
        {para && <Senal como="mal" />}
      </span>
      <svg className="mpu__flecha" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M5 10V1M2 4L5 1 8 4" {...relacion('mpu', 'programa')} />
      </svg>
    </div>
  );
}

// — La SRAM ——————————————————————————————————————————————————————————————————————————————————————

const enTantos = (parte: number, todo: number): string => `${(100 * parte) / todo}%`;

/** Las filas que ocupa un trozo de memoria, de arriba abajo, en tantos por ciento del alto de la hoja. */
function banda(filas: Filas, { desde, cuantos }: Tramo): Medidas {
  const arriba = sitioDe(filas, desde + cuantos - 1).fila;
  const abajo = sitioDe(filas, desde).fila + 1;
  return {
    '--arriba': enTantos(arriba, filas.cuantas),
    '--alto': enTantos(abajo - arriba, filas.cuantas),
  };
}

interface Etiqueta {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly dice: string;
  /** Si ahí ya no está lo que se guardó. */
  readonly mal?: boolean;
  readonly tramo: Tramo;
}

const loQueDiceLaCaja = (estado: Estado): string => {
  if (cuantasLlenas(estado) < PARTICULAS) return 'ruido';
  const malas = estropeadas(estado).length;
  return malas === 0 ? 'llena' : malas === 1 ? '1 cambiada' : `${malas} cambiadas`;
};

function loQueDiceLaPantalla({ configuracion, fase }: Estado): string {
  switch (fase.tipo) {
    case 'llenar':
    case 'guardar':
      return 'sin borrar';
    case 'borrar': {
      const borrados = fase.desde - principioDeLosPuntos(configuracion.pila);
      return borrados === 0 ? 'sin borrar' : `${borrados} a cero`;
    }
    case 'dibujar':
      return fase.desde === 0 ? 'a cero' : 'a medias';
    case 'contar':
    case 'fin':
      return 'pintada';
  }
}

const haGuardado = ({ fase }: Estado): boolean => fase.tipo !== 'llenar' && fase.tipo !== 'guardar';

/** Los nombres que van al margen, de la dirección más alta a la más baja. Los que ya están en la lupa no se repiten. */
function etiquetasDe(estado: Estado): readonly Etiqueta[] {
  const { configuracion, sram, fallo } = estado;
  const { caja, quietas, registros, puntos } = tramosDe(configuracion);
  const { guardia } = configuracion;
  const enLaLupa = new Set(conSuPieza(estado).map(({ pieza }) => pieza));
  const valor = palabraEn(sram, configuracion.quietas);
  const rotos = fallo?.clase === 'vuelta';
  const todas: readonly Etiqueta[] = [
    {
      id: 'caja',
      nombre: 'caja',
      dice: loQueDiceLaCaja(estado),
      mal: estropeadas(estado).length > 0,
      tramo: caja,
    },
    { id: 'quietas', nombre: 'quietas', dice: valor === null ? 'ruido' : String(valor), tramo: quietas },
    {
      id: 'registros',
      nombre: 'R7 y LR',
      dice: rotos ? 'estropeados' : haGuardado(estado) ? 'guardados' : 'sin guardar',
      mal: rotos,
      tramo: registros,
    },
    { id: 'puntos', nombre: 'pantalla', dice: loQueDiceLaPantalla(estado), tramo: puntos },
    ...(guardia === null
      ? []
      : [
          {
            id: 'region-0',
            nombre: 'región 0',
            dice: `${guardia.tamano} bytes`,
            tramo: { desde: guardia.base, cuantos: guardia.tamano },
          },
        ]),
  ];
  const centro = ({ tramo: { desde, cuantos } }: Etiqueta): number => desde + cuantos / 2;
  return todas.filter(({ id }) => !enLaLupa.has(id)).toSorted((una, otra) => centro(otra) - centro(una));
}

/** De un trozo solo se dibuja lo que cae dentro de las filas. */
function recortado(filas: Filas, { desde, cuantos }: Tramo): Tramo | null {
  const [empieza, acaba] = [Math.max(desde, filas.origen), Math.min(desde + cuantos, FIN_DE_SRAM)];
  return acaba > empieza ? { desde: empieza, cuantos: acaba - empieza } : null;
}

function Bytes({
  estado,
  anterior,
  sucesos,
  filas,
}: Pick<Props, 'estado' | 'anterior' | 'sucesos'> & { readonly filas: Filas }) {
  const { configuracion, sram } = estado;
  const { caja, quietas, puntos } = tramosDe(configuracion);
  const { guardia } = configuracion;
  const region = guardia === null ? null : recortado(filas, { desde: guardia.base, cuantos: guardia.tamano });
  const toda: Tramo = { desde: SRAM, cuantos: BYTES_DE_SRAM };
  return (
    <svg
      className="mpu__bytes"
      viewBox={`0 0 ${COLUMNAS} ${filas.cuantas}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="mpu__ruido" d={contorno(filas, toda)} />
      <path className="mpu__conocidos" d={conocidos(filas, sram)} />
      <path className="mpu__escritos" d={escritos(filas, sram)} />
      {loEscrito({ estado, anterior, sucesos }).map((tramo) => (
        <path key={tramo.desde} className="mpu__ahora" d={contorno(filas, tramo)} />
      ))}
      <path className="mpu__borde" d={contorno(filas, caja)} />
      <path className="mpu__borde" d={contorno(filas, quietas)} />
      {haGuardado(estado) && <path className="mpu__borde" data-de="puntos" d={contorno(filas, puntos)} />}
      {region !== null && <path className="mpu__prohibido" d={contorno(filas, region)} />}
    </svg>
  );
}

function Sram(props: Props) {
  const { estado, anterior, sucesos, pieza } = props;
  const { configuracion } = estado;
  const { puntos, registros } = tramosDe(configuracion);
  const filas = filasDe(configuracion.pila);
  const etiquetas = etiquetasDe(estado);
  const crecida = haGuardado(estado);
  const enLaPila: Tramo = crecida
    ? { desde: puntos.desde, cuantos: BYTES_DE_PUNTOS + registros.cuantos }
    : registros;
  return (
    <div className="mpu__sram" {...pieza('sram')}>
      <p className="mpu__rotulo">
        <span>
          SRAM<small>, 8 KiB</small>
        </span>
        <code>{enHexadecimal(FIN_DE_SRAM - 1)}</code>
      </p>
      <div className="mpu__hoja">
        <div
          className="mpu__pila"
          data-crecida={crecida ? '' : undefined}
          style={banda(filas, enLaPila)}
          {...pieza('pila')}
        >
          <span>pila</span>
        </div>
        <Bytes estado={estado} anterior={anterior} sucesos={sucesos} filas={filas} />
        <svg className="mpu__guias" viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">
          {etiquetas.map(({ id, tramo }, lugar) => {
            const { fila } = sitioDe(filas, tramo.desde + tramo.cuantos / 2);
            const alli = (100 * (fila + 0.5)) / filas.cuantas;
            const aqui = (100 * (lugar + 0.5)) / etiquetas.length;
            return <path key={id} d={`M0 ${alli}L10 ${aqui}`} />;
          })}
        </svg>
        <div className="mpu__etiquetas">
          {etiquetas.map(({ id, nombre, dice, mal = false, tramo }) => (
            <span
              key={id}
              className="mpu__etiqueta"
              data-id={id}
              data-mal={mal ? '' : undefined}
              style={banda(filas, tramo)}
              {...pieza(id)}
            >
              <b>{nombre}</b>
              <small data-valor>{dice}</small>
            </span>
          ))}
        </div>
      </div>
      <p className="mpu__rotulo">
        <code>{enHexadecimal(SRAM)}</code>
      </p>
    </div>
  );
}

// — La lupa ———————————————————————————————————————————————————————————————————————————————————————

const comoEsta = (byte: string): string =>
  byte === '' ? 'nada' : byte === '··' ? 'ruido' : byte === '00' ? 'cero' : 'escrito';

function Celdas({
  renglon,
  ahora,
  fallo,
}: {
  readonly renglon: RenglonConPieza;
  readonly ahora: readonly Tramo[];
  readonly fallo: Estado['fallo'];
}) {
  const { bytes, duenos, desde } = renglon;
  const juntos = bytes.length > 8;
  const medidas: Medidas = { '--cuantos': bytes.length };
  return (
    <code className="mpu__celdas" data-juntos={juntos ? '' : undefined} style={medidas}>
      {bytes.map((byte, lugar) => (
        <i
          key={lugar}
          data-como={comoEsta(byte)}
          data-de={duenos[lugar]}
          data-ahora={ahora.some((tramo) => contiene(tramo, desde + lugar)) ? '' : undefined}
          data-falla={fallo?.direccion === desde + lugar ? '' : undefined}
        >
          {!juntos && comoEsta(byte) !== 'ruido' ? byte : ''}
        </i>
      ))}
    </code>
  );
}

function Lupa({ estado, anterior, sucesos, pieza, relacion }: Props) {
  const { configuracion, fallo } = estado;
  const renglones = conSuPieza(estado);
  const ahora = loEscrito({ estado, anterior, sucesos });
  const { caja, puntos } = tramosDe(configuracion);
  const enLaFila = renglones.filter(({ columna }) => columna !== null).length;
  const comunes = renglones.flatMap(({ columna, duenos }, lugar) =>
    columna !== null && duenos.includes('caja') ? [lugar] : [],
  );
  const [primero, ultimo] = [comunes[0], comunes.at(-1)];
  const deLosComunes: Medidas = {
    '--lugar': primero ?? 0,
    '--renglones-suyos': (ultimo ?? 0) - (primero ?? 0) + 1,
  };
  const deLaFila: Medidas = { '--renglones-suyos': enLaFila };
  // Los renglones seguidos de la misma pieza van dentro de un solo elemento.
  const grupos = Map.groupBy(renglones.entries(), ([lugar, { pieza: suya }]) => suya ?? `suelto-${lugar}`);
  return (
    <div className="mpu__lupa">
      <p className="mpu__rotulo">Donde empieza la pantalla, byte a byte</p>
      <div className="mpu__renglones">
        {[...grupos].map(([clave, suyos]) => {
          const [primerRenglon] = suyos;
          if (primerRenglon === undefined) return null;
          const [lugar, { pieza: suya }] = primerRenglon;
          const medidas: Medidas = { '--lugar': lugar, '--renglones-suyos': suyos.length };
          return (
            <div key={clave} className="mpu__grupo" style={medidas} {...(suya === null ? {} : pieza(suya))}>
              {suyos.map(([, renglon]) => (
                <div
                  key={renglon.desde}
                  className="mpu__renglon"
                  data-solo={suya !== null && suyos.length === 1 ? '' : undefined}
                  data-mal={renglon.mal ? '' : undefined}
                >
                  <span className="mpu__nombre">
                    {renglon.nombre}
                    {renglon.pieza === 'quietas' && estado.cuenta !== null && <b>: {estado.cuenta}</b>}
                  </span>
                  <code className="mpu__direccion">
                    …{renglon.desde.toString(16).slice(-3).toUpperCase()}
                  </code>
                  <Celdas renglon={renglon} ahora={ahora} fallo={fallo} />
                </div>
              ))}
            </div>
          );
        })}
        {sePisan(caja, puntos) && primero !== undefined && (
          <span className="mpu__comun" style={deLosComunes} {...relacion('caja', 'puntos')} />
        )}
        <span className="mpu__fila" style={deLaFila} {...pieza('fila-0')}>
          <span>
            pantalla<small>, fila 0</small>
          </span>
        </span>
      </div>
    </div>
  );
}

// — Lo que cambia el lector ————————————————————————————————————————————————————————————————————————

const COSAS = [
  { cosa: 'caja', rotulo: 'la caja' },
  { cosa: 'quietas', rotulo: 'quietas' },
  { cosa: 'pila', rotulo: 'la pila' },
  { cosa: 'region', rotulo: 'la región' },
] as const;
type Cosa = (typeof COSAS)[number]['cosa'];

const TAMANOS = [32, 64, 128, 256, 512, 1024] as const;
const SIN_REGION = 0;

/** Una frase con huecos: qué se mueve, adónde y, si es la región, cuánto mide. Al tocar una pieza del dibujo se elige sola. */
function Mandos({ estado, actuar, pieza }: Pick<Props, 'estado' | 'actuar' | 'pieza'>) {
  const { caja, quietas, pila, guardia } = estado.configuracion;
  const [cosa, elegir] = useState<Cosa>('pila');
  const [borrador, escribir] = useState<string | null>(null);
  const [otroTamano, medir] = useState<number | null>(null);
  const [vista, ver] = useState<Cosa | null>(null);
  const cambiarDeCosa = (otra: Cosa): void => {
    elegir(otra);
    escribir(null);
    medir(null);
  };
  const tocada =
    COSAS.find(({ cosa: una }) => pieza(una === 'region' ? 'mpu' : una)['data-elegida'] === '')?.cosa ?? null;
  if (tocada !== vista) {
    ver(tocada);
    if (tocada !== null) cambiarDeCosa(tocada);
  }
  const sitios: Readonly<Record<Colocable, number>> = { caja, quietas, pila };
  const ahora = cosa === 'region' ? (guardia?.base ?? 0x20000820) : sitios[cosa];
  const tamano = otroTamano ?? guardia?.tamano ?? SIN_REGION;
  const quita = cosa === 'region' && tamano === SIN_REGION;
  const poner = (): void => {
    const en = leerDireccion(borrador ?? enHexadecimal(ahora)) ?? Number.NaN;
    actuar?.(
      cosa !== 'region'
        ? { tipo: 'colocar', que: cosa, en }
        : quita
          ? { tipo: 'quitar-region' }
          : { tipo: 'poner-region', base: en, tamano },
    );
    escribir(null);
    medir(null);
  };
  return (
    <form
      className="mpu__mandos"
      onSubmit={(evento) => {
        evento.preventDefault();
        poner();
      }}
    >
      <label>
        <span>Pon</span>
        <select
          aria-label="Qué se cambia de sitio"
          disabled={actuar === null}
          value={cosa}
          onChange={({ target }) => {
            const otra = COSAS.find(({ cosa: una }) => una === target.value);
            if (otra !== undefined) cambiarDeCosa(otra.cosa);
          }}
        >
          {COSAS.map(({ cosa: una, rotulo }) => (
            <option key={una} value={una}>
              {rotulo}
            </option>
          ))}
        </select>
      </label>
      <label className="mpu__sitio">
        <span>{cosa === 'pila' ? 'desde' : 'en'}</span>
        <input
          aria-label={cosa === 'pila' ? 'Desde dónde crece' : 'Dónde empieza'}
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          disabled={actuar === null || quita}
          value={borrador ?? enHexadecimal(ahora)}
          onChange={({ target }) => {
            escribir(target.value);
          }}
        />
      </label>
      {cosa === 'region' && (
        <label>
          <span>de</span>
          <select
            aria-label="Cuánto mide la región"
            disabled={actuar === null}
            value={tamano}
            onChange={({ target }) => {
              medir(Number(target.value));
            }}
          >
            <option value={SIN_REGION}>nada</option>
            {TAMANOS.map((uno) => (
              <option key={uno} value={uno}>
                {uno} B
              </option>
            ))}
          </select>
        </label>
      )}
      <button type="submit" disabled={actuar === null}>
        {quita ? 'quitar' : 'poner'}
      </button>
    </form>
  );
}

// — El dibujo —————————————————————————————————————————————————————————————————————————————————————

function Vista(props: Props) {
  const { estado, escena, paso, medio, pieza, relacion, actuar } = props;
  const libre = escena === 'libre';
  return (
    <Dibujo paso={paso}>
      <div className="mpu" data-libre={libre && medio === 'pantalla' ? '' : undefined}>
        <Programa estado={estado} pieza={pieza} />
        <Vigilante estado={estado} pieza={pieza} relacion={relacion} />
        <div className="mpu__baja">
          <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M5 0V100" {...relacion('programa', 'pila')} />
          </svg>
        </div>
        <Sram {...props} />
        <Lupa {...props} />
        {libre && medio === 'pantalla' && <Mandos estado={estado} actuar={actuar} pieza={pieza} />}
      </div>
    </Dibujo>
  );
}

// — Lo que viaja ———————————————————————————————————————————————————————————————————————————————————

/** Lo que hay en una dirección, si se ve en la lupa; si no, la pantalla entera. */
function dondeCae(estado: Estado, direccion: number): IdPieza {
  const renglon = conSuPieza(estado).find(({ desde, bytes }) =>
    contiene({ desde, cuantos: bytes.length }, direccion),
  );
  return renglon?.pieza ?? (renglon === undefined ? 'puntos' : 'fila-0');
}

function viajes({
  sucesos,
  estado,
}: {
  readonly sucesos: Props['sucesos'];
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'llena':
        return [{ desde: 'programa', hacia: 'caja', que: `${suceso.particulas} partículas` }];
      case 'guarda':
        return [{ desde: 'programa', hacia: 'registros', que: 'R7, LR' }];
      case 'borra':
        return [{ desde: 'programa', hacia: dondeCae(estado, suceso.desde), que: '00', tramo: [0, 0.6] }];
      case 'dibuja':
        return [{ desde: 'programa', hacia: dondeCae(estado, suceso.direccion), que: '01' }];
      case 'cuenta':
        return [
          { desde: 'caja', hacia: 'programa', que: String(PARTICULAS), tramo: [0, 0.5] },
          { desde: 'programa', hacia: 'quietas', que: String(suceso.quietas), tramo: [0.5, 1] },
        ];
      case 'falla': {
        const desde = { mpu: 'mpu', nadie: 'sram', vuelta: 'registros' }[suceso.fallo.clase];
        return [{ desde, hacia: 'programa', que: 'fallo', tramo: [0.6, 1] }];
      }
      case 'coloca':
      case 'pone-region':
      case 'quita-region':
      case 'rechaza':
      case 'acabado':
        return [];
    }
  });
}

export default registrarVista(mesaDeLaMpu, { Vista, viajes, guardadaEn });
