/**
 * El terreno es una tira de papel de 64 KiB que se corta por la mitad. Debajo lleva una regla, con la raya más larga
 * donde va el primer corte, y por encima un arco va de cada hueco al bloque que le impide juntarse.
 */
import { useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { kibDe, paginasDe, pareja } from '#dominio/instrumentos/ins-sistema-buddy/buddy.ts';
import type { Bloque } from '#dominio/instrumentos/ins-sistema-buddy/buddy.ts';
import { mesaDelBuddy } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import { ORDEN_MAXIMO, empiezaEn, idDeBloque } from '#dominio/instrumentos/ins-sistema-buddy/palabras.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import {
  DE_UNA_VEZ,
  EN_DOS,
  NUMEROS,
  PAGINAS,
  arcoEntre,
  cuentaDe,
  deQuien,
  enBinario,
  esperasDe,
  huecosDe,
  lienzoDe,
  reglaDe,
  usado,
} from './geometria.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelBuddy>;
type Medidas<Nombre extends `--${string}`> = CSSProperties & Readonly<Record<Nombre, number | string>>;

const MEDIA = PAGINAS / 2;
const porciento = (parte: number): string => `${Math.min(1, Math.max(0, parte)) * 100}%`;

/** Dónde va algo que empieza en una página, con la tira entera y con la tira en dos renglones. */
const sitioDe = (
  pagina: number,
  paginas: number,
): Medidas<'--inicio' | '--paginas' | '--lugar' | '--renglon' | '--suyas'> => ({
  '--inicio': pagina,
  '--paginas': paginas,
  '--lugar': pagina % MEDIA,
  '--renglon': Math.floor(pagina / MEDIA),
  '--suyas': Math.min(paginas, MEDIA),
});

/** Un trozo del bloque, desde su principio, y lo que ocupa en el primer renglón cuando la tira va en dos. */
const trozoDe = (paginas: number, orden: number): Medidas<'--parte' | '--arriba'> => ({
  '--parte': porciento(paginas / paginasDe(orden)),
  '--arriba': porciento(paginas / Math.min(paginasDe(orden), MEDIA)),
});

function Trozo({
  bloque,
  estado: { tarea },
  sucesos,
  paso,
  apuntado,
  pieza,
}: Pick<Props, 'estado' | 'sucesos' | 'paso' | 'pieza'> & {
  readonly bloque: Bloque;
  /** El que se liberará si el lector lo pide. */
  readonly apuntado: boolean;
}) {
  const { inicio, orden, dueno } = bloque;
  const paraQuien = tarea?.tipo === 'repartir' && tarea.inicio === inicio ? tarea : null;
  const seJunta =
    tarea?.tipo === 'juntar' &&
    [tarea.inicio, pareja(tarea.inicio, orden)].includes(inicio) &&
    dueno === null;
  const recienJunto = sucesos.some((suceso) => suceso.tipo === 'junta' && suceso.bloque.inicio === inicio);
  const costura: Medidas<'--desde'> = { '--desde': paso - 1 };
  const [marca, ocupa] =
    dueno !== null
      ? ['buddy__usado', (usado(bloque) / 100) * paginasDe(orden)]
      : ['buddy__hara-falta', paraQuien === null ? 0 : paginasDe(paraQuien.orden)];
  const seCorta = paraQuien !== null && paraQuien.orden < orden;
  const cortes = (
    <>
      {seCorta && <i className="buddy__corte" />}
      {recienJunto && <i className="buddy__costura" style={costura} />}
    </>
  );
  const estadoSuyo =
    dueno !== null ? 'dado' : paraQuien !== null ? 'elegido' : seJunta ? 'se-junta' : 'libre';
  // En una página solo cabe la letra, y en la mitad de dos, también.
  const conSitio = orden > (seCorta ? 1 : 0);
  return (
    <span
      className="buddy__bloque"
      data-orden={orden}
      data-estado={estadoSuyo}
      data-apuntado={apuntado ? '' : undefined}
      style={sitioDe(inicio, paginasDe(orden))}
      {...pieza(idDeBloque(bloque))}
    >
      {ocupa > 0 && <i className={marca} style={trozoDe(ocupa, orden)} />}
      {cortes}
      {orden === ORDEN_MAXIMO && (
        <i className="buddy__sigue">
          {ocupa > MEDIA && <i className={marca} style={trozoDe(ocupa - MEDIA, orden - 1)} />}
          {cortes}
        </i>
      )}
      {dueno !== null && (
        <span className="buddy__dueno">
          <strong data-valor>{dueno.letra}</strong>
          {conSitio && (
            <small>
              {dueno.kib}
              <span> KiB</span>
            </small>
          )}
        </span>
      )}
      {paraQuien !== null && (
        <span className="buddy__dueno">
          <em>
            {conSitio && <span>para </span>}
            <b data-valor>{paraQuien.dueno.letra}</b>
          </em>
        </span>
      )}
      {dueno === null && paraQuien === null && conSitio && (
        <span className="buddy__dueno">
          <em data-valor>libre</em>
        </span>
      )}
    </span>
  );
}

