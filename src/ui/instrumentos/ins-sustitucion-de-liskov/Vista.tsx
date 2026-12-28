/**
 * Lo que se da es un tubo con bolas, y la forma del tubo dice cómo se porta. Una pila tiene el fondo cerrado, y una cola
 * está abierta por detrás. Al lado está la hoja con lo que le prometieron a quien lo usa. Cuando algo deja de ser verdad,
 * la hoja se rasga por ese renglón.
 */
import { PROMESAS, nombreDe, procede } from '#dominio/instrumentos/ins-sustitucion-de-liskov/bolsas.ts';
import type { Candidato, Operacion, Tipo } from '#dominio/instrumentos/ins-sustitucion-de-liskov/bolsas.ts';
import { mesaDeLaSustitucion } from '#dominio/instrumentos/ins-sustitucion-de-liskov/instrumento.ts';
import type { Accion, Estado, Suceso } from '#dominio/instrumentos/ins-sustitucion-de-liskov/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Elegir } from '../comun/Mando.tsx';
import type { Medidas } from '../formas/comun.ts';
import { Cede, Dibujo, Zonas } from '../formas/Dibujo.tsx';
import { A_LA_VISTA, bocaDe, bolasDe, columnasDe, encargosDe } from './tubo.ts';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLaSustitucion>;

/* — El programa —————————————————————————————————————————————————————————————— */

function Programa({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const medidas: Medidas = { '--sitios': A_LA_VISTA };
  return (
    <div className="sustituye__programa" style={medidas}>
      <div className="sustituye__cinta" {...pieza('usos')}>
        {encargosDe(estado).map(({ orden, que, numero, como }) => (
          <span key={orden} className="sustituye__encargo" data-que={que} data-como={como}>
            <small>{que}</small>
            <b>{numero ?? '·'}</b>
          </span>
        ))}
      </div>
      <i className="sustituye__manda" {...relacion('usos', 'objeto')} />
    </div>
  );
}

/* — El tubo —————————————————————————————————————————————————————————————————— */

const COMO_ES: Readonly<Record<Candidato, string>> = {
  pila: 'cerrada por detrás',
  cola: 'abierta por los dos lados',
  conjunto: 'rechaza a las repetidas',
  creciente: 'se estira al llenarse',
};

function Tubo({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { candidato, objeto, rota } = estado;
  const medidas: Medidas = {
    '--columnas': columnasDe(estado),
    '--tope': objeto.tope,
    '--boca': bocaDe(estado),
  };
  return (
    <div className="sustituye__objeto" data-es={candidato} style={medidas} {...pieza('objeto')}>
      <span className="sustituye__tubo" data-marca={rota === 'mismo-tope' ? 'mal' : undefined} />
      {bolasDe(estado).map(({ numero, columna, como }) => {
        const enSuSitio: Medidas = { '--columna': columna };
        return (
          <b key={columna} className="sustituye__bola" data-como={como} style={enSuSitio}>
            {numero}
          </b>
        );
      })}
      <i className="sustituye__cota" />
      <small className="sustituye__como">
        caben {objeto.tope} · {COMO_ES[candidato]}
      </small>
    </div>
  );
}

/* — La hoja con las promesas ————————————————————————————————————————————————— */

const Marca = ({ rota }: { readonly rota: boolean }) => (
  <svg className="sustituye__marca" viewBox="0 0 16 16" aria-hidden="true">
    <path
      d={
        rota
          ? 'M3 3.2C6.2 6 9.6 9.4 13 13.2M12.8 2.6C9.8 6.4 6.6 9.8 3 13'
          : 'M2.4 8.6C4 9.8 5.4 11.4 6.4 13.2 8 9 10.4 5.4 13.8 2.6'
      }
    />
  </svg>
);

const PROMETE: Readonly<Record<Tipo, string>> = { bolsa: 'Una bolsa promete', pila: 'Una pila promete' };

function Contrato({
  estado: { tipo, rota, hechas },
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  return (
    <div className="sustituye__contrato">
      <i className="sustituye__cumple" {...relacion('objeto', 'promesas')} />
      <p className="sustituye__titulo">
        <span {...pieza('promesas')}>{PROMETE[tipo]}</span>
      </p>
      {PROMESAS[tipo].map(({ id, texto }) => (
        <div
          key={id}
          className="sustituye__promesa"
          data-rota={rota === id ? '' : undefined}
          {...pieza(`promesas/${id}`)}
        >
          {hechas.length > 0 && <Marca rota={rota === id} />}
          <span>{texto}</span>
        </div>
      ))}
      {tipo === 'bolsa' && (
        <div className="sustituye__promesa" data-calla>
          <span>Cuál es el que sale, no lo dice</span>
        </div>
      )}
    </div>
  );
}

/* — Todo junto ———————————————————————————————————————————————————————————————— */

const CANDIDATOS: readonly { readonly valor: Candidato; readonly texto: string }[] = [
  { valor: 'pila', texto: 'pila' },
  { valor: 'cola', texto: 'cola' },
  { valor: 'conjunto', texto: 'conjunto' },
  { valor: 'creciente', texto: 'elástica' },
];

const Vista = ({ estado, paso, pieza, relacion, actuar }: Props) => (
  <Dibujo paso={paso} mira="[data-rota]">
    <Zonas ancho={14}>
      <div className="sustituye__uso">
        <Programa estado={estado} pieza={pieza} relacion={relacion} />
        <Tubo estado={estado} pieza={pieza} />
        <Elegir
          rotulo="Lo que le dan"
          seVe={false}
          opciones={CANDIDATOS}
          puesta={estado.candidato}
          dice={(candidato) => `Se le da ${nombreDe(candidato)}`}
          elige={
            actuar === null
              ? null
              : (candidato) => {
                  actuar({ tipo: 'cambia-el-candidato', candidato });
                }
          }
        />
      </div>
      <Contrato estado={estado} pieza={pieza} relacion={relacion} />
    </Zonas>
  </Dibujo>
);

const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'hace') return [];
    const { operacion, da } = suceso;
    if (operacion.tipo === 'mete') return [{ desde: 'usos', hacia: 'objeto', que: String(operacion.numero) }];
    return da === null ? [] : [{ desde: 'objeto', hacia: 'usos', que: String(da) }];
  });

const SE_LE_PIDE: readonly Operacion[] = [
  { tipo: 'mete', numero: 4 },
  { tipo: 'mete', numero: 7 },
  { tipo: 'mete', numero: 1 },
  { tipo: 'saca' },
];
/** Lo que le puede pedir quien lee. Con una promesa rota ya no se sigue, y nadie mete en lo lleno ni saca de lo vacío. */
const acciones = ({ tipo, rota, objeto }: Estado): readonly Accion[] => [
  ...SE_LE_PIDE.filter((operacion) => rota === null && procede(objeto, operacion)).map(
    (operacion): Accion => ({ tipo: 'pide', operacion }),
  ),
  { tipo: 'cambia-el-tipo', esperado: tipo === 'bolsa' ? 'pila' : 'bolsa' },
];

export default registrarVista(mesaDeLaSustitucion, { Vista, viajes, acciones });
