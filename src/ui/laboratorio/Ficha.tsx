/** La ficha de una pieza en marcha: qué es, cuánto vale, de qué se compone, con qué se relaciona y por qué está así. */
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { Examinador, VinculoVivo } from '#aplicacion/laboratorio/examen.ts';
import { historiaDePieza } from '#aplicacion/laboratorio/examen.ts';
import type { Pista } from '#aplicacion/laboratorio/pista.ts';
import { LECTURAS } from '#dominio/anatomia/relacion.ts';
import type { Matiz } from '#dominio/anatomia/relacion.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { FICHAS_EPISTEMICAS } from '#dominio/epistemologia/categoria.ts';
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { Marcado } from '../texto/Marcado.tsx';

interface Props<Configuracion, Estado, Accion, Suceso> {
  readonly id: IdPieza;
  readonly motor: Motor<Configuracion, Estado, Accion, Suceso>;
  readonly examinador: Examinador<Estado>;
  readonly pista: Pista<Configuracion, Estado, Accion, Suceso>;
  readonly paso: number;
  readonly estado: Estado;
  readonly matices: readonly Matiz[];
  /** La misma pieza en la otra historia de una comparación. */
  readonly enLaOtra: { readonly rotulo: string; readonly estado: Estado } | null;
  /** El otro extremo de la flecha que se ha tocado. */
  readonly resaltada: IdPieza | null;
  readonly alElegir: (id: IdPieza) => void;
  readonly alSenalar: (id: IdPieza | null) => void;
  readonly alIr: (paso: number) => void;
  readonly alCerrar: () => void;
}

/** «apunta a», «es apuntado por» o el nombre propio que tenga ese vínculo en la disciplina. */
function verbo({ sentido, relacion }: VinculoVivo, matices: readonly Matiz[]): string {
  const lectura = matices.find(({ id }) => id === relacion.matiz) ?? LECTURAS[relacion.tipo];
  return sentido === 'sale' ? lectura.directa : lectura.inversa;
}

export function Ficha<Configuracion, Estado, Accion, Suceso>({
  id,
  motor,
  examinador,
  pista,
  paso,
  estado,
  matices,
  enLaOtra,
  resaltada,
  alElegir,
  alSenalar,
  alIr,
  alCerrar,
}: Props<Configuracion, Estado, Accion, Suceso>) {
  const pieza = examinador.examinar(estado, id);
  if (pieza === null) {
    return (
      <div className="banco-ficha">
        <div className="banco-ficha__cabeza">
          <p className="banco-ficha__nombre">Ahora no existe</p>
          <button type="button" className="banco-boton banco-boton--discreto" onClick={alCerrar}>
            Cerrar
          </button>
        </div>
        <p>La pieza que habías elegido no está en este paso de la historia.</p>
      </div>
    );
  }
  const otra = enLaOtra === null ? null : examinador.examinar(enLaOtra.estado, id);
  const partes = pieza.partes.flatMap((parte) => examinador.examinar(estado, parte) ?? []);
  const vinculos = examinador.vinculos(estado, id);
  const padre = pieza.padre === null ? null : examinador.examinar(estado, pieza.padre);
  const historia = historiaDePieza(motor, pista, id, paso);
  const ultimo = historia.at(-1);

  const enlace = (hacia: IdPieza, nombre: string) => (
    <button
      type="button"
      className="banco-enlace"
      onClick={() => {
        alElegir(hacia);
      }}
      onPointerEnter={() => {
        alSenalar(hacia);
      }}
      onPointerLeave={() => {
        alSenalar(null);
      }}
    >
      <Marcado texto={nombre} />
    </button>
  );

  return (
    <div className="banco-ficha">
      <div className="banco-ficha__cabeza">
        <p className="banco-ficha__nombre">
          <Marcado texto={pieza.nombre} />
          {pieza.ingles !== undefined && (
            <span className="banco-ficha__ingles" lang="en">
              {pieza.ingles}
            </span>
          )}
        </p>
        <button type="button" className="banco-boton banco-boton--discreto" onClick={alCerrar}>
          Cerrar
        </button>
      </div>
      <p className="banco-ficha__valor">
        <Marcado texto={pieza.valor} />
      </p>
      {enLaOtra !== null && (
        <p className="banco-ficha__otra">
          En «{enLaOtra.rotulo}»: {otra === null ? 'no existe ahora' : <Marcado texto={otra.valor} />}
        </p>
      )}
      <p>
        <Marcado texto={pieza.explicacion} />
      </p>
      {pieza.categoria !== undefined && (
        <p className="banco-ficha__clase">
          <span data-linea={pieza.categoria}>{FICHAS_EPISTEMICAS[pieza.categoria].etiqueta}</span>
        </p>
      )}
      {pieza.cifras !== undefined && pieza.cifras.length > 0 && (
        <dl className="banco-ficha__cifras">
          {pieza.cifras.map((cifra) => (
            <div key={cifra.nombre}>
              <dt>{cifra.nombre}</dt>
              <dd>
                {cifra.valor}
                {cifra.matiz !== undefined && <span> {cifra.matiz}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {padre !== null && <p>Es parte de {enlace(padre.id, padre.nombre)}.</p>}
      {partes.length > 0 && (
        <>
          <p className="banco-ficha__rotulo">Sus partes</p>
          <ul className="banco-ficha__lista">
            {partes.map((parte) => (
              <li key={parte.id}>
                {enlace(parte.id, parte.nombre)} <Marcado texto={parte.valor} />
              </li>
            ))}
          </ul>
        </>
      )}
      {vinculos.length > 0 && (
        <>
          <p className="banco-ficha__rotulo">Con qué se relaciona</p>
          <ul className="banco-ficha__lista">
            {vinculos.map((vinculo, lugar) => (
              <li key={lugar} data-encendida={vinculo.otra === resaltada ? '' : undefined}>
                {verbo(vinculo, matices)}{' '}
                {vinculo.relacion.enLamina !== undefined ? (
                  <a
                    href={direccionDe(
                      `pieza:${vinculo.relacion.enLamina}#${vinculo.otra}`,
                      import.meta.env.BASE_URL,
                    )}
                  >
                    la pieza de otra lámina
                  </a>
                ) : (
                  enlace(vinculo.otra, vinculo.nombre ?? vinculo.otra)
                )}
                . <Marcado texto={vinculo.relacion.explicacion} />
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="banco-ficha__rotulo">Qué paso la dejó así</p>
      {ultimo === undefined ? (
        <p>Está así desde el principio de la escena.</p>
      ) : (
        <>
          <p>
            <button
              type="button"
              className="banco-enlace"
              onClick={() => {
                alIr(ultimo.paso);
              }}
            >
              Paso {ultimo.paso}
            </button>
            {ultimo.propio && ' (lo decidiste tú)'}. <Marcado texto={ultimo.textos.join(' ')} />
          </p>
          {historia.length > 1 && (
            <details>
              <summary>Los {historia.length} pasos que la han cambiado</summary>
              <ol className="banco-ficha__lista">
                {historia.map((origen) => (
                  <li key={origen.paso}>
                    <button
                      type="button"
                      className="banco-enlace"
                      onClick={() => {
                        alIr(origen.paso);
                      }}
                    >
                      Paso {origen.paso}
                    </button>
                    . <Marcado texto={origen.accion} />
                  </li>
                ))}
              </ol>
            </details>
          )}
        </>
      )}
    </div>
  );
}
