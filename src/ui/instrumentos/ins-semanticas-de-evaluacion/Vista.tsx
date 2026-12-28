/**
 * Cuatro calles, una por semántica, y en cada una un corredor que lleva la misma llamada. Las estaciones están en fila: mirar
 * la condición, llamar al manejador, hacer la resta y seguir. Quien no para en una pasa por debajo. El que se topa con un tope
 * no llega más lejos, porque su programa se ha acabado, y debajo está lo que ha escrito cada uno por la terminal.
 *
 * Arriba se cambia lo que se pide y lo que hace el manejador, y las cuatro vuelven a la salida.
 */
import { useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { insSemanticasDeEvaluacion } from '#dominio/instrumentos/ins-semanticas-de-evaluacion/instrumento.ts';
import {
  GASTO_MAYOR,
  idDeSalida,
  motor,
  salidaDe,
  seCumple,
  SEMANTICAS,
  valeComoGasto,
} from '#dominio/instrumentos/ins-semanticas-de-evaluacion/motor.ts';
import type { Estado, Parada, Semantica } from '#dominio/instrumentos/ins-semanticas-de-evaluacion/motor.ts';
import type { Medidas } from '#ui/instrumentos/formas/comun.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { daRodeo, ESTACIONES, esFinal, rastroDe, sitioDe } from './calle.ts';

type Props = PropsDeVista<typeof insSemanticasDeEvaluacion>;
type Actuar = NonNullable<Props['actuar']>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const TRAMOS = ESTACIONES.length - 1;
const enLaEstacion = (estacion: (typeof ESTACIONES)[number]): Medidas => ({
  '--en': ESTACIONES.indexOf(estacion) / TRAMOS,
});

/* Lo que se llama ----------------------------------------------------------------------------------- */

/** Se escribe dentro de la propia llamada. Lo que no vale lo dice el campo. */
function Gasto({ estado, actuar }: { readonly estado: Estado; readonly actuar: Actuar }) {
  const { gasto } = estado;
  const [borrador, escribir] = useState({ de: gasto, texto: String(gasto) });
  const texto = borrador.de === gasto ? borrador.texto : String(gasto);
  const campo = useRef<HTMLInputElement>(null);
  const poner = (): void => {
    const pedido = Number(texto.replaceAll(/\s/gu, '').replace('−', '-'));
    if (texto.trim() === '' || !valeComoGasto(pedido)) {
      campo.current?.setCustomValidity(motor.narrar({ tipo: 'no-vale', gasto: pedido }).texto);
      campo.current?.reportValidity();
      return;
    }
    actuar({ tipo: 'pedir', gasto: pedido });
  };
  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault();
        poner();
      }}
    >
      <input
        ref={campo}
        type="text"
        size={String(GASTO_MAYOR).length}
        autoComplete="off"
        aria-label="Cuánto se pide"
        value={texto}
        onChange={({ target }) => {
          target.setCustomValidity('');
          escribir({ de: gasto, texto: target.value });
        }}
      />
      <button type="submit" className="toque">
        Llama
      </button>
    </form>
  );
}

/** La llamada y, al lado, con cuánto se la llama. Al comparar, los dos gastos ya vienen dados. */
const Cabecera = ({
  estado,
  escena,
  pieza,
  actuar,
}: Pick<Props, 'estado' | 'escena' | 'pieza' | 'actuar'>) => (
  <div className="calles-cabecera" data-se-escribe={si(escena !== 'pide-poco')}>
    <span {...pieza('llamada')}>
      <b data-valor>
        descontar({estado.saldo}, {estado.gasto})
      </b>
    </span>
    {actuar !== null && escena !== 'pide-poco' && <Gasto estado={estado} actuar={actuar} />}
  </div>
);

/* Las calles ----------------------------------------------------------------------------------------- */

