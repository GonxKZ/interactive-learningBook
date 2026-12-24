/**
 * La memoria arriba, la tarjeta abajo y el cable en medio. Las tiras de datos miden siempre lo mismo, y lo que cambia es
 * en cuántos trozos van cortadas. El cable tiene tanto cobre como bytes deja pasar. Debajo va el tiempo, a la misma
 * escala en las dos historias.
 */
import { useMemo } from 'react';
import type { ReactNode } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeTransferencias } from '#dominio/instrumentos/ins-calculadora-de-transferencias/instrumento.ts';
import {
  buferDe,
  buferesDe,
  bytesDe,
  lotesDe,
  porQueNoCopiar,
} from '#dominio/instrumentos/ins-calculadora-de-transferencias/motor.ts';
import { nombreDelEnlace, tiempo } from '#dominio/instrumentos/ins-calculadora-de-transferencias/textos.ts';
import type { Estado } from '#dominio/instrumentos/ins-calculadora-de-transferencias/tipos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Carriles } from '../formas/Carriles.tsx';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustables, ajustes } from './ajustes.ts';
import { carrilesDe, hastaDonde } from './tiempos.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeTransferencias>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;

/** Hasta cuántos lotes mide cada uno, en la tira, lo bastante para tocarlo con el dedo y llevar su número. */
const SE_TOCAN = 8;

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string =>
  mesaDeTransferencias.motor.examinar(estado, id)?.valor ?? '';
const dondeEsta = (estado: Estado, lote: number): IdPieza | null =>
  mesaDeTransferencias.motor.examinar(estado, `lote-${lote}`)?.padre ?? null;

const Titulo = ({ nombre, children }: { readonly nombre: string; readonly children?: ReactNode }) => (
  <p className="transf-titulo">
    <b>{nombre}</b>
    {children !== undefined && <span data-valor>{children}</span>}
  </p>
);

/** Todos los datos, cortados por donde se mandan. De lo que no está en esta caja queda el hueco. */
function Tira({ estado, caja, pieza }: DeEstado & { readonly caja: IdPieza }) {
  const { configuracion } = estado;
  const lotes = lotesDe(configuracion);
  const seTocan = lotes <= SE_TOCAN;
  return (
    <span className="transf-tira" data-se-tocan={seTocan ? '' : undefined}>
      {Array.from({ length: lotes }, (_, i) => i + 1).map((lote) => {
        const aqui = dondeEsta(estado, lote) === caja;
        const suyo: Medidas = { '--bytes': bytesDe(configuracion, lote) };
        return (
          <i
            key={lote}
            className="formas-caja"
            data-marca={aqui ? undefined : 'vacia'}
            style={suyo}
            {...(aqui && seTocan ? pieza(`lote-${lote}`) : {})}
          >
            {aqui && seTocan && <b>{lote}</b>}
          </i>
        );
      })}
    </span>
  );
}

/** Cuánto lleva recorrido el lote que va por el cable. Mientras se prepara el envío no se ha movido. */
const recorrido = ({ viaja, acaba }: { readonly viaja: number; readonly acaba: number }, momento: number) =>
  Math.min(1, Math.max(0, (momento - viaja) / Math.max(1, acaba - viaja)));

