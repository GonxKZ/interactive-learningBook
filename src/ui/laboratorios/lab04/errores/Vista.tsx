import type { CSSProperties } from 'react';
import { mesaDeErrores } from '#dominio/laboratorios/lab04/errores/mesa.ts';
import type { EstadoDeErrores, Puesto, Respuesta } from '#dominio/laboratorios/lab04/errores/motor.ts';
import { FALTAS_EN_CORTO, NOMBRES } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import type { Clase } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import { idDeLinea } from '#dominio/laboratorios/lab04/errores/piezas.ts';
import { escribirEnC } from '#dominio/laboratorios/lab04/errores/programa.ts';
import { useALaVista } from '#ui/instrumentos/comun/a-la-vista.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { altosDe, curva, dibujar, enTramos, vuelta } from './geometria.ts';
import type { Hilo, PuestoDibujado, TrozoEnSuSitio, VariableEnSuSitio } from './geometria.ts';
import { ajustesDeErrores, lineasPosibles, viajesDe } from './gestos.ts';
import type { Byte, Renglon } from './trozos.ts';

type Props = PropsDeVista<typeof mesaDeErrores>;
type ConPieza = Pick<Props, 'pieza'>;
type ConRelacion = Pick<Props, 'relacion'>;

const conNumeros = (
  numeros: Readonly<Record<`--${string}`, number>>,
): CSSProperties & Readonly<Record<`--${string}`, number>> => numeros;

/** El código va entre acentos graves. */
const conCodigo = (texto: string) =>
  texto.split('`').map((trozo, i) => (i % 2 === 1 ? <code key={i}>{trozo}</code> : trozo));

/* — El programa ———————————————————————————————————————————————————————————— */

/** Cómo se llama cada una en su columna, que es estrecha. */
const EN_CORTO: Readonly<Record<Clase, string>> = {
  nada: 'nada',
  sombra: 'ASan',
  valores: 'MSan',
  generaciones: 'tabla',
  capacidades: 'CHERI',
};

const SELLO: Readonly<Record<Respuesta['final']['clase'], string>> = {
  niega: 'niega',
  avisa: 'para',
  muere: 'muere',
};

