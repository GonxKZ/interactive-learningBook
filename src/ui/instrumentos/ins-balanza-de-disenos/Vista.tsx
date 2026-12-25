/**
 * Siete balanzas, una por decisión. En cada platillo va una salida y, encima, la pesa del criterio al que ayuda. Las pesas
 * son los siete criterios, y pesan más cuanto más arriba estén en la lista: al subir uno se ve qué balanzas se vencen
 * hacia el otro lado. El lenguaje con el que se compara cuelga su nombre del platillo que eligió.
 */
import { mesaDeLaBalanza } from '#dominio/instrumentos/ins-balanza-de-disenos/instrumento.ts';
import {
  DECISIONES,
  LENGUAJES,
  NOMBRE_DE_CRITERIO,
  TODAS,
} from '#dominio/instrumentos/ins-balanza-de-disenos/disenos.ts';
import type { Criterio, IdDecision, Lado } from '#dominio/instrumentos/ins-balanza-de-disenos/disenos.ts';
import { contar, DE_LENGUAJE } from '#dominio/instrumentos/ins-balanza-de-disenos/motor.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-balanza-de-disenos/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLaBalanza>;

const LADOS: readonly Lado[] = ['una', 'otra'];

/** Una pesa con su puesto escrito. La del primero es la mayor. */
function Pesa({ puesto, gana = false }: { readonly puesto: number; readonly gana?: boolean }) {
  const medidas: Medidas = { '--peso': 7 - puesto };
  return (
    <span className="balanza-pesa" data-gana={gana ? '' : undefined} style={medidas}>
      <svg viewBox="0 0 24 24" preserveAspectRatio="none" aria-hidden="true">
        <path d="M9 1h6v4h4l4 18H1L5 5h4z" />
      </svg>
      <b>{puesto + 1}</b>
    </span>
  );
}

/* — La caja de las pesas ——————————————————————————————————————————————————— */

function Criterios({ estado, pieza, actuar, medio }: Pick<Props, 'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const { orden, resueltas } = estado;
  return (
    <div className="balanza-criterios">
      <p className="formas__titulo">
        {medio === 'pantalla' && 'Toca una pesa y sube. '}
        <span {...pieza('criterios')}>Se pide que…</span>
      </p>
      {orden.map((criterio, puesto) => (
        <div key={criterio} className="balanza-criterio">
          {medio === 'pantalla' && puesto > 0 ? (
            <button
              type="button"
              disabled={actuar === null}
              aria-label={`Sube un puesto la pesa ${puesto + 1}, «${NOMBRE_DE_CRITERIO[criterio]}»`}
              onClick={() => actuar?.({ tipo: 'sube', criterio })}
            >
              <Pesa puesto={puesto} />
              <svg className="balanza-sube" viewBox="0 0 10 12" aria-hidden="true">
                <path d="M5 11V1.5M1 5.5l4-4 4 4" />
              </svg>
            </button>
          ) : (
            <Pesa puesto={puesto} />
          )}
          <span className="balanza-suyo" {...pieza(`criterios/${criterio}`)}>
            <span>{NOMBRE_DE_CRITERIO[criterio].replace(/^que /, '')}</span>
            <small data-valor>{`decide ${resueltas.filter(({ por }) => por === criterio).length}`}</small>
          </span>
        </div>
      ))}
    </div>
  );
}

/* — Las balanzas —————————————————————————————————————————————————————————— */

/** Las que se mueven en este paso: la que se acaba de pesar, o las que han cambiado de lado al subir un criterio. */
const queSeMueven = (sucesos: readonly Suceso[]): readonly IdDecision[] =>
  sucesos.flatMap((suceso) =>
    suceso.tipo === 'pesada' ? [suceso.resuelta.cual] : suceso.tipo === 'sube' ? suceso.cambian : [],
  );

