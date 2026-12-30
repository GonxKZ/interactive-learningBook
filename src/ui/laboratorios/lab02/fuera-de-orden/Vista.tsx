/**
 * El núcleo por dentro, contado como una carrera. Cada instrucción tiene su renglón, en el orden del programa, y se
 * mueve de lado: cuanto más adelantada va, más a la derecha está. La que se adelanta se ve pasar a las de arriba, y
 * aun así solo se sale por arriba, de una en una.
 */
import type { CSSProperties } from 'react';
import { mesaDeNucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/mesa.ts';
import {
  idDeInstruccion,
  idDeLinea,
  idDePalabra,
  ocupacionDe,
} from '#dominio/laboratorios/lab02/fuera-de-orden/nucleo.ts';
import type { EnVuelo, Salida } from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';
import { palabraEn } from '#dominio/laboratorios/lab02/comun/riscv/memoria.ts';
import { contar, contarParada, hexadecimal } from '#dominio/laboratorios/lab02/comun/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import { ajustes } from './ajustes.ts';
import {
  bancosUsados,
  cabenDentro,
  cabenEnPuerto,
  CARRIL,
  columnasDePuertos,
  enElBufer,
  escrito,
  estaLista,
  hechoDe,
  hilosDe,
  lineasDe,
  nombresDe,
  RENGLON,
  trozosDe,
} from './geometria.ts';
import type { Nombre, Trozo } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeNucleo>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
type Suyo = Pick<Props, 'estado' | 'pieza'>;

const siEs = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** El número de una instrucción, igual en su renglón, en los puertos y en la cinta de las que han salido. */
const Numero = ({ id }: { readonly id: number }) => <i className="orden-numero">{id}</i>;

// — Arriba: cuánto se lleva, lo que ha salido y lo lleno que está todo ————————————————————————

const TIRADA: Readonly<Record<Salida['como'], boolean>> = {
  retirada: false,
  detenida: false,
  'tirada-por-salto': true,
  'tirada-por-fallo': true,
};

function LoQueHaSalido({ estado, pieza }: Suyo) {
  const { ciclo, cuentas, salidas } = estado;
  return (
    <div className="orden-salidas">
      <b {...pieza('cuentas')}>{ciclo === 0 ? 'Sin empezar' : contar(ciclo, 'ciclo', 'ciclos')}</b>
      <span {...pieza('salida')}>
        {contar(cuentas.retiradas, 'retirada', 'retiradas')}
        {cuentas.tiradas > 0 && `, ${contar(cuentas.tiradas, 'tirada', 'tiradas')}`}
      </span>
      <div className="orden-cinta banco__desliza">
        {salidas.toReversed().map((una) => (
          <span
            key={una.id}
            className="orden-sello"
            data-tirada={siEs(TIRADA[una.como])}
            {...pieza(idDeInstruccion(una))}
          >
            <Numero id={una.id} />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Lo lleno que está cada sitio. Lo que no deja entrar a la siguiente se marca. */
function Ocupado({ estado, pieza }: Suyo) {
  const { enVuelo, configuracion, atasco } = estado;
  const { bufer, estaciones, frente } = ocupacionDe(enVuelo);
  const caben = configuracion.estaciones.x + configuracion.estaciones.f;
  const nivel = (cuantas: number, tope: number): Medidas => ({ '--nivel': cuantas / tope });
  return (
    <div className="orden-ocupado">
      <span
        style={nivel(bufer, configuracion.bufer)}
        data-lleno={siEs(atasco?.causa === 'bufer')}
        {...pieza('bufer')}
      >
        <b>Búfer</b> {bufer}/{configuracion.bufer}
      </span>
      <span
        style={nivel(estaciones.x + estaciones.f, caben)}
        data-lleno={siEs(atasco?.causa === 'estaciones')}
        {...pieza('estaciones')}
      >
        <b>Esperan</b> {estaciones.x + estaciones.f}/{caben}
      </span>
      <span data-atasco={siEs(atasco !== null)} {...pieza('frente')}>
        <b>{atasco === null ? 'Entran' : 'No entran'}</b> {frente}
      </span>
    </div>
  );
}

/** Un puerto que no admite otra. Con sitio, pone además «hasta». */
const Candado = () => (
  <svg className="orden-candado" viewBox="0 0 10 12" aria-hidden>
    <path d="M1 5h8v6H1ZM3 5V3a2 2 0 0 1 4 0v2" />
  </svg>
);

function Puertos({ estado, pieza }: Suyo) {
  const { configuracion, enVuelo, ocupadas, ciclo } = estado;
  return (
    <div className="orden-puertos" {...pieza('puertos')}>
      {configuracion.puertos.map(({ nombre }, numero) => {
        const dentro = enVuelo.filter(({ fase, puerto }) => fase === 'ejecutando' && puerto === numero);
        const cerrado = ocupadas.find(({ puerto, hasta }) => puerto === numero && hasta > ciclo);
        return (
          <span
            key={nombre}
            className="orden-puerto"
            data-trabaja={siEs(dentro.length > 0)}
            data-cerrado={siEs(cerrado !== undefined)}
            {...pieza(`puerto-${numero}`)}
          >
            <span>{nombre}</span>
            <span className="orden-dentro">
              {dentro.length > cabenEnPuerto(configuracion, nombre) ? (
                <b>×{dentro.length}</b>
              ) : (
                dentro.map(({ id }) => <Numero key={id} id={id} />)
              )}
              {cerrado !== undefined && (
                <small>
                  <i className="orden-de-largo">hasta </i>
                  <Candado />
                  {cerrado.hasta}
                </small>
              )}
            </span>
          </span>
        );
      })}
    </div>
  );
}

// — En medio: la carrera ————————————————————————————————————————————————————————————————————

function TrozoDibujado({
  trozo: { texto, operando },
  pieza,
}: Pick<Props, 'pieza'> & { readonly trozo: Trozo }) {
  if (operando === null) return texto;
  const { parte, fisico, listo } = operando;
  return (
    <span className="orden-operando" data-parte={parte} data-falta={siEs(!listo)} {...pieza(operando.pieza)}>
      <span>{texto}</span>
      <small>{fisico}</small>
    </span>
  );
}

function Instruccion({ estado, una, pieza }: Suyo & { readonly una: EnVuelo }) {
  const { ciclo } = estado;
  const { fase, id, resultado, destino, parada } = una;
  const carril: Medidas = { '--carril': CARRIL[fase] };
  const hecho: Medidas = { '--hecho': hechoDe(una, ciclo) };
  return (
    <div className="orden-carriles" style={carril}>
      <div
        className="orden-tira"
        style={hecho}
        data-fase={fase}
        data-lista={siEs(estaLista(una, estado))}
        data-fallo={siEs(parada !== null)}
        {...pieza(idDeInstruccion({ id }))}
      >
        <code>
          {trozosDe(una, estado).map((trozo, lugar) => (
            <TrozoDibujado key={trozo.operando?.parte ?? lugar} trozo={trozo} pieza={pieza} />
          ))}
        </code>
        {fase === 'terminada' && resultado !== null && destino !== null && (
          <b className="orden-resultado">{escrito(destino.registro.banco, resultado)}</b>
        )}
      </div>
    </div>
  );
}

/** Por qué ya no hay nadie dentro. Va en el sitio que han dejado. */
function PorQueSePara({ errores: [error], parada }: Props['estado']) {
  if (error !== undefined)
    return (
      <p className="orden-aviso">
        Línea {error.linea}: <Marcado texto={error.mensaje} />
      </p>
    );
  return parada === null ? null : <p className="orden-aviso">{contarParada(parada)}</p>;
}

function Carrera({ estado, pieza, relacion }: Suyo & Pick<Props, 'relacion'>) {
  const { enVuelo, configuracion } = estado;
  const conSitio = new Set(enElBufer(estado).map(({ id }) => id));
  const primera = enVuelo.find(({ fase }) => fase === 'esperando')?.id;
  return (
    <>
      <p className="orden-ejes" aria-hidden>
        <span>entra</span>
        <span>espera</span>
        <span>trabaja</span>
        <span>hecha</span>
      </p>
      <div className="orden-lista banco__desliza">
        <div className="orden-renglones">
          {enVuelo.map((una) => (
            <div
              key={una.id}
              className="orden-renglon"
              data-turno={siEs(configuracion.enOrden && una.id === primera)}
            >
              {conSitio.has(una.id) ? (
                <span
                  className="orden-sitio"
                  data-tapado={siEs(una.fase === 'terminada')}
                  {...pieza(`rob-${una.id}`)}
                >
                  <Numero id={una.id} />
                </span>
              ) : (
                <span className="orden-fuera">
                  <Numero id={una.id} />
                </span>
              )}
              <Instruccion estado={estado} una={una} pieza={pieza} />
            </div>
          ))}
          <svg
            className="orden-hilos"
            viewBox={`0 0 10 ${Math.max(1, enVuelo.length) * RENGLON}`}
            preserveAspectRatio="none"
            aria-hidden
          >
            {hilosDe(estado).map(({ de, a, camino }) => (
              <path key={`${de} ${a}`} d={camino} {...relacion(de, a)} />
            ))}
          </svg>
        </div>
        <PorQueSePara {...estado} />
      </div>
    </>
  );
}

// — Al pie: los registros y la memoria ——————————————————————————————————————————————————————

function NombreDibujado({
  nombre: { nombre, pieza: suya, casillas },
  pieza,
}: Pick<Props, 'pieza'> & { readonly nombre: Nombre }) {
  return (
    <div className="orden-nombre">
      <code {...pieza(suya)}>{nombre}</code>
      {casillas.map(({ pieza: cual, fisico, valor, ahora }) => (
        <span
          key={cual}
          className="orden-casilla"
          data-ahora={siEs(ahora)}
          data-falta={siEs(valor === null)}
          {...pieza(cual)}
        >
          <small>{fisico}</small> <b data-valor>{valor ?? '?'}</b>
        </span>
      ))}
    </div>
  );
}

const DE_BANCO = { x: 'enteros', f: 'de coma flotante' } as const;

function Registros({ estado, pieza }: Suyo) {
  return (
    <div className="orden-registros">
      <p className="orden-titulo">
        <b {...pieza('mapa')}>Nombres</b> <span {...pieza('fisicos')}>y sus registros</span>
      </p>
      {nombresDe(estado).map((nombre) => (
        <NombreDibujado key={nombre.pieza} nombre={nombre} pieza={pieza} />
      ))}
      {bancosUsados(estado).map((banco) => (
        <span key={banco} className="orden-libres" {...pieza(`libres-${banco}`)}>
          Libres {DE_BANCO[banco]}: <b data-valor>{estado.libres[banco].length}</b>
        </span>
      ))}
    </div>
  );
}

function Accesos({ estado, pieza }: Suyo) {
  const suyos = enElBufer(estado).filter(({ clase }) => clase === 'carga' || clase === 'almacenamiento');
  return (
    <div
      className="orden-cajon"
      data-lleno={siEs(estado.atasco?.causa === 'cargas' || estado.atasco?.causa === 'almacenamientos')}
      {...pieza('cola')}
    >
      <b>Cola{suyos.length === 0 && ', vacía'}</b>
      {suyos.map(({ id, clase, efecto, parada }) => (
        <span
          key={id}
          className="orden-acceso"
          data-clase={clase}
          data-fallo={siEs(parada !== null)}
          {...pieza(`cola-${id}`)}
        >
          <Numero id={id} />
          {efecto?.tipo === 'carga' && <>lee {hexadecimal(efecto.direccion)}</>}
          {efecto?.tipo === 'almacenamiento' && (
            <>
              <b>{efecto.valor}</b> para {hexadecimal(efecto.direccion)}
            </>
          )}
          {efecto?.tipo !== 'carga' && efecto?.tipo !== 'almacenamiento' && '¿dónde?'}
        </span>
      ))}
    </div>
  );
}

function Lineas({ estado, pieza }: Suyo) {
  const lineas = lineasDe(estado);
  if (estado.cache === null) return null;
  return (
    <div className="orden-cajon" {...pieza('cache')}>
      <b>Caché{lineas.length === 0 && ', vacía'}</b>
      {lineas.map(({ linea, direccion, deCamino, huella }) => (
        <span
          key={linea}
          className="orden-linea"
          data-falta={siEs(deCamino)}
          data-huella={siEs(huella)}
          {...pieza(idDeLinea(linea))}
        >
          {hexadecimal(direccion)}
          {deCamino ? ' viene' : huella && ' se queda'}
        </span>
      ))}
    </div>
  );
}

function Memoria({ estado: { memoria, palabras }, pieza }: Suyo) {
  return (
    <div className="orden-cajon" {...pieza('memoria')}>
      <b>Memoria{palabras.length === 0 && ', sin tocar'}</b>
      {palabras.map((direccion) => (
        <span key={direccion} className="orden-palabra" {...pieza(idDePalabra(direccion))}>
          {hexadecimal(direccion)} <b data-valor>{palabraEn(memoria, direccion)}</b>
        </span>
      ))}
    </div>
  );
}

function Vista({ estado, paso, pieza, relacion }: Props) {
  const columnas = columnasDePuertos(estado.configuracion);
  const medidas: Medidas = {
    '--este-paso': paso,
    '--caben': cabenDentro(estado),
    '--nombres': estado.registros.length,
    '--columnas': columnas,
    '--puertos': Math.ceil(estado.configuracion.puertos.length / columnas),
  };
  return (
    <div className="orden banco__desliza" style={medidas}>
      <LoQueHaSalido estado={estado} pieza={pieza} />
      <div className="orden-nucleo">
        <Ocupado estado={estado} pieza={pieza} />
        <Puertos estado={estado} pieza={pieza} />
        <Carrera estado={estado} pieza={pieza} relacion={relacion} />
      </div>
      <div className="orden-datos banco__desliza">
        <Registros estado={estado} pieza={pieza} />
        <Accesos estado={estado} pieza={pieza} />
        <Lineas estado={estado} pieza={pieza} />
        <Memoria estado={estado} pieza={pieza} />
      </div>
    </div>
  );
}

export default registrarVista(mesaDeNucleo, { Vista, viajes, ajustes });