/** Una línea con un error y sin ningún sello es lo que hay que ver: ahí no se ha enterado nadie. */
function Programa({
  estado: { programa, hechas, faltas, puestos },
  pieza,
}: { readonly estado: EstadoDeErrores } & ConPieza) {
  const trozo = useALaVista<HTMLDivElement>('[data-cuando="ahora"]', hechas);
  return (
    <div className="defensas-programa banco__desliza" ref={trozo}>
      <div style={conNumeros({ '--puestos': puestos.length })} {...pieza('programa')}>
        {puestos.length > 1 && (
          <p className="defensas-linea defensas-columnas" aria-hidden="true">
            {puestos.map(({ memoria: { clase } }) => (
              <span key={clase} className="defensas-sello">
                {EN_CORTO[clase]}
              </span>
            ))}
          </p>
        )}
        {programa.map((linea, i) => {
          const falta = faltas.find((una) => una.linea === linea.numero)?.falta;
          return (
            <div
              key={linea.numero}
              className="defensas-linea"
              data-cuando={i === hechas - 1 ? 'ahora' : i < hechas ? 'hecha' : 'pendiente'}
              data-falta={falta === undefined ? undefined : ''}
              {...pieza(idDeLinea(linea.numero))}
            >
              <span className="defensas-numero">{linea.numero}</span>
              <span className="defensas-codigo">
                <code>{escribirEnC(linea)}</code>
                {falta !== undefined && <em>{conCodigo(FALTAS_EN_CORTO[falta])}</em>}
              </span>
              {puestos.map(({ memoria: { clase }, respuestas }) => {
                const suya = respuestas.find((una) => una.linea === linea.numero);
                return suya === undefined ? null : (
                  <b
                    key={clase}
                    className="defensas-sello"
                    data-sello={suya.final.clase}
                    style={conNumeros({ '--cual': puestos.findIndex((uno) => uno.memoria.clase === clase) })}
                  >
                    {SELLO[suya.final.clase]}
                  </b>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* — La memoria ———————————————————————————————————————————————————————————— */

/** La letra en un renglón y las cifras en otro: con miles de bytes en la página, un solo elemento para cada uno. */
function ByteDibujado({
  byte: { cifras, letra, como, tocado },
  cuantos,
  nuevo,
}: {
  readonly byte: Byte;
  readonly cuantos: number;
  readonly nuevo: boolean;
}) {
  return (
    <span
      className="defensas-byte"
      data-como={como}
      data-tocado={tocado ?? undefined}
      data-nuevo={nuevo ? '' : undefined}
      style={cuantos === 1 ? undefined : conNumeros({ '--cuantos': cuantos })}
    >
      {`${letra ?? ' '}\n${cifras}`}
    </span>
  );
}

/** Lo que ponía en cada fila un paso antes, para saber qué bytes han cambiado. */
type Antes = ReadonlyMap<string, readonly Byte[]>;

function TrozoDibujado({
  trozo: { id, y, alto, lugar, dueno, situacion, cabecera, filas },
  antes,
  pieza,
}: { readonly trozo: TrozoEnSuSitio; readonly antes: Antes | null } & ConPieza) {
  return (
    <div
      className="defensas-trozo"
      data-situacion={situacion}
      style={conNumeros({ '--y': y, '--alto': alto })}
      {...pieza(id)}
    >
      <p className="defensas-titulo" data-con-cabecera={cabecera === null ? undefined : ''}>
        <span>
          <b>{lugar}</b> {dueno}
        </span>
        {cabecera !== null && (
          <span
            className="defensas-cabecera"
            data-pisada={cabecera.pisada ? '' : undefined}
            {...pieza(cabecera.id)}
          >
            mide {cabecera.mide}
          </span>
        )}
      </p>
      {filas.map((fila) => {
        const previa = antes?.get(fila.id);
        return (
          <span key={fila.id} className="defensas-fila" {...pieza(fila.id)}>
            {enTramos(fila.bytes).map(({ desde, cuantos, byte }) => (
              <ByteDibujado
                key={desde}
                byte={byte}
                cuantos={cuantos}
                nuevo={
                  previa !== undefined &&
                  (previa[desde]?.cifras !== byte.cifras || previa[desde].como !== byte.como)
                }
              />
            ))}
          </span>
        );
      })}
    </div>
  );
}

/** Ocho bytes que se doblan en uno. Tocar el pliegue enciende los dos lados. */
function Sombra({ trozos, pieza, relacion }: Pick<PuestoDibujado, 'trozos'> & ConPieza & ConRelacion) {
  return (
    <div className="defensas-sombra" {...pieza('sombra/bytes')}>
      {trozos.flatMap(({ filas }) =>
        filas.map(({ id, y, sombra }) =>
          sombra === null ? null : (
            <span key={id} className="defensas-resumen" style={conNumeros({ '--y': y })}>
              <svg viewBox="0 0 10 24" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 0L10 6V18L0 24z" {...relacion(sombra.id, id)} />
              </svg>
              <span className="defensas-cifras" data-cifras={sombra.cifras} {...pieza(sombra.id)}>
                {sombra.cifras}
              </span>
            </span>
          ),
        ),
      )}
    </div>
  );
}

function VariableDibujada({
  variable: { id, nombre, valor, y, vieja, limite },
  pieza,
}: { readonly variable: VariableEnSuSitio } & ConPieza) {
  return (
    <span
      className="defensas-variable"
      data-vieja={vieja ? '' : undefined}
      data-etiqueta={limite === null ? undefined : limite.etiqueta ? 'puesta' : 'rota'}
      style={conNumeros({ '--y': y })}
      {...pieza(id)}
    >
      <span>{nombre}</span>
      <small>{valor}</small>
    </span>
  );
}

function Hilos({
  hilos,
  alto,
  lado,
  relacion,
}: {
  readonly hilos: readonly Hilo[];
  readonly alto: number;
  readonly lado: 'izquierda' | 'derecha';
} & ConRelacion) {
  const trazar = lado === 'izquierda' ? curva : vuelta;
  return (
    <svg
      className="defensas-hilos"
      data-lado={lado}
      viewBox={`0 0 100 ${String(alto)}`}
      preserveAspectRatio="none"
      style={conNumeros({ '--alto': alto })}
      aria-hidden="true"
    >
      {hilos.map((hilo) => (
        <path
          key={`${hilo.desde} ${hilo.hacia}`}
          d={trazar(hilo)}
          data-vieja={hilo.vieja ? '' : undefined}
          {...relacion(hilo.desde, hilo.hacia)}
        />
      ))}
    </svg>
  );
}

/** El grupo que forma la memoria de cada protección. */
const MEMORIA_DE: Readonly<Record<Clase, string>> = {
  nada: 'nada/memoria',
  sombra: 'sombra/memoria',
  valores: 'valores/memoria',
  generaciones: 'generaciones/tabla',
  capacidades: 'capacidades/memoria',
};

const COMO_VA: Readonly<Record<Respuesta['final']['clase'], string>> = {
  niega: 'se niega',
  avisa: 'para el programa',
  muere: 'nadie avisa y muere',
};

function PuestoEnLaPagina({
  estado,
  puesto,
  antes,
  pieza,
  relacion,
}: {
  readonly estado: EstadoDeErrores;
  readonly puesto: Puesto;
  readonly antes: Antes | null;
} & ConPieza &
  ConRelacion) {
  const { clase, alto, trozos, variables, debajo, listasEn, hilos, porDentro, limites } = dibujar(
    estado,
    puesto,
  );
  const ultima = puesto.respuestas.at(-1);
  const renglones = (suGrupo: Renglon['grupo']) =>
    debajo
      .filter(({ grupo }) => grupo === suGrupo)
      .map(({ id, y, rotulo, valor }) => (
        <span key={id} className="defensas-renglon" style={conNumeros({ '--y': y })} {...pieza(id)}>
          <span>{rotulo}</span> <b>{valor}</b>
        </span>
      ));
  return (
    <section
      className="defensas-puesto"
      data-clase={clase}
      data-parado={puesto.parado ? '' : undefined}
      {...pieza(clase)}
    >
      <p className="defensas-nombre">
        <b>{NOMBRES[clase]}</b>
        {ultima !== undefined && (
          <span>{`${COMO_VA[ultima.final.clase]} en la ${String(ultima.linea)}`}</span>
        )}
      </p>
      <div className="defensas-cuerpo" style={conNumeros({ '--alto': alto })}>
        <div className="defensas-variables" {...pieza(`${clase}/variables`)}>
          {variables.map((variable) => (
            <VariableDibujada key={variable.id} variable={variable} pieza={pieza} />
          ))}
        </div>
        <Hilos hilos={hilos} alto={alto} lado="izquierda" relacion={relacion} />
        <div className="defensas-memoria" {...pieza(MEMORIA_DE[clase])}>
          {trozos.map((trozo) => (
            <TrozoDibujado key={trozo.id} trozo={trozo} antes={antes} pieza={pieza} />
          ))}
          {renglones('memoria')}
          {limites.map(({ variable, y, alto: largo, etiqueta }) => (
            <span
              key={variable}
              className="defensas-limite"
              data-etiqueta={etiqueta ? 'puesta' : 'rota'}
              style={conNumeros({ '--y': y, '--alto': largo })}
              aria-hidden="true"
            />
          ))}
        </div>
        {clase === 'sombra' && <Sombra trozos={trozos} pieza={pieza} relacion={relacion} />}
        {listasEn !== null && (
          <div className="defensas-listas" {...pieza('nada/listas')}>
            {debajo.every(({ grupo }) => grupo !== 'listas') && (
              <span className="defensas-renglon" style={conNumeros({ '--y': listasEn })}>
                <span>todavía no hay ningún bloque libre</span>
              </span>
            )}
            {renglones('listas')}
          </div>
        )}
        {renglones(null)}
        <Hilos hilos={porDentro} alto={alto} lado="derecha" relacion={relacion} />
      </div>
    </section>
  );
}

const antesDe = (anterior: EstadoDeErrores | null, clase: Clase): Antes | null => {
  const puesto = anterior?.puestos.find(({ memoria }) => memoria.clase === clase);
  if (anterior === null || puesto === undefined) return null;
  return new Map(
    dibujar(anterior, puesto).trozos.flatMap(({ filas }) =>
      filas.map((fila): [string, readonly Byte[]] => [fila.id, fila.bytes]),
    ),
  );
};

function Vista({ estado, configuracion, anterior, pieza, relacion }: Props) {
  const { puestos, hechas } = estado;
  const { programa, memoria } = altosDe(configuracion);
  const trozo = useALaVista<HTMLDivElement>('[data-tocado], [data-nuevo]', hechas);
  return (
    <div
      className="defensas"
      data-varias={puestos.length > 1 ? '' : undefined}
      style={conNumeros({ '--programa': programa, '--memoria': memoria })}
    >
      <Programa estado={estado} pieza={pieza} />
      <div className="defensas-puestos banco__desliza" ref={trozo}>
        {puestos.map((puesto) => (
          <PuestoEnLaPagina
            key={puesto.memoria.clase}
            estado={estado}
            puesto={puesto}
            antes={antesDe(anterior, puesto.memoria.clase)}
            pieza={pieza}
            relacion={relacion}
          />
        ))}
      </div>
    </div>
  );
}

export default registrarVista(mesaDeErrores, {
  Vista,
  viajes: viajesDe,
  acciones: lineasPosibles,
  ajustes: ajustesDeErrores,
});
