import type { ReactNode } from 'react';
import {
  cuentasDe,
  escribirArbol,
  escribirFrase,
  estaEntero,
  leerFrase,
  vale,
} from '#dominio/instrumentos/ins-dos-arboles-para-una-frase/cuentas.ts';
import type { Arbol, Frase } from '#dominio/instrumentos/ins-dos-arboles-para-una-frase/cuentas.ts';
import { mesaDeDosArboles } from '#dominio/instrumentos/ins-dos-arboles-para-una-frase/instrumento.ts';
import { cuantosHay, deCuenta, deHecho } from '#dominio/instrumentos/ins-dos-arboles-para-una-frase/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-dos-arboles-para-una-frase/motor.ts';
import { Dibujo, Zona } from '#ui/instrumentos/formas/Dibujo.tsx';
import type { Medidas } from '#ui/instrumentos/formas/comun.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { planoDelArbol } from './plano.ts';
import type { Rama } from './plano.ts';

type Props = PropsDeVista<typeof mesaDeDosArboles>;

/** Como se escriben en un libro. */
const SIGNO = { '+': '+', '-': '−', '*': '×', '/': '÷' } as const;
const signoDe = ({ operadores }: Frase, cual: number): string => {
  const operador = operadores[cual];
  return operador === undefined ? '' : SIGNO[operador];
};

/** Sale de su cuenta a un lado y baja. Las alturas van en niveles, con el centro de cada cuenta un poco por debajo. */
const AL_CENTRO = 0.36;
const camino = ({ desde: [x0, y0], hasta: [x1, y1] }: Rama, niveles: number): string =>
  `M${x0} ${y0 + AL_CENTRO}H${x1}V${y1 === niveles ? niveles : y1 + AL_CENTRO}`;

const sitio = (x: number, hondo: number): Medidas => ({ '--x': x, '--hondo': hondo });

/** El que se está haciendo. Donde falta un operador asoman los que caben, y al tocar uno se queda. */
function ElArbol({
  estado,
  pieza,
  relacion,
  actuar,
  medio,
}: Pick<Props, 'estado' | 'pieza' | 'relacion' | 'actuar' | 'medio'>) {
  const { frase, arbol } = estado;
  const niveles = frase.operadores.length;
  const { nudos, huecos, ramas } = planoDelArbol(arbol, niveles);
  const deQuien = (cual: Arbol): string | null => {
    if (cual.clase === 'numero') return `frase/numero-${cual.lugar}`;
    return cual.clase === 'cuenta' ? deCuenta(cual.operador) : null;
  };
  const cuentas = new Map(cuentasDe(arbol).map(({ cuenta }) => [cuenta.operador, cuenta]));
  return (
    <div className="cuenta-arbol">
      <svg viewBox={`0 0 ${2 * niveles + 1} ${niveles}`} preserveAspectRatio="none" aria-hidden>
        {ramas.map((rama) => {
          const hacia = deQuien(cuentas.get(rama.operador)?.[rama.lado] ?? arbol);
          return (
            <path
              key={`${rama.operador}-${rama.lado}`}
              d={camino(rama, niveles)}
              data-suelta={hacia === null ? '' : undefined}
              {...(hacia === null ? {} : relacion(deCuenta(rama.operador), hacia))}
            />
          );
        })}
      </svg>
      {huecos.map(({ hondo, desde, hasta, caben }) => {
        const ancho: Medidas = {
          '--desde': 2 * desde,
          '--fichas-dentro': 2 * (hasta - desde) + 1,
          '--hondo': hondo,
        };
        return (
          <div key={desde} className="cuenta-hueco" style={ancho}>
            {caben.map(({ operador, x }) => {
              const signo = signoDe(frase, operador);
              const donde = sitio(x - 2 * desde, 0);
              return medio === 'papel' || actuar === null ? (
                <span key={operador} className="cuenta-posible" style={donde}>
                  {signo}
                </span>
              ) : (
                <button
                  key={operador}
                  type="button"
                  className="cuenta-posible"
                  style={donde}
                  aria-label={`Poner encima el ${signo} que va detrás del ${frase.numeros[operador] ?? ''}`}
                  onClick={() => actuar({ tipo: 'parte', operador })}
                >
                  {signo}
                </button>
              );
            })}
          </div>
        );
      })}
      {nudos.map(({ operador, x, hondo, cuenta }) => (
        <span key={operador} className="cuenta-nudo" style={sitio(x, hondo)} {...pieza(deCuenta(operador))}>
          <b>{signoDe(frase, operador)}</b>
          <small data-valor>{vale(frase, cuenta) ?? (estaEntero(cuenta) ? 'nada' : '…')}</small>
        </span>
      ))}
    </div>
  );
}

