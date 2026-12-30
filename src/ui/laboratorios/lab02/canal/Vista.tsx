/**
 * El cauce por dentro. Cada etapa es un renglón y las instrucciones bajan de una a la siguiente, así que la
 * columna de la derecha es la máquina en este ciclo. A su izquierda queda la huella de los anteriores: un
 * hueco que baja con las demás se ve como una diagonal.
 */
import type { CSSProperties } from 'react';
import { enLaEtapa, idDePalabra, idDeRegistro, rotuloDe } from '#dominio/laboratorios/lab02/canal/cauce.ts';
import { mesaDeCanal } from '#dominio/laboratorios/lab02/canal/mesa.ts';
import { SIGLA } from '#dominio/laboratorios/lab02/canal/relato.ts';
import { ETAPAS } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import type {
  Burbuja,
  CausaDeBurbuja,
  Etapa,
  InstruccionEnVuelo,
} from '#dominio/laboratorios/lab02/canal/tipos.ts';
import { palabraEn } from '#dominio/laboratorios/lab02/comun/riscv/memoria.ts';
import { contar, contarParada, hexadecimal } from '#dominio/laboratorios/lab02/comun/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { AtributosDePieza, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import { ajustes } from './ajustes.ts';
import {
  ALTO,
  ALTO_DEL_CAUCE,
  apunteDe,
  atajosDe,
  cable,
  cintaDe,
  escrito,
  esperaDe,
  guardaDe,
  huellas,
  lazo,
  pendientesDe,
} from './geometria.ts';
import type { Columna, Huella, Operando, Salida } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeCanal>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const QUE_HACE: Readonly<Record<Etapa, string>> = {
  if: 'busca',
  id: 'lee',
  ex: 'opera',
  mem: 'memoria',
  wb: 'escribe',
};

const POR_QUE: Readonly<Record<CausaDeBurbuja, string>> = {
  datos: 'falta un dato',
  'carga-y-uso': 'el dato está en camino',
  control: 'por el salto',
  estructural: 'memoria ocupada',
  'sin-segmentar': 'de una en una',
};

/** Ciclos anteriores que se dibujan. Se ven los que quepan. */
const CICLOS_DE_HUELLA = 16;

const ENTRE = [
  { id: 'entre-if-id', a: 'id', rotulo: 'IF/ID' },
  { id: 'entre-id-ex', a: 'ex', rotulo: 'ID/EX' },
  { id: 'entre-ex-mem', a: 'mem', rotulo: 'EX/MEM' },
  { id: 'entre-mem-wb', a: 'wb', rotulo: 'MEM/WB' },
] as const;

/** El número de una instrucción, igual en su ficha, en la huella y en los registros que va a escribir. */
const Numero = ({ id }: { readonly id: number }) => <i className="canal-numero">{id}</i>;

function OperandoDibujado({ operando, pieza }: Pick<Props, 'pieza'> & { readonly operando: Operando }) {
  const { registro, usado, tachado, origen } = operando;
  return (
    <span
      className="canal-dato"
      data-origen={origen === 'banco' ? undefined : origen}
      {...pieza(operando.pieza)}
    >
      {registro} {tachado !== null && <s>{tachado}</s>} <b>{usado}</b>
    </span>
  );
}

function Apunte({
  estado,
  etapa,
  instruccion,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly etapa: Etapa; readonly instruccion: InstruccionEnVuelo }) {
  const apunte = apunteDe(estado, etapa, instruccion);
  switch (apunte.clase) {
    case 'busca':
      return <span className="canal-apunte">en {apunte.direccion}</span>;
    case 'lee':
      return (
        <span className="canal-apunte">
          {apunte.registros.length === 0 ? 'no lee registros' : `lee ${apunte.registros.join(' y ')}`}
        </span>
      );
    case 'espera':
      return (
        <span className="canal-apunte" data-espera="">
          espera{apunte.registro !== null && ` ${apunte.registro}`}
          {apunte.a !== null && (
            <>
              {' '}
              de la <Numero id={apunte.a} />
            </>
          )}
        </span>
      );
    case 'lleva':
      return (
        <span className="canal-apunte">
          {apunte.operandos.map((operando) => (
            <OperandoDibujado key={operando.pieza} operando={operando} pieza={pieza} />
          ))}
          {apunte.direccion !== null && <span className="canal-direccion">[{apunte.direccion}]</span>}
          {apunte.resultado !== null && (
            <span className="canal-dato canal-resultado" {...pieza(apunte.resultado.pieza)}>
              <span className="canal-destino">{apunte.resultado.rotulo}</span>{' '}
              <b data-valor>{apunte.resultado.valor}</b>
            </span>
          )}
        </span>
      );
  }
}

