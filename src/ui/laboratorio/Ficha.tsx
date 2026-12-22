/** La nota de una pieza en marcha: qué es, cuánto vale, por qué está así, de qué se compone y con qué se relaciona. */
import type { ReactNode, Ref } from 'react';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { Examinador, VinculoVivo } from '#aplicacion/laboratorio/examen.ts';
import { historiaDePieza } from '#aplicacion/laboratorio/examen.ts';
import type { Pista } from '#aplicacion/laboratorio/pista.ts';
import { LECTURAS } from '#dominio/anatomia/relacion.ts';
import type { Matiz } from '#dominio/anatomia/relacion.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { FICHAS_EPISTEMICAS } from '#dominio/epistemologia/categoria.ts';
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { Nota } from '../libro/papel/Nota.tsx';
import { Marcado } from '../texto/Marcado.tsx';
import { sinMarcas } from './atributos.ts';

/** Lo que cabe en una cara sin que la nota tape media lámina. */
const PARTES_POR_CARA = 6;
const RELACIONES_POR_CARA = 3;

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
  readonly ref: Ref<HTMLDivElement>;
}

/** «Apunta a», «Es apuntado por» o el nombre propio que tenga ese vínculo en la disciplina. */
function verbo({ sentido, relacion }: VinculoVivo, matices: readonly Matiz[]): string {
  const lectura = matices.find(({ id }) => id === relacion.matiz) ?? LECTURAS[relacion.tipo];
  const escrito = sentido === 'sale' ? lectura.directa : lectura.inversa;
  return `${escrito.charAt(0).toLocaleUpperCase('es')}${escrito.slice(1)}`;
}

function enGrupos<Uno>(todos: readonly Uno[], cuantos: number): readonly (readonly Uno[])[] {
  return Array.from({ length: Math.ceil(todos.length / cuantos) }, (_, grupo) =>
    todos.slice(grupo * cuantos, (grupo + 1) * cuantos),
  );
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
  ref,
}: Props<Configuracion, Estado, Accion, Suceso>) {
  const pieza = examinador.examinar(estado, id);
  if (pieza === null) {
    return (
      <Nota
        ref={ref}
        nombre="Ahora no existe"
        alQuitar={alCerrar}
        caras={[
          <div key="no-esta" className="ficha">
            <p className="ficha__nombre">Ahora no existe</p>
            <p>La pieza que habías elegido no está en este paso de la historia.</p>
          </div>,
        ]}
      />
    );
  }
  const otra = enLaOtra === null ? null : examinador.examinar(enLaOtra.estado, id);
  const partes = pieza.partes.flatMap((parte) => examinador.examinar(estado, parte) ?? []);
  const vinculos = examinador.vinculos(estado, id);
  const padre = pieza.padre === null ? null : examinador.examinar(estado, pieza.padre);
  const historia = historiaDePieza(motor, pista, id, paso);
  const ultimo = historia.at(-1);
  const cifras = pieza.cifras ?? [];

  const enlace = (hacia: IdPieza, nombre: string) => (
    <button
      type="button"
      className="toque"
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

  const nombre = (
    <p className="ficha__nombre">
      <Marcado texto={pieza.nombre} />
      {pieza.ingles !== undefined && (
        <span className="ficha__ingles" lang="en">
          {pieza.ingles}
        </span>
      )}
    </p>
  );
  const cara = (clave: string, contenido: ReactNode) => (
    <div key={clave} className="ficha">
      {nombre}
      {contenido}
    </div>
  );

  const deLaPieza = [
    cara(
      'que-es',
      <>
        <p className="ficha__valor">
          <Marcado texto={pieza.valor} />
        </p>
        {enLaOtra !== null && (
          <p className="ficha__menor">
            En «{enLaOtra.rotulo}»: {otra === null ? 'no existe ahora' : <Marcado texto={otra.valor} />}
          </p>
        )}
        <p>
          <Marcado texto={pieza.explicacion} />
        </p>
        {ultimo === undefined ? (
          <p>Está así desde el principio de la escena.</p>
        ) : (
          <p>
            La dejó así el{' '}
            <button
              type="button"
              className="toque"
              onClick={() => {
                alIr(ultimo.paso);
              }}
            >
              paso {ultimo.paso}
            </button>
            {ultimo.propio && ', que decidiste tú'}: <Marcado texto={ultimo.textos.join(' ')} />
          </p>
        )}
        {historia.length > 1 && (
          <p className="ficha__menor">En la tira, las huellas grandes son los pasos que la cambian.</p>
        )}
      </>,
    ),
    ...(pieza.categoria === undefined && cifras.length === 0
      ? []
      : [
          cara(
            'cifras',
            <>
              {pieza.categoria !== undefined && (
                <p className="ficha__menor">
                  <span data-linea={pieza.categoria}>{FICHAS_EPISTEMICAS[pieza.categoria].etiqueta}</span>
                </p>
              )}
              {cifras.length > 0 && (
                <dl className="ficha__cifras">
                  {cifras.map((cifra) => (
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
            </>,
          ),
        ]),
    ...enGrupos(partes, PARTES_POR_CARA).map((grupo, lugar) =>
      cara(
        `partes-${lugar}`,
        <>
          <p className="ficha__menor">De qué se compone</p>
          <ul className="ficha__lista">
            {grupo.map((parte) => (
              <li key={parte.id}>
                {enlace(parte.id, parte.nombre)} <Marcado texto={parte.valor} />
              </li>
            ))}
          </ul>
        </>,
      ),
    ),
  ];
  const deSusRelaciones = enGrupos(vinculos, RELACIONES_POR_CARA).map((grupo, lugar) =>
    cara(
      `relaciones-${lugar}`,
      <ul className="ficha__lista">
        {grupo.map((vinculo) => (
          <li
            key={`${vinculo.sentido} ${vinculo.otra} ${vinculo.relacion.tipo} ${vinculo.relacion.matiz ?? ''}`}
            data-encendida={vinculo.otra === resaltada ? '' : undefined}
          >
            <span className="ficha__quien">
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
            </span>{' '}
            <Marcado texto={vinculo.relacion.explicacion} />
          </li>
        ))}
      </ul>,
    ),
  );
  const deQuienEs =
    padre === null ? [] : [cara('padre', <p>Es parte de {enlace(padre.id, padre.nombre)}</p>)];
  // Si se ha tocado una flecha, lo que se quiere leer es esa relación.
  const laTocada = vinculos.findIndex(({ otra: extremo }) => extremo === resaltada);

  return (
    <Nota
      ref={ref}
      nombre={sinMarcas(pieza.nombre)}
      caras={[...deLaPieza, ...deSusRelaciones, ...deQuienEs]}
      primera={laTocada === -1 ? 0 : deLaPieza.length + Math.floor(laTocada / RELACIONES_POR_CARA)}
      alQuitar={alCerrar}
    />
  );
}