const LaFrase = ({ estado: { frase }, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="cuenta-frase" {...pieza('frase')}>
    {frase.numeros.flatMap((numero, i): readonly ReactNode[] => [
      <b key={`n${i}`} data-valor {...pieza(`frase/numero-${i}`)}>
        {numero}
      </b>,
      ...(frase.operadores[i] === undefined
        ? []
        : [
            <span key={`o${i}`} {...pieza(`frase/operador-${i}`)}>
              {signoDe(frase, i)}
            </span>,
          ]),
    ])}
  </div>
);

/** Uno de los que han salido, en pequeño y con lo que vale. */
function Hecho({
  frase,
  arbol,
  suya,
}: {
  readonly frase: Frase;
  readonly arbol: Arbol | undefined;
  readonly suya: object;
}) {
  const niveles = frase.operadores.length;
  if (arbol === undefined) return <span className="cuenta-hecho" data-falta="" />;
  const { nudos, ramas } = planoDelArbol(arbol, niveles);
  return (
    <span className="cuenta-hecho" {...suya}>
      <svg viewBox={`0 0 ${2 * niveles + 1} ${niveles}`} preserveAspectRatio="none" aria-hidden>
        {ramas.map((rama) => (
          <path key={`${rama.operador}-${rama.lado}`} d={camino(rama, niveles)} />
        ))}
      </svg>
      {nudos.map(({ operador, x, hondo }) => (
        <i key={operador} aria-hidden style={sitio(x, hondo)} />
      ))}
      <b data-valor>{vale(frase, arbol) ?? '÷ 0'}</b>
    </span>
  );
}

function Vista({ estado, paso, pieza, relacion, actuar, medio }: Props) {
  const { frase, hechos } = estado;
  const total = cuantosHay(estado);
  const medidas: Medidas = {
    '--fichas': 2 * frase.operadores.length + 1,
    '--niveles': frase.operadores.length,
    '--total': total,
  };
  return (
    <Dibujo paso={paso}>
      <div className="cuenta" style={medidas}>
        <div className="cuenta-uno">
          <ElArbol estado={estado} pieza={pieza} relacion={relacion} actuar={actuar} medio={medio} />
          <LaFrase estado={estado} pieza={pieza} />
          <p className="cuenta-escrito" {...pieza('arbol')}>
            <code data-valor>{escribirArbol(frase, estado.arbol)}</code>
          </p>
        </div>
        <Zona titulo={`Han salido ${hechos.length} de ${total}`} id="arboles" pieza={pieza}>
          <div className="cuenta-hechos">
            {Array.from({ length: total }, (_, i) => (
              <Hecho
                key={i}
                frase={frase}
                arbol={hechos[i]}
                suya={hechos[i] === undefined ? {} : pieza(deHecho(i))}
              />
            ))}
          </div>
        </Zona>
      </div>
    </Dibujo>
  );
}

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'frase',
    rotulo: 'La cuenta',
    ayuda: 'Números enteros, con cuatro operadores como mucho y sin paréntesis.',
    renglones: 1,
    leer: ({ frase }) => escribirFrase(frase),
    poner: (_, texto) => {
      const frase = leerFrase(texto);
      return 'error' in frase ? frase : { frase };
    },
  },
];

export default registrarVista(mesaDeDosArboles, {
  Vista,
  ajustes,
  ajustables: ['un-operador-mas'],
  acciones: ({ arbol }) => (arbol.clase === 'abierto' ? [] : [{ tipo: 'otro' }]),
});