function Terreno({ apuntado, ...props }: Props & { readonly apuntado: Bloque | undefined }) {
  const { estado, pieza, relacion } = props;
  const { bloques } = estado;
  const esperas = esperasDe(
    bloques,
    (bloque) => mesaDelBuddy.motor.examinar(estado, idDeBloque(bloque))?.relaciones[0]?.hacia,
  );
  return (
    <div className="buddy__terreno" {...pieza('terreno')}>
      {[DE_UNA_VEZ, EN_DOS].map((tirada) => (
        <svg
          key={tirada.porRenglon}
          className="buddy__trazos"
          data-renglones={PAGINAS / tirada.porRenglon}
          viewBox={lienzoDe(tirada)}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path className="buddy__rayas" d={reglaDe(tirada)} />
          {esperas.map(({ espera, esperado }) => (
            <path
              key={idDeBloque(espera)}
              className="buddy__arco"
              d={arcoEntre(espera, esperado, tirada)}
              {...relacion(idDeBloque(espera), idDeBloque(esperado))}
            />
          ))}
        </svg>
      ))}
      {NUMEROS.map(({ pagina, kib }) => (
        <span key={kib} className="buddy__numero" style={sitioDe(pagina, 2)}>
          {kib}
        </span>
      ))}
      {bloques.map((bloque) => (
        <Trozo key={idDeBloque(bloque)} {...props} bloque={bloque} apuntado={bloque === apuntado} />
      ))}
    </div>
  );
}

/** Un número en binario, con el bit que separa a las dos parejas marcado. */
function EnBits({ kib, cambia }: { readonly kib: number; readonly cambia: number }) {
  const bits = enBinario(kib);
  return (
    <code>
      {bits.slice(0, cambia)}
      <b>{bits[cambia]}</b>
      {bits.slice(cambia + 1)}
    </code>
  );
}

/** La cuenta de la pareja, como se haría en un margen: se cambia el bit que vale lo que mide el bloque. */
function Cuenta({ estado, sucesos, pieza }: Props) {
  const mirado = estado.bloques.find((bloque) => {
    const suya = pieza(idDeBloque(bloque));
    return suya['data-elegida'] !== undefined || suya['data-senalada'] !== undefined;
  });
  const quien = deQuien(estado, sucesos, mirado);
  const cuenta = quien === undefined ? null : cuentaDe(quien);
  if (cuenta === null)
    return (
      <p className="buddy__cuenta">
        <em>El terreno entero no tiene pareja.</em>
      </p>
    );
  const { bloque, mide, empieza, suya, cambia } = cuenta;
  return (
    <div className="buddy__cuenta">
      <span>
        {bloque.dueno === null ? 'el hueco' : bloque.dueno.letra}
        <span>, en</span>
      </span>
      <b>{empieza}</b>
      <EnBits kib={empieza} cambia={cambia} />
      <span data-que="mide">mide</span>
      <b data-que="mide">{mide}</b>
      <span data-que="mide">
        <EnBits kib={mide} cambia={cambia} />
      </span>
      <span>
        su pareja<span>, en</span>
      </span>
      <b>{suya}</b>
      <EnBits kib={suya} cambia={cambia} />
    </div>
  );
}