/** Encima de cada estación, lo que hay en ella: si la condición es cierta, y qué hace el manejador. */
function Rotulos({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const { manejador } = estado;
  const alTocar = (evento: MouseEvent): void => {
    if (actuar === null) return;
    // Cambia lo que hace, y con eso basta: que no se abra además su nota.
    evento.preventDefault();
    actuar({ tipo: 'cambiar-manejador', manejador: manejador === 'avisa' ? 'lanza' : 'avisa' });
  };
  return (
    <div className="calles-rotulos">
      <small>llama</small>
      <span style={enLaEstacion('mira')} {...pieza('condicion')}>
        <small>pre</small>
        <b data-valor>{seCumple(estado) ? 'cierta' : 'falsa'}</b>
      </span>
      <span
        style={enLaEstacion('manejador')}
        data-se-toca={si(actuar !== null)}
        {...pieza('manejador')}
        onClick={alTocar}
      >
        <small>manejador</small>
        <b data-valor>{manejador}</b>
      </span>
      <small style={enLaEstacion('cuerpo')}>resta</small>
      <small>sigue</small>
    </div>
  );
}

/** Dónde está el corredor a medio camino. En un rodeo baja, va por debajo y vuelve a subir. */
function delCorredor(camino: readonly Parada[], acabaDeLlegar: boolean): Medidas {
  const ahora = camino.at(-1) ?? 'llama';
  const antes = (acabaDeLlegar ? camino.at(-2) : undefined) ?? ahora;
  const [de, a] = [sitioDe(antes), sitioDe(ahora)];
  return {
    '--de': de,
    '--a': a,
    '--x': de === a ? a : `calc(${de} + ${a - de} * var(--t))`,
    '--baja': daRodeo(antes, ahora) ? 1 : 0,
    '--sale-de-abajo': antes === 'atrapa' ? 1 : 0,
    '--se-queda-abajo': ahora === 'atrapa' ? 1 : 0,
  };
}

function Calle({
  semantica,
  estado,
  anterior,
  pieza,
}: { readonly semantica: Semantica } & Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const camino = estado.caminos[semantica];
  const acabaDeLlegar = anterior !== null && anterior.caminos[semantica].length < camino.length;
  const ahora = camino.at(-1) ?? 'llama';
  const salida = salidaDe(camino, estado);
  return (
    <div className="calle" {...pieza(semantica)}>
      <i className="calle-nombre">{semantica}</i>
      <div className="calle-via" style={delCorredor(camino, acabaDeLlegar)} aria-hidden="true">
        <svg viewBox={`0 0 ${TRAMOS} 1`} preserveAspectRatio="none">
          <polyline
            points={rastroDe(camino)
              .map(({ x, y }) => `${x},${y}`)
              .join(' ')}
          />
        </svg>
        {ESTACIONES.map((estacion) => (
          <i key={estacion} data-pasada={si(camino.includes(estacion))} style={enLaEstacion(estacion)} />
        ))}
        {esFinal(ahora) && (
          <>
            <b className="calle-tope" />
            <small>se acabó</small>
          </>
        )}
        <b className="calle-corredor" data-parado={si(esFinal(ahora))} />
      </div>
      <p className="calle-salida" {...pieza(idDeSalida(semantica))}>
        {salida.length === 0 ? (
          <small>no ha escrito nada</small>
        ) : (
          salida.map((renglon) => <span key={renglon}>{renglon}</span>)
        )}
      </p>
    </div>
  );
}

function Vista({ estado, anterior, escena, paso, pieza, actuar }: Props) {
  const medidas: Medidas = {
    '--t': `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
  };
  return (
    <Dibujo paso={paso}>
      <div className="calles" style={medidas}>
        <Cabecera estado={estado} escena={escena} pieza={pieza} actuar={actuar} />
        <Rotulos estado={estado} pieza={pieza} actuar={actuar} />
        {SEMANTICAS.map((semantica) => (
          <Calle key={semantica} semantica={semantica} estado={estado} anterior={anterior} pieza={pieza} />
        ))}
      </div>
    </Dibujo>
  );
}

export default registrarVista(insSemanticasDeEvaluacion, { Vista });
