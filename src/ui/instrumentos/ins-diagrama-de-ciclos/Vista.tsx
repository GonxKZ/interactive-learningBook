/**
 * El diagrama de siempre, con el programa puesto encima de la mesa: cada línea es una tira con sus cinco etapas, y al
 * cambiar una de sitio o de registro la escalera entera se rehace. Lo que se pierde son las casillas rayadas.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { ETAPAS } from '#dominio/instrumentos/ins-diagrama-de-ciclos/diagrama.ts';
import type { Etapa } from '#dominio/instrumentos/ins-diagrama-de-ciclos/diagrama.ts';
import { mesaDelDiagrama } from '#dominio/instrumentos/ins-diagrama-de-ciclos/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import type { Accion, Hueco, Linea } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import {
  calculaLoMismo,
  escribirInstruccion,
  REGISTROS,
} from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { cablesDe, cuando, haCambiado, idDeEtapa, PASO, trozosDe } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelDiagrama>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const siEs = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const conDosDecimales = escritor({ minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** En el servidor no hay nada que medir, y React avisa si se le pide que mida. */
const useEfectoDeDibujo = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Con más ciclos de los que caben, deja a la vista el de ahora. Mueve el diagrama, y no la página. */
function useSeguir(ciclo: number) {
  const ventana = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const caja = ventana.current;
    const ahora = caja?.querySelector('.ciclos-ahora');
    if (caja === null || ahora === null || ahora === undefined) return;
    const [marco, suyo] = [caja.getBoundingClientRect(), ahora.getBoundingClientRect()];
    // A la derecha del de ahora se dejan ver los dos siguientes.
    const falta = suyo.right + 2 * suyo.width - marco.right;
    caja.scrollLeft += Math.min(0, suyo.left - marco.left) + Math.max(0, falta);
  }, [ciclo]);
  return ventana;
}

const NOMBRE_DEL_HUECO: Readonly<Record<Hueco, string>> = {
  rd: 'Registro en el que escribe',
  rs1: 'Primer registro que lee',
  rs2: 'Segundo registro que lee',
};

/** La línea de ensamblador. Si se puede tocar, cada registro se elige en su propio sitio. */
function Texto({ linea, actuar }: Pick<Props, 'actuar'> & { readonly linea: Linea }) {
  const escrita = escribirInstruccion(linea.instruccion);
  return (
    <code className="ciclos-texto">
      {trozosDe(linea.instruccion).map(({ texto, registro }, lugar) =>
        registro === null || actuar === null ? (
          texto
        ) : (
          <select
            key={lugar}
            value={registro.cual}
            aria-label={`${NOMBRE_DEL_HUECO[registro.hueco]} de ${escrita}`}
            onChange={({ currentTarget: { value } }) => {
              actuar({ tipo: 'cambiar-registro', linea: linea.id, hueco: registro.hueco, registro: value });
            }}
          >
            {REGISTROS.map((cual) => (
              <option key={cual}>{cual}</option>
            ))}
          </select>
        ),
      )}
    </code>
  );
}

function Tira({
  estado,
  lugar,
  pieza,
  actuar,
}: Pick<Props, 'estado' | 'pieza' | 'actuar'> & { readonly lugar: number }) {
  const linea = estado.programa[lugar];
  const fila = estado.diagrama.filas[lugar];
  if (linea === undefined || fila === undefined) return null;
  const suSitio: Medidas = { '--entra': fila.tramos.IF[0], '--fila': lugar + 1 };
  const casilla = (etapa: Etapa): Medidas => {
    const [primero, ultimo] = fila.tramos[etapa];
    return { '--desde': primero - fila.tramos.IF[0] + 1, '--ciclos': ultimo - primero + 1 };
  };
  return (
    <div className="ciclos-tira" style={suSitio} {...pieza(linea.id)}>
      {ETAPAS.map((etapa) => {
        const espera = fila.tramos[etapa][1] > fila.tramos[etapa][0];
        return (
          <span
            key={etapa}
            className="ciclos-etapa"
            style={casilla(etapa)}
            data-cuando={cuando(fila, etapa, estado.ciclo)}
            data-espera={siEs(espera)}
            {...pieza(idDeEtapa(linea, etapa))}
          >
            <b>{etapa}</b>
            {espera && etapa === 'ID' && fila.espera !== null && <small>{fila.espera.registro}</small>}
          </span>
        );
      })}
      <Texto linea={linea} actuar={actuar} />
    </div>
  );
}