/** Una lista por tamaño, con el sitio en el que empieza cada hueco. */
function Listas({ estado: { bloques }, pieza }: Props) {
  return (
    <div className="buddy__listas banco__desliza" {...pieza('listas')}>
      {Array.from({ length: ORDEN_MAXIMO + 1 }, (_, orden) => {
        const huecos = huecosDe(bloques, orden);
        return (
          <span
            key={orden}
            className="buddy__lista"
            data-vacia={huecos.length === 0 ? '' : undefined}
            {...pieza(`orden-${orden}`)}
          >
            <i>
              {kibDe(orden)}
              <span> KiB</span>
            </i>
            <span data-valor>{huecos.length === 0 ? '–' : huecos.join(' ')}</span>
          </span>
        );
      })}
    </div>
  );
}

/** Lo que se puede pedir de un toque en cada escena en la que manda el lector. */
const PIDEN: Readonly<Record<string, readonly number[]>> = {
  libre: [3, 5, 12, 20, 33],
  'vecinos-que-no-son-pareja': [4, 8, 16, 24, 32],
};

/** Las flechas mueven la tira que elige el bloque, y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLInputElement>): void => {
  if (/^(?:Arrow|Home|End|Page)/u.test(evento.key)) evento.stopPropagation();
};

function Mandos({
  estado: { tarea },
  actuar,
  piden,
  dados,
  cual,
  alElegir,
}: Pick<Props, 'estado' | 'actuar'> & {
  readonly piden: readonly number[];
  readonly dados: readonly Bloque[];
  readonly cual: number;
  readonly alElegir: (cual: number) => void;
}) {
  const elegido = dados[cual];
  const letra = elegido?.dueno?.letra;
  const aMedias = tarea !== null;
  const manda: Accion | null = aMedias
    ? { tipo: 'seguir' }
    : letra === undefined
      ? null
      : { tipo: 'liberar', letra };
  return (
    <div className="buddy__mandos">
      <div className="buddy__en-blanco">
        {piden.map((kib) => (
          <button
            key={kib}
            type="button"
            aria-label={`Pide ${kib} KiB`}
            disabled={actuar === null || aMedias}
            onClick={() => {
              actuar?.({ tipo: 'pedir', kib });
            }}
          >
            <span>pide</span> <b>{kib}</b>
          </button>
        ))}
      </div>
      <div className="buddy__liberar">
        <input
          type="range"
          min={0}
          max={Math.max(0, dados.length - 1)}
          value={cual}
          disabled={actuar === null || aMedias || dados.length < 2}
          aria-label="Qué bloque se libera"
          aria-valuetext={
            elegido === undefined
              ? 'ninguno'
              : `${letra ?? ''}, del KiB ${empiezaEn(elegido.inicio)} al ${empiezaEn(elegido.inicio) + kibDe(elegido.orden)}`
          }
          onKeyDown={conSusFlechas}
          onChange={(evento) => {
            alElegir(evento.target.valueAsNumber);
          }}
        />
        <button
          type="button"
          className="toque"
          disabled={actuar === null || manda === null}
          onClick={() => {
            if (manda !== null) actuar?.(manda);
          }}
        >
          {aMedias ? 'sigue' : letra === undefined ? 'libera' : `libera ${letra}`}
        </button>
      </div>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, escena, medio, pieza } = props;
  const [elegido, elegir] = useState(0);
  const piden = medio === 'pantalla' ? PIDEN[escena] : undefined;
  const dados = estado.bloques.filter(({ dueno }) => dueno !== null);
  const cual = Math.max(0, Math.min(elegido, dados.length - 1));
  const apuntado = piden === undefined || estado.tarea !== null ? undefined : dados[cual];
  return (
    <div
      className="buddy"
      data-en-papel={medio === 'papel' ? '' : undefined}
      data-con-mandos={piden === undefined ? undefined : ''}
    >
      <Terreno {...props} apuntado={apuntado} />
      <div className="buddy__margen">
        <Cuenta {...props} />
        <p className="buddy__sin-servir" {...pieza('sin-servir')}>
          <span>sin servir</span>
          <b data-valor>{estado.sinServir}</b>
        </p>
      </div>
      <Listas {...props} />
      {piden !== undefined && (
        <Mandos
          estado={estado}
          actuar={props.actuar}
          piden={piden}
          dados={dados}
          cual={cual}
          alElegir={elegir}
        />
      )}
    </div>
  );
}

export default registrarVista(mesaDelBuddy, { Vista, altoFijo: true, viajes: viajesDe });
