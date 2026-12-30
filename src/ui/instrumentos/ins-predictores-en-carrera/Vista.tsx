import type { CSSProperties } from 'react';
import { mesaDePredictores } from '#dominio/instrumentos/ins-predictores-en-carrera/instrumento.ts';
import { comoLeVa, motor, RECIENTES } from '#dominio/instrumentos/ins-predictores-en-carrera/motor.ts';
import {
  BITS_DE_HISTORIA,
  CORREDORES,
  DIRECCION,
  PREDICTORES,
} from '#dominio/instrumentos/ins-predictores-en-carrera/predictores.ts';
import type { Sitio } from '#dominio/instrumentos/ins-predictores-en-carrera/predictores.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { apuestaDe, proximo, sitiosDe, vasoQueToca, vasosDe } from './lectura.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDePredictores>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const letra = (tomado: boolean): string => (tomado ? 'S' : 'N');

/** La escena en la que se cambian los saltos de la tira. */
const SE_CAMBIA = 'tu-tira';

/** Lo que se le perdona a sus letras en la revisión visual, y por qué. */
const OCHO_SEGUIDAS =
  'permite-blanco-pequeno: son las ocho letras de una tira, miden 44 píxeles de alto y en un teléfono no caben más anchas';

/** Cuántos saltos van y, si la tira es corta, sus letras, con la que viene marcada. */
function Tira({
  estado,
  escena,
  medio,
  pieza,
  actuar,
}: Pick<Props, 'estado' | 'escena' | 'medio' | 'pieza' | 'actuar'>) {
  const { tira, hechos, total } = estado;
  const viene = hechos < total ? hechos % tira.length : null;
  const seCambia = escena === SE_CAMBIA;
  return (
    <div className="carrera-tira" data-se-cambia={seCambia ? '' : undefined}>
      <p {...pieza('tira')}>
        <span>Van</span>
        <b data-valor>{`${hechos} de ${total}`}</b>
        <span>saltos</span>
      </p>
      {seCambia && medio === 'pantalla' && (
        <p data-ahora={actuar === null ? undefined : ''}>Toca una letra y cámbiala</p>
      )}
      {tira.length <= 8 && (
        <span className="carrera-cinta">
          {tira.map(({ tomado }, donde) => {
            const marca = donde === viene ? '' : undefined;
            return actuar === null || !seCambia ? (
              <i key={donde} data-viene={marca}>
                {letra(tomado)}
              </i>
            ) : (
              <button
                key={donde}
                type="button"
                data-viene={marca}
                data-auditoria={OCHO_SEGUIDAS}
                aria-label={`${letra(tomado)}. ${motor.describir({ tipo: 'cambiar', donde }, estado)}`}
                onClick={() => {
                  actuar({ tipo: 'cambiar', donde });
                }}
              >
                {letra(tomado)}
              </button>
            );
          })}
        </span>
      )}
    </div>
  );
}

