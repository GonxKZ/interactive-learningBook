import type { CSSProperties } from 'react';
import { BITS, loQueHay } from '#dominio/instrumentos/ins-registro-de-perifericos/estado.ts';
import type {
  Acceso,
  Configuracion,
  Externo,
} from '#dominio/instrumentos/ins-registro-de-perifericos/estado.ts';
import { mesaDelRegistro } from '#dominio/instrumentos/ins-registro-de-perifericos/instrumento.ts';
import {
  escribirSentencia,
  interpretar,
  loQueVale,
  MAXIMO_DE_SENTENCIAS,
} from '#dominio/instrumentos/ins-registro-de-perifericos/programa.ts';
import type { Registro } from '#dominio/instrumentos/ins-registro-de-perifericos/programa.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  casillasDelBus,
  enLetraYFlecha,
  loDeFuera,
  piezaDelRegistro,
  registrosQueLee,
  viajes,
} from './reparto.ts';

type Props = PropsDeVista<typeof mesaDelRegistro>;
type Trozo = Pick<Props, 'estado' | 'pieza'>;

/** La marca del margen: dónde está el programa y qué líneas no salen por el bus. */
const MARCAS: Readonly<Record<string, string>> = {
  'le toca': '▸',
  'a medias': '▸',
  hecha: '✓',
  'sin accesos': '✕',
  'no termina nunca': '∞',
};