/** Entre cada dos tiras, el botón que las cambia de sitio. */
function Cambios({ programa, actuar }: Pick<Props['estado'], 'programa'> & Pick<Props, 'actuar'>) {
  return (
    <div className="ciclos-cambios">
      {actuar !== null &&
        programa.slice(1).map((debajo, lugar) => {
          const encima = programa[lugar];
          if (encima === undefined) return null;
          const textos = [encima, debajo].map(({ instruccion }) => escribirInstruccion(instruccion));
          return (
            <button
              key={lugar}
              type="button"
              aria-label={`Cambiar de sitio ${textos.join(' y ')}`}
              onClick={() => {
                actuar({ tipo: 'mover', linea: debajo.id, a: lugar });
              }}
            >
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M5 13V3M2 6l3-3 3 3M11 3v10M8 10l3 3 3-3" />
              </svg>
            </button>
          );
        })}
    </div>
  );
}

function Escalera({
  estado,
  pieza,
  relacion,
  actuar,
}: Pick<Props, 'estado' | 'pieza' | 'relacion' | 'actuar'>) {
  const { programa, diagrama, ciclo } = estado;
  const ventana = useSeguir(ciclo);
  const ahora: Medidas = { '--ciclo': ciclo };
  return (
    <div className="ciclos-ventana banco__desliza" ref={ventana}>
      <div className="ciclos-escalera">
        <ol className="ciclos-regla" aria-hidden>
          {Array.from({ length: diagrama.ciclos }, (_, i) => (
            <li key={i} data-ahora={siEs(i + 1 === ciclo)}>
              {i + 1}
            </li>
          ))}
        </ol>
        {ciclo > 0 && <span className="ciclos-ahora" style={ahora} />}
        <svg
          className="ciclos-cables"
          viewBox={`0 0 ${diagrama.ciclos * PASO} ${programa.length * PASO}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          {cablesDe(estado).map(({ de, a, clase, llega, camino }) => (
            <path
              key={`${de} ${a}`}
              d={camino}
              data-clase={clase}
              data-usado={siEs(ciclo >= llega)}
              {...relacion(de, a)}
            />
          ))}
        </svg>
        {programa.map(({ id }, lugar) => (
          <Tira key={id} estado={estado} lugar={lugar} pieza={pieza} actuar={actuar} />
        ))}
        <Cambios programa={programa} actuar={actuar} />
      </div>
    </div>
  );
}

/** Lo que calcula, con los registros en letra de código. */
function Resultado({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const instrucciones = [estado.original, estado.programa].map((lineas) =>
    lineas.map(({ instruccion }) => instruccion),
  );
  const [antes = [], ahora = []] = instrucciones;
  const igual = calculaLoMismo(antes, ahora, estado.salidas);
  const trozos = (motor.examinar(estado, 'resultado')?.valor ?? '').split('`');
  return (
    <p className="ciclos-resultado" data-otro={siEs(!igual)} {...pieza('resultado')}>
      <b>{igual ? 'Calcula lo mismo:' : 'Ya no calcula lo mismo:'}</b>{' '}
      {trozos.map((trozo, lugar) => (lugar % 2 === 1 ? <code key={lugar}>{trozo}</code> : trozo))}
    </p>
  );
}

function Vista({ estado, pieza, relacion, actuar }: Props) {
  const { programa, diagrama, atajos } = estado;
  const { ciclos, burbujas } = diagrama;
  const medidas: Medidas = { '--ciclos-en-total': ciclos, '--filas': programa.length };
  return (
    <div className="ciclos banco__desliza" style={medidas}>
      <p className="ciclos-cabecera">
        <span {...pieza('programa')}>{atajos ? 'Con atajos' : 'Sin atajos'}</span>
        <span className="ciclos-cuentas" data-pierde={siEs(burbujas > 0)} {...pieza('cuentas')}>
          <b>{ciclos} ciclos</b>,{' '}
          {burbujas === 0 ? 'ninguno perdido' : `${burbujas} ${burbujas === 1 ? 'perdido' : 'perdidos'}`}, CPI{' '}
          {conDosDecimales(ciclos / programa.length)}
        </span>
      </p>
      <Escalera estado={estado} pieza={pieza} relacion={relacion} actuar={actuar} />
      <Resultado estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDelDiagrama, {
  Vista,
  viajes,
  acciones: (estado): readonly Accion[] => (haCambiado(estado) ? [{ tipo: 'volver-al-original' }] : []),
});