function Instruccion({
  estado,
  etapa,
  instruccion,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly etapa: Etapa; readonly instruccion: InstruccionEnVuelo }) {
  const { id, texto, parada } = instruccion;
  const entro = estado.filas.find((fila) => fila.id === id)?.entro;
  return (
    <span
      className="canal-ficha"
      data-parada={parada === null ? undefined : ''}
      data-entra={entro === estado.ciclo ? '' : undefined}
      data-espera={esperaDe(estado, id) === undefined ? undefined : ''}
      {...pieza(`inst-${id}`)}
    >
      <span className="canal-texto">
        <Numero id={id} />
        <code>{texto}</code>
      </span>
      <Apunte estado={estado} etapa={etapa} instruccion={instruccion} pieza={pieza} />
    </span>
  );
}

function BurbujaDibujada({
  estado,
  burbuja,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly burbuja: Burbuja }) {
  const { numero, causa, afectada, ciclo } = burbuja;
  const tirada = causa === 'control' ? estado.filas.find(({ id }) => id === afectada) : undefined;
  return (
    <span
      className="canal-burbuja"
      data-causa={causa}
      data-tirada={tirada === undefined ? undefined : ''}
      data-nace={ciclo === estado.ciclo ? '' : undefined}
      {...pieza(`burbuja-${numero}`)}
    >
      {tirada === undefined ? (
        <span className="canal-hueco">hueco</span>
      ) : (
        <span className="canal-texto">
          <Numero id={tirada.id} />
          <s>{tirada.texto}</s>
        </span>
      )}
      <span className="canal-hueco">{tirada === undefined ? POR_QUE[causa] : 'no tocaba'}</span>
    </span>
  );
}

/** La huella no es otra pieza: se enciende con la suya, para ver por dónde ha pasado la que se toca. */
const encendida = (suya: AtributosDePieza): '' | undefined => suya['data-elegida'] ?? suya['data-senalada'];

function CasillaDeHuella({ huella, pieza }: Pick<Props, 'pieza'> & { readonly huella: Huella }) {
  switch (huella.clase) {
    case 'nada':
      return <i />;
    case 'instruccion':
      return <i data-encendida={encendida(pieza(`inst-${huella.id}`))}>{huella.id}</i>;
    case 'burbuja':
      return <i data-causa={huella.causa} data-encendida={encendida(pieza(`burbuja-${huella.numero}`))} />;
  }
}

function EtapaDibujada({
  estado,
  etapa,
  pasados,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly etapa: Etapa; readonly pasados: readonly Columna[] }) {
  const ocupante = estado.etapas[etapa];
  const fila: Medidas = { '--fila': 2 * ETAPAS.indexOf(etapa) + 2 };
  const burbuja =
    ocupante?.tipo === 'burbuja'
      ? estado.burbujas.find(({ numero }) => numero === ocupante.numero)
      : undefined;
  return (
    <div className="canal-etapa" data-etapa={etapa} style={fila} {...pieza(`etapa-${etapa}`)}>
      <span className="canal-sigla">
        <b>{SIGLA[etapa]}</b>
        <span>{QUE_HACE[etapa]}</span>
      </span>
      <span className="canal-huella" aria-hidden>
        <span className="canal-huella-tira">
          {pasados.map(({ ciclo, etapas }) => (
            <CasillaDeHuella key={ciclo} huella={etapas[etapa]} pieza={pieza} />
          ))}
        </span>
      </span>
      {ocupante?.tipo === 'instruccion' && (
        <Instruccion estado={estado} etapa={etapa} instruccion={ocupante} pieza={pieza} />
      )}
      {burbuja !== undefined && <BurbujaDibujada estado={estado} burbuja={burbuja} pieza={pieza} />}
    </div>
  );
}