/** Una columna por salto, y al final, la del que viene. Cada predictor marca los que ha fallado. */
function Carrera({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const { recientes, hechos, recorridos } = estado;
  const nuevos = hechos - (anterior?.hechos ?? hechos);
  const viene = proximo(estado);
  const conSitios = sitiosDe(estado).length > 1;
  const huecos = Array.from({ length: RECIENTES - recientes.length }, (_, i) => <i key={`hueco-${i}`} />);
  const nuevo = (i: number): '' | undefined => (i >= recientes.length - nuevos ? '' : undefined);
  const { historia } = recorridos.gshare;
  return (
    <div className="carrera-hoja" data-con-sitios={conSitios ? '' : undefined}>
      <div className="carrera-fila" data-cual="sitios" aria-hidden>
        {conSitios && (
          <>
            <span>Qué salto</span>
            {huecos}
            {recientes.map(({ sitio }, i) => (
              <i key={i} data-sitio={sitio}>
                {sitio}
              </i>
            ))}
            <b>{viene?.sitio}</b>
          </>
        )}
        {conSitios ? (
          <small>
            <span>en </span>C
          </small>
        ) : (
          <small>fallos</small>
        )}
      </div>
      <div className="carrera-fila" data-cual="saltos">
        <span>Qué hizo</span>
        {huecos.slice(0, RECIENTES - historia.length)}
        {recientes.slice(0, -historia.length).map(({ tomado, sitio }, i) => (
          <i key={i} data-sitio={sitio} data-nuevo={nuevo(i)}>
            {letra(tomado)}
          </i>
        ))}
        <span className="carrera-historia" {...pieza('historia')}>
          {historia.map((tomado, i) => {
            // Al empezar hay cuatro que no han ocurrido: la historia parte de cuatro que no.
            const cual = recientes.length - historia.length + i;
            return (
              <i
                key={i}
                data-sitio={recientes[cual]?.sitio}
                data-de-partida={cual < 0 ? '' : undefined}
                data-nuevo={nuevo(cual)}
              >
                {letra(tomado)}
              </i>
            );
          })}
        </span>
        <b>{viene === undefined ? '' : '?'}</b>
      </div>
      {CORREDORES.map((id) => {
        const { fallos, de } = comoLeVa(estado, id, conSitios ? 'C' : undefined);
        const apuesta = apuestaDe(estado, id);
        return (
          <div key={id} className="carrera-fila" data-cual={id} {...pieza(id)}>
            <span>{PREDICTORES[id].nombre}</span>
            {huecos}
            {recientes.map(({ fallan, sitio }, i) => (
              <i
                key={i}
                data-sitio={sitio}
                data-falla={fallan.includes(id) ? '' : undefined}
                data-nuevo={nuevo(i)}
              />
            ))}
            <b>{apuesta === undefined ? '' : letra(apuesta)}</b>
            <em>
              {de === 0 ? <b>–</b> : <b data-valor>{fallos}</b>}
              {de > 0 && <small>de {de}</small>}
            </em>
          </div>
        );
      })}
    </div>
  );
}

/** Un contador de 0 a 3, como un vaso con tres rayas. Sin estrenar, solo se ve dónde iría. */
const Vaso = ({ nivel, toca }: { readonly nivel: number | null; readonly toca: boolean }) => {
  const lleno: Medidas = { '--nivel': (nivel ?? 0) / 3 };
  return (
    <i
      className="carrera-vaso"
      data-sin-estrenar={nivel === null ? '' : undefined}
      data-apuesta={nivel !== null && nivel >= 2 ? 'si' : 'no'}
      data-toca={toca ? '' : undefined}
      style={lleno}
    />
  );
};

/** Lo que guarda cada uno para un salto. Los cinco pesos van en dos sentidos, a favor y en contra. */
function Memoria({ estado, sitio, pieza }: { readonly sitio: Sitio } & Pick<Props, 'estado' | 'pieza'>) {
  const entrada = DIRECCION[sitio];
  const bit = estado.recorridos['un-bit'].tabla[entrada]?.[0];
  const contador = estado.recorridos['dos-bits'].tabla[entrada]?.[0];
  const pesos = estado.recorridos.perceptron.tabla[entrada];
  const toca = vasoQueToca(estado, sitio);
  return (
    <div className="carrera-memoria" data-viene={proximo(estado)?.sitio === sitio ? '' : undefined}>
      <span>{sitio}</span>
      <small>1 bit</small>
      <span className="carrera-bit" {...(bit === undefined ? {} : pieza(`un-bit/${entrada}`))}>
        {bit === undefined ? <b>–</b> : <b data-valor>{bit}</b>}
      </span>
      <small>2 bits</small>
      <span className="carrera-dos" {...(contador === undefined ? {} : pieza(`dos-bits/${entrada}`))}>
        <Vaso nivel={contador ?? null} toca={false} />
        {contador === undefined ? <b>–</b> : <b data-valor>{contador}</b>}
      </span>
      <small>gshare</small>
      <span className="carrera-vasos">
        {vasosDe(estado, sitio).map((nivel, historia) => (
          <Vaso key={historia} nivel={nivel} toca={historia === toca} />
        ))}
      </span>
      <small>pesos</small>
      <span className="carrera-pesos" {...(pesos === undefined ? {} : pieza(`perceptron/${entrada}`))}>
        {Array.from({ length: BITS_DE_HISTORIA + 1 }, (_, cual) => {
          const peso = pesos?.[cual];
          const mide: Medidas = { '--peso': Math.min(1, Math.abs(peso ?? 0) / 6) };
          return (
            <span
              key={cual}
              data-signo={peso === undefined || peso === 0 ? undefined : peso > 0 ? 'mas' : 'menos'}
            >
              <i aria-hidden style={mide} />
              {peso === undefined ? '–' : String(peso).replace('-', '−')}
            </span>
          );
        })}
      </span>
    </div>
  );
}

function Vista({ estado, anterior, escena, medio, paso, pieza, actuar }: Props) {
  return (
    <Dibujo paso={paso}>
      <Tira estado={estado} escena={escena} medio={medio} pieza={pieza} actuar={actuar} />
      <Carrera estado={estado} anterior={anterior} pieza={pieza} />
      {sitiosDe(estado).length > 1 && (
        <p className="carrera-claros">En claro, los fallos de A y de B, que van al azar.</p>
      )}
      <div className="carrera-memorias">
        <div className="carrera-memoria" data-cual="nombres" aria-hidden>
          <span />
          <span>1 bit</span>
          <span>2 bits</span>
          <span>
            gshare<span>, uno por historia</span>
          </span>
          <span>pesos</span>
        </div>
        {sitiosDe(estado).map((sitio) => (
          <Memoria key={sitio} estado={estado} sitio={sitio} pieza={pieza} />
        ))}
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDePredictores, {
  Vista,
  viajes: viajesDe,
  // Son hasta treinta y dos, y cada uno mide menos que un dedo. Se ven juntos y se abren desde la ficha de gshare.
  guardadaEn: (id) => (id.startsWith('gshare/') ? 'gshare' : null),
});