/** Un hilo por carril. Los de la cuarta generación llevan el doble, y son el doble de gruesos. */
function Cable({ estado, pieza, relacion }: DeEstado & Pick<Props, 'relacion'>) {
  const { configuracion, copiando, momento } = estado;
  const { carriles, generacion } = configuracion.enlace;
  const medidas: Medidas = { '--va': copiando === null ? 0 : recorrido(copiando, momento) };
  return (
    <div className="transf-cable" data-lleva={copiando === null ? undefined : ''} {...pieza('cable')}>
      <Titulo nombre={nombreDelEnlace(configuracion.enlace)} />
      <div className="transf-hilos" style={medidas}>
        <span data-generacion={generacion} aria-hidden {...relacion('cable', 'tarjeta')}>
          {Array.from({ length: carriles }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        {copiando === null ? (
          <span className="transf-parado">
            {porQueNoCopiar(estado) === 'sin-bufer' ? (
              <span {...relacion('cable', 'calculo')}>espera un búfer libre</span>
            ) : (
              'parado'
            )}
          </span>
        ) : (
          <span className="transf-lote formas-caja" data-marca="activa" {...pieza(`lote-${copiando.lote}`)}>
            <b>{copiando.lote}</b> <span data-valor>{valorDe(estado, `lote-${copiando.lote}`)}</span>
          </span>
        )}
      </div>
    </div>
  );
}

function Bufer({ estado, numero, pieza }: DeEstado & { readonly numero: number }) {
  const { configuracion, copiando, calculando, copiados, calculados } = estado;
  const suyo = [calculados + 1, calculados + 2].find(
    (lote) => lote <= copiados && buferDe(configuracion, lote) === numero,
  );
  const llega = copiando !== null && buferDe(configuracion, copiando.lote) === numero;
  return (
    <span
      className="transf-caja formas-caja"
      data-marca={suyo === undefined ? 'vacia' : suyo === calculando?.lote ? 'usada' : undefined}
      {...pieza(`bufer-${numero}`)}
    >
      <small>{buferesDe(configuracion) === 1 ? 'Búfer' : `Búfer ${numero}`}</small>
      {suyo === undefined ? (
        <span>{llega ? `llega el ${copiando.lote}` : 'libre'}</span>
      ) : (
        <b {...pieza(`lote-${suyo}`)}>lote {suyo}</b>
      )}
    </span>
  );
}

function Tarjeta({ estado, pieza }: DeEstado) {
  const { configuracion, calculando } = estado;
  const calcula = configuracion.calculo !== null;
  const buferes = Array.from({ length: buferesDe(configuracion) }, (_, i) => i + 1);
  const medidas: Medidas = { '--cajas': buferes.length + 1 };
  return (
    <div className="transf-tarjeta" {...pieza('tarjeta')}>
      <Titulo nombre="Tarjeta">{valorDe(estado, 'tarjeta')}</Titulo>
      {calcula ? (
        <>
          <div className="transf-dentro" style={medidas}>
            {buferes.map((numero) => (
              <Bufer key={numero} estado={estado} numero={numero} pieza={pieza} />
            ))}
            <span
              className="transf-caja transf-calculo formas-caja"
              data-marca={calculando === null ? undefined : 'activa'}
              {...pieza('calculo')}
            >
              <small>Cálculo</small>
              <span data-valor>{calculando === null ? 'parado' : `lote ${calculando.lote}`}</span>
            </span>
          </div>
          <div className="transf-acabados" {...pieza('acabados')}>
            <small>Acabados</small>
            <Tira estado={estado} caja="acabados" pieza={pieza} />
          </div>
        </>
      ) : (
        <Tira estado={estado} caja="tarjeta" pieza={pieza} />
      )}
    </div>
  );
}

function Vista({ estado, escena, paso, pieza, relacion }: Props) {
  const { configuracion, momento } = estado;
  const hasta = useMemo(() => hastaDonde(escena, configuracion), [escena, configuracion]);
  return (
    <Dibujo paso={paso}>
      <div className="transf">
        <div className="transf-memoria" {...pieza('memoria')}>
          <Titulo nombre="Memoria">{valorDe(estado, 'memoria')}</Titulo>
          <Tira estado={estado} caja="memoria" pieza={pieza} />
        </div>
        <Cable estado={estado} pieza={pieza} relacion={relacion} />
        <Tarjeta estado={estado} pieza={pieza} />
      </div>
      <div className="transf-tiempo">
        <Carriles
          carriles={carrilesDe(estado)}
          hasta={hasta}
          ahora={momento}
          escribir={tiempo}
          pieza={pieza}
        />
        <p className="transf-clave">
          <span>
            <i className="formas-caja" data-marca="apagada" /> preparar el envío
          </span>
          <span>
            <i className="formas-caja" data-marca="usada" />{' '}
            {configuracion.calculo === null ? 'llevarlo' : 'llevarlo, o calcular'}
          </span>
        </p>
      </div>
    </Dibujo>
  );
}

/** En las tiras con muchos trozos, cada uno está dentro de su caja, y se llega a él abriéndola. */
function guardadaEn(id: IdPieza, estado: Estado): IdPieza | null {
  if (!id.startsWith('lote-') || lotesDe(estado.configuracion) <= SE_TOCAN) return null;
  const caja = dondeEsta(estado, Number(id.slice('lote-'.length)));
  return caja === 'memoria' || caja === 'acabados' || caja === 'tarjeta' ? caja : null;
}

export default registrarVista(mesaDeTransferencias, { Vista, viajes, ajustes, ajustables, guardadaEn });