/** Qué ciclo es cada columna de la huella. */
const CiclosPasados = ({ pasados }: { readonly pasados: readonly Columna[] }) => (
  <span className="canal-huella" aria-hidden>
    <span className="canal-huella-tira">
      {pasados.map(({ ciclo }) => (
        <small key={ciclo}>{ciclo}</small>
      ))}
    </span>
  </span>
);

function Cables({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { adelantamiento, resolucionDeSalto, bancoEnDosMitades, segmentado } = estado.configuracion;
  const enUso = atajosDe(estado);
  const salidas: readonly Salida[] = bancoEnDosMitades ? ['ex-mem', 'mem-wb'] : ['ex-mem', 'mem-wb', 'wb'];
  const llegadas = resolucionDeSalto === 'id' ? (['ex', 'id'] as const) : (['ex'] as const);
  const esperan = (['id', 'if'] as const).flatMap((etapa) => {
    const instruccion = enLaEtapa(estado.etapas, etapa);
    const causante = instruccion === null ? null : (esperaDe(estado, instruccion.id)?.causante ?? null);
    const donde = ETAPAS.find((cual) => enLaEtapa(estado.etapas, cual)?.id === causante);
    return instruccion === null || causante === null || donde === undefined
      ? []
      : [{ de: instruccion.id, a: causante, camino: lazo(etapa, donde) }];
  });
  return (
    <svg
      className="canal-cables"
      data-cortados={adelantamiento ? undefined : ''}
      viewBox={`0 0 10 ${ALTO_DEL_CAUCE}`}
      preserveAspectRatio="none"
    >
      <g {...pieza('adelantamiento')}>
        <rect
          className="canal-zona"
          x={-4}
          y={2 * (ALTO.etapa + ALTO.compuerta)}
          width={14}
          height={3 * ALTO.etapa + 2 * ALTO.compuerta}
        />
        {segmentado &&
          llegadas.flatMap((llega) =>
            salidas.map((sale) => (
              <path key={`${sale}-${llega}`} className="canal-cable" d={cable(sale, llega)} />
            )),
          )}
      </g>
      {enUso.map((atajo) => (
        <path
          key={atajo.pieza}
          className="canal-cable"
          data-en-uso=""
          d={cable(atajo.sale, atajo.llega)}
          {...relacion(atajo.pieza, 'adelantamiento')}
        />
      ))}
      {esperan.map(({ de, a, camino }) => (
        <path key={de} className="canal-lazo" d={camino} {...relacion(`inst-${de}`, `inst-${a}`)} />
      ))}
    </svg>
  );
}

/** La que buscará IF en el ciclo siguiente, o por qué no va a buscar ninguna. */
function LoSiguiente({ estado }: Pick<Props, 'estado'>) {
  const { errores, parada, pc, programa } = estado;
  const [error] = errores;
  if (error !== undefined)
    return (
      <p className="canal-siguiente" data-fallo="">
        Línea {error.linea}: <Marcado texto={error.mensaje} />
      </p>
    );
  if (parada !== null)
    return (
      <p className="canal-siguiente" data-fallo={parada.causa === 'fin' ? undefined : ''}>
        {contarParada(parada)}
      </p>
    );
  const siguiente = programa.instrucciones.find(({ direccion }) => direccion === pc);
  return (
    <p className="canal-siguiente">
      {siguiente === undefined ? 'no queda ninguna' : <code>{siguiente.escrito}</code>}
    </p>
  );
}

function Banco({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="canal-banco" {...pieza('banco')}>
      <span className="canal-titulo">Registros</span>
      {estado.registros.map((registro) => {
        const id = idDeRegistro(registro);
        const ultima = pendientesDe(estado, registro).at(-1);
        return (
          <span
            key={id}
            className="canal-registro"
            data-pendiente={ultima === undefined ? undefined : ''}
            {...pieza(id)}
          >
            {rotuloDe(registro)}{' '}
            <b data-valor>{escrito(registro, estado[registro.banco][registro.numero] ?? 0)}</b>
            {ultima !== undefined && <Numero id={ultima} />}
          </span>
        );
      })}
    </div>
  );
}

function MemoriaDibujada({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="canal-memoria" {...pieza('memoria')}>
      <span className="canal-titulo">
        {estado.configuracion.puertoUnicoDeMemoria ? 'Una sola memoria' : 'Memoria'}
      </span>
      {estado.palabras.map((direccion) => (
        <span key={direccion} className="canal-palabra" {...pieza(idDePalabra(direccion))}>
          {hexadecimal(direccion)} <b data-valor>{palabraEn(estado.memoria, direccion)}</b>
        </span>
      ))}
    </div>
  );
}

/** Los tres números y, debajo, la cinta: un sello por cada cosa que ha salido, la última a la derecha. */
function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { ciclo, cuentas } = estado;
  const van = ciclo === 0 ? 'Sin empezar' : contar(ciclo, 'ciclo', 'ciclos');
  const tiradas = cuentas.anuladas > 0 ? `, ${contar(cuentas.anuladas, 'tirada', 'tiradas')}` : '';
  const salidas = `${contar(cuentas.retiradas, 'terminada', 'terminadas')}${tiradas}`;
  const huecos = contar(cuentas.burbujas, 'hueco', 'huecos');
  // Un programa largo alarga las tres cuentas. En una hoja estrecha, su letra se ajusta para que quepan en un renglón.
  const medidas: Medidas = { '--letras': `${van}${salidas}${huecos}`.length };
  return (
    <div className="canal-cuentas" style={medidas}>
      <b {...pieza('cuentas')}>{van}</b>
      <span {...pieza('salida')}>{salidas}</span>
      <span {...pieza('burbujas')}>{huecos}</span>
      <div className="canal-cinta banco__desliza">
        {cintaDe(estado).map((sello) =>
          sello.clase === 'burbuja' ? (
            <i
              key={`hueco-${sello.numero}`}
              className="canal-sello"
              data-causa={sello.causa}
              {...pieza(`burbuja-${sello.numero}`)}
            />
          ) : (
            <span
              key={sello.id}
              className="canal-sello"
              data-tirada={sello.tirada ? '' : undefined}
              {...pieza(`inst-${sello.id}`)}
            >
              <Numero id={sello.id} />
            </span>
          ),
        )}
      </div>
    </div>
  );
}