function Balanza({
  cual,
  estado,
  mueve,
  pieza,
  relacion,
}: { readonly cual: IdDecision; readonly mueve: boolean } & Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { orden, resueltas, con } = estado;
  const { nombre, opciones, toma } = DECISIONES[cual];
  const resuelta = resueltas.find((una) => una.cual === cual);
  const suya = con === null || resuelta === undefined ? null : toma[con];
  const quien = con === null ? '' : DE_LENGUAJE[con];
  const id = `decisiones/${cual}`;
  const medidas: Medidas = {
    '--inclina': resuelta === undefined ? 0 : resuelta.sale === 'una' ? -1 : 1,
  };
  const salida = (lado: Lado) => (
    <span
      className="balanza-salida"
      data-sale={resuelta === undefined ? undefined : resuelta.sale === lado ? 'si' : 'no'}
      {...pieza(`${id}/${lado}`)}
    >
      {opciones[lado].que}
    </span>
  );
  // El nombre del lenguaje va encima de lo que eligió, y en el pie si no eligió ninguna de las dos.
  const lengua = (donde: Lado | 'pie') => (
    <em
      className="balanza-lengua"
      data-donde={donde}
      data-coincide={resuelta?.sale === donde ? '' : undefined}
      {...relacion('parecido', 'decisiones')}
    >
      {quien}
    </em>
  );
  return (
    <div className="balanza-una" data-actual={mueve ? '' : undefined} style={medidas} {...pieza(id)}>
      <p className="balanza-nombre">
        <span>{nombre}</span>
        {typeof suya === 'string' && lengua(suya)}
      </p>
      {salida('una')}
      <span className="balanza-cruz">
        <i className="balanza-pie" />
        <i className="balanza-brazo" />
        {LADOS.map((lado) => (
          <span key={lado} className="balanza-platillo" data-lado={lado}>
            <svg viewBox="0 0 28 26" preserveAspectRatio="none" aria-hidden="true">
              <path d="M14 0L1 25H27Z" />
            </svg>
            {resuelta !== undefined && (
              <span
                className="balanza-encima"
                {...(resuelta.sale === lado ? relacion(id, `criterios/${resuelta.por}`) : {})}
              >
                <Pesa puesto={orden.indexOf(opciones[lado].favorece)} gana={resuelta.sale === lado} />
              </span>
            )}
          </span>
        ))}
        {suya !== null && typeof suya !== 'string' && lengua('pie')}
      </span>
      {salida('otra')}
    </div>
  );
}

/* — Un lenguaje de verdad ————————————————————————————————————————————————— */

function Parecido({ estado, pieza, actuar, medio }: Pick<Props, 'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const { con, resueltas } = estado;
  const cuenta = con === null ? null : contar(resueltas, con);
  return (
    <div className="balanza-parecido">
      <b {...pieza('parecido')}>
        <span data-valor>
          {cuenta === null
            ? '¿?'
            : `${cuenta.iguales.length} de ${cuenta.iguales.length + cuenta.distintas.length}`}
        </span>
      </b>
      {medio === 'papel' ? (
        <span>{con === null ? 'como en otro lenguaje' : `como en ${DE_LENGUAJE[con]}`}</span>
      ) : (
        <select
          aria-label="Comparar con un lenguaje"
          disabled={actuar === null}
          value={con ?? ''}
          onChange={(evento) => {
            const elegido = LENGUAJES.find((uno) => uno === evento.target.value);
            if (elegido !== undefined) actuar?.({ tipo: 'compara', con: elegido });
          }}
        >
          {con === null && (
            <option value="" disabled>
              como en…
            </option>
          )}
          {LENGUAJES.map((uno) => (
            <option key={uno} value={uno}>{`como en ${DE_LENGUAJE[uno]}`}</option>
          ))}
        </select>
      )}
    </div>
  );
}

function Vista({ estado, sucesos, paso, pieza, relacion, actuar, medio }: Props) {
  const mueven = queSeMueven(sucesos);
  return (
    <Dibujo paso={paso}>
      <div className="balanza">
        <div className="balanza-lista">
          <Criterios estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
          <Parecido estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
        </div>
        <Cede minimo={6}>
          <div className="balanza-todas" {...pieza('decisiones')}>
            {TODAS.map((cual) => (
              <Balanza
                key={cual}
                cual={cual}
                estado={estado}
                mueve={mueven.includes(cual)}
                pieza={pieza}
                relacion={relacion}
              />
            ))}
          </div>
        </Cede>
      </div>
    </Dibujo>
  );
}

/** Al decidir, cada criterio pone su pesa en el platillo al que ayuda. */
function viajes({ sucesos, estado }: { readonly sucesos: readonly Suceso[]; readonly estado: Estado }) {
  const puesto = (criterio: Criterio): string => String(estado.orden.indexOf(criterio) + 1);
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'pesada') return [];
    const { cual } = suceso.resuelta;
    return LADOS.map((lado) => {
      const { favorece } = DECISIONES[cual].opciones[lado];
      return {
        desde: `criterios/${favorece}`,
        hacia: `decisiones/${cual}/${lado}`,
        que: puesto(favorece),
      };
    });
  });
}

export default registrarVista(mesaDeLaBalanza, { Vista, viajes });