function Programa({ estado, pieza }: Trozo) {
  return (
    <div className="registro-caja registro-programa" {...pieza('programa')}>
      <p className="registro-titulo">
        Programa <span>{estado.conVolatile ? 'con volatile' : 'sin volatile'}</span>
      </p>
      <div className="registro-lineas">
        {estado.programa.map((sentencia, lugar) => {
          const id = `programa/sentencia-${lugar + 1}`;
          const como = mesaDelRegistro.motor.examinar(estado, id)?.valor ?? '';
          return (
            <div key={id} className="registro-linea" data-como={como} {...pieza(id)}>
              <span>{MARCAS[como]}</span>
              <code>{escribirSentencia(sentencia)}</code>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Los sitios de las copias están guardados desde el principio, y se llenan al leer. */
function Procesador({ estado, pieza }: Trozo) {
  return (
    <div className="registro-caja registro-procesador" {...pieza('procesador')}>
      <p className="registro-titulo">
        Procesador <span>copias</span>
      </p>
      <div className="registro-copias">
        {registrosQueLee(estado).map((registro) => {
          const valor = estado.copias[registro];
          return valor === undefined ? (
            <span key={registro} className="registro-hueco">
              {registro}
            </span>
          ) : (
            <span
              key={registro}
              className="registro-copia"
              {...pieza(`procesador/${piezaDelRegistro(registro)}`)}
            >
              {registro} <b data-valor>{loQueVale(registro, valor)}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Ocho bits, el 7 a la izquierda, como se escriben. */
function OchoBits({
  registro,
  clase,
  estado,
  pieza,
}: Trozo & { readonly registro: Registro; readonly clase: 'luz' | 'aviso' }) {
  const id = piezaDelRegistro(registro);
  const valor = loQueHay(estado, registro);
  return (
    <div className="registro-de-bits" {...pieza(id)}>
      <span className="registro-nombre">{registro}</span>
      <span className="registro-bits">
        {BITS.toReversed().map((bit) => {
          const puesto = (valor & (1 << bit)) !== 0;
          return (
            <span
              key={bit}
              className="registro-bit"
              data-clase={clase}
              data-puesto={puesto ? '' : undefined}
              {...pieza(`${id}/bit-${bit}`)}
            >
              <span>{puesto ? 1 : 0}</span>
            </span>
          );
        })}
      </span>
    </div>
  );
}

function Periferico({ estado, pieza }: Trozo) {
  return (
    <div className="registro-caja registro-periferico" {...pieza('periferico')}>
      <p className="registro-titulo">
        Periférico <span>bit 7 … bit 0</span>
      </p>
      <OchoBits registro="LUCES" clase="luz" estado={estado} pieza={pieza} />
      <OchoBits registro="AVISOS" clase="aviso" estado={estado} pieza={pieza} />
      <div className="registro-sueltos">
        <span className="registro-suelto" {...pieza('poner')}>
          <span className="registro-nombre">PONER</span>
          <b>{loQueVale('PONER', 0)}</b>
        </span>
        <span className="registro-suelto" {...pieza('estado')}>
          <span className="registro-nombre">ESTADO</span>
          <span
            className="registro-bit"
            data-clase="aviso"
            data-puesto={estado.hayLetra ? '' : undefined}
            {...pieza('estado/bit-0')}
          >
            <span>{estado.hayLetra ? 1 : 0}</span>
          </span>
        </span>
        <span className="registro-suelto" {...pieza('dato')}>
          <span className="registro-nombre">DATO</span>
          <b data-valor>{loQueVale('DATO', estado.letra)}</b>
        </span>
      </div>
    </div>
  );
}

const escribirAcceso = ({ hace, registro, valor, veces, pisa }: Acceso): string =>
  `${hace === 'leer' ? '↑' : '↓'} ${registro} ${loQueVale(registro, valor)}${
    veces > 1 ? ` ×${veces}` : ''
  }${pisa === 0 ? '' : ' y pisa'}`;

/** Los que caben en un renglón, contando con que el último ocupa cuatro casillas: a media página y en la ancha. */
const EN_UN_RENGLON = { estrecha: 6, ancha: 15 } as const;
type Renglones = CSSProperties & Readonly<Record<`--${string}`, number>>;

/** El último acceso va escrito entero, y los anteriores se quedan en una casilla. En papel van todos enteros. */
function Bus({ estado, medio, pieza }: Trozo & Pick<Props, 'medio'>) {
  const previstos = casillasDelBus(estado);
  const renglones: Renglones = {
    '--renglones': Math.max(1, Math.ceil(previstos / EN_UN_RENGLON.estrecha)),
    '--renglones-ancha': Math.max(1, Math.ceil(previstos / EN_UN_RENGLON.ancha)),
  };
  return (
    <div className="registro-caja registro-bus" {...pieza('bus')}>
      <p className="registro-titulo">
        Bus <span>↑ lee ↓ escribe</span>
      </p>
      <div className="registro-tira" style={renglones}>
        {estado.bus.map((acceso, lugar) => {
          const id = `bus/acceso-${lugar + 1}`;
          const entero = medio === 'papel' || lugar === estado.bus.length - 1;
          return (
            <span
              key={id}
              className="registro-acceso"
              data-entero={entero ? '' : undefined}
              data-pisa={acceso.pisa === 0 ? undefined : ''}
              {...pieza(id)}
            >
              {entero ? escribirAcceso(acceso) : enLetraYFlecha(acceso)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Fuera({ estado, configuracion, pieza }: Trozo & Pick<Props, 'configuracion'>) {
  return (
    <div className="registro-caja registro-fuera" {...pieza('fuera')}>
      <p className="registro-titulo">Fuera</p>
      <div className="registro-sucesos">
        {loDeFuera(estado, configuracion).map(({ id, que, porLlegar }) => (
          <span
            key={id}
            className="registro-suceso"
            data-ocurrido={porLlegar ? undefined : ''}
            {...(porLlegar && pieza(id))}
          >
            {que}
          </span>
        ))}
      </div>
    </div>
  );
}

function Vista({ estado, configuracion, medio, pieza }: Props) {
  return (
    <div className="registro">
      <Programa estado={estado} pieza={pieza} />
      <Procesador estado={estado} pieza={pieza} />
      <Bus estado={estado} medio={medio} pieza={pieza} />
      <Periferico estado={estado} pieza={pieza} />
      <Fuera estado={estado} configuracion={configuracion} pieza={pieza} />
    </div>
  );
}

const CUANDO: Readonly<Record<Externo['tipo'], string>> = {
  avisa: 'Cuándo cambia la pata',
  letra: 'Cuándo llega la letra',
  enciende: 'Cuándo entra la otra parte',
};

/** Cuántos accesos hace el programa antes de que ocurra algo de fuera. */
const cuando = (tipo: Externo['tipo']): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: `cuando-${tipo}`,
  rotulo: CUANDO[tipo],
  minimo: 0,
  maximo: 12,
  escribir: (tras) => (tras === 0 ? 'al empezar' : `tras ${tras} ${tras === 1 ? 'acceso' : 'accesos'}`),
  leer: ({ fuera }) => fuera.find(({ suceso }) => suceso.tipo === tipo)?.tras ?? 0,
  poner: (configuracion, tras) => ({
    ...configuracion,
    fuera: configuracion.fuera.map((previsto) =>
      previsto.suceso.tipo === tipo ? { ...previsto, tras } : previsto,
    ),
  }),
});

export default registrarVista(mesaDelRegistro, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'texto',
      id: 'programa',
      rotulo: 'El programa',
      ayuda: 'Una sentencia por renglón, con los registros LUCES, PONER, AVISOS, ESTADO y DATO.',
      renglones: MAXIMO_DE_SENTENCIAS,
      leer: ({ programa }) => programa.map(escribirSentencia).join('\n'),
      poner: (configuracion, escrito) => {
        const leido = interpretar(escrito);
        return 'error' in leido ? leido : { ...configuracion, programa: leido.programa };
      },
    },
    {
      clase: 'activar',
      id: 'volatile',
      rotulo: 'Con volatile',
      ayuda: 'Si los registros están declarados con esa palabra.',
      leer: ({ conVolatile }) => conVolatile,
      poner: (configuracion, conVolatile) => ({ ...configuracion, conVolatile }),
    },
    cuando('avisa'),
    cuando('letra'),
    cuando('enciende'),
  ],
});