function Vista({ estado, paso, pieza, relacion }: Props) {
  const medidas: Medidas = {
    '--este-paso': paso,
    '--registros': estado.registros.length,
    // Las que se tocan luego van en este mismo sitio, o se llega a ellas deslizando: el dibujo no crece.
    '--palabras': Math.max(estado.configuracion.datos?.length ?? 0, 1),
  };
  const pasados = huellas(estado, CICLOS_DE_HUELLA).toReversed();
  return (
    <div className="canal banco__desliza" style={medidas}>
      <div className="canal-cauce" {...pieza('cauce')}>
        <div className="canal-maquina">
          <LoSiguiente estado={estado} />
          <CiclosPasados pasados={pasados} />
          {ETAPAS.map((etapa, i) => {
            const compuerta = ENTRE[i];
            const fila: Medidas = { '--fila': 2 * i + 3 };
            return [
              <EtapaDibujada key={etapa} estado={estado} etapa={etapa} pasados={pasados} pieza={pieza} />,
              compuerta !== undefined && (
                <span key={compuerta.id} className="canal-compuerta" style={fila} {...pieza(compuerta.id)}>
                  <span>{compuerta.rotulo}</span>
                  <b>{guardaDe(estado, compuerta.a)}</b>
                </span>
              ),
            ];
          })}
          <Cables estado={estado} pieza={pieza} relacion={relacion} />
        </div>
      </div>
      <div className="canal-almacen banco__desliza">
        <Banco estado={estado} pieza={pieza} />
        <MemoriaDibujada estado={estado} pieza={pieza} />
      </div>
      <Cuentas estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeCanal, { Vista, viajes, ajustes, altoFijo: true });
