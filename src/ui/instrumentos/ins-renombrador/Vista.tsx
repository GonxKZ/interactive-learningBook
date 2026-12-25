/**
 * Arriba, el programa: debajo de cada instrucción, lo que queda al cambiar sus nombres por registros, y a la derecha, los
 * ciclos que trabaja. Abajo, la tabla, con los registros a los dos lados. De cada nombre sale un hilo hasta el cajón en
 * el que está su valor, y al escribir en el nombre el hilo se va a otro.
 */
import { mesaDelRenombrador } from '#dominio/instrumentos/ins-renombrador/instrumento.ts';
import type { EnElNucleo, Estado } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';
import { loMasLargo } from '../formas/comun.ts';
import type { Medidas } from '../formas/comun.ts';
import { ajustes } from './ajustes.ts';
import {
  barraDe,
  CICLOS_A_LA_VISTA,
  COLUMNAS,
  desdeQueCiclo,
  enLaPuerta,
  hilosDe,
  hilosDeLosNombres,
  HUECO,
  idDeInstruccion,
  idDeNombre,
  idDeRegistro,
  porDondeVa,
  queEspera,
  rayasDe,
  renombrada,
  RENGLON,
  situacionDe,
} from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelRenombrador>;
type Suyo = Pick<Props, 'estado' | 'pieza'>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
/** La escena en la que se cambian el programa y el número de registros. Su sitio es el del caso más grande. */
const LA_QUE_SE_CAMBIA = 'cuantos-bastan';
const LA_RENOMBRADA_MAS_LARGA = 'P16 = P15 × P3';

// — El programa —————————————————————————————————————————————————————————————————————————————

/** Lo que se lee a la derecha de una instrucción: qué le falta o, detrás de su barra, lo que ha dado. */
function enQueAnda(
  estado: Estado,
  lugar: number,
  { fase, resultado }: EnElNucleo,
  conBarra: boolean,
): string {
  if (enLaPuerta(estado) === lugar) return 'no quedan registros';
  if (fase === 'espera') return queEspera(estado, lugar);
  return conBarra && fase !== 'en-marcha' ? String(resultado) : '';
}

function Instruccion({ estado, lugar, pieza }: Suyo & { readonly lugar: number }) {
  const instruccion = estado.programa[lugar];
  const suya = estado.instrucciones[lugar];
  if (instruccion === undefined || suya === undefined) return null;
  const barra = barraDe(estado, lugar);
  const medidas: Medidas = barra === null ? {} : { '--desde': barra.desde, '--hasta': barra.hasta };
  const anda = enQueAnda(estado, lugar, suya, barra !== null);
  return (
    <div
      className="renombra-renglon"
      style={medidas}
      data-fase={suya.fase}
      data-puerta={si(enLaPuerta(estado) === lugar)}
      data-aqui={si(porDondeVa(estado) === lugar)}
      {...pieza(idDeInstruccion(lugar))}
    >
      <i>{lugar + 1}</i>
      <code>{instruccion.texto}</code>
      <code className="renombra-sin-nombres">
        {renombrada(instruccion, suya, estado.registros).map(({ texto, papel, falta }, cual) => (
          <span key={cual} data-papel={papel} data-falta={si(falta)}>
            {texto}
          </span>
        ))}
      </code>
      <span className="renombra-ciclos">
        {barra !== null && <span className="renombra-barra" />}
        {anda !== '' && <small data-con-barra={si(barra !== null)}>{anda}</small>}
      </span>
    </div>
  );
}

function Programa({ estado, pieza, relacion }: Suyo & Pick<Props, 'relacion'>) {
  const { ciclo, instrucciones, programa } = estado;
  const primero = desdeQueCiclo(ciclo);
  const retiradas = instrucciones.filter(({ fase }) => fase === 'retirada').length;
  const ahora: Medidas = { '--ahora': ciclo - primero };
  return (
    <div className="renombra-programa" style={ahora}>
      <p className="renombra-cabecera">
        <span {...pieza('programa')}>
          Retiradas <b data-valor>{`${retiradas} de ${programa.length}`}</b>
        </span>
        <span className="renombra-regla" aria-hidden>
          {rayasDe(ciclo).map((cual) => {
            const suSitio: Medidas = { '--raya': cual - primero };
            return (
              <i key={cual} style={suSitio}>
                {cual}
              </i>
            );
          })}
        </span>
      </p>
      <div className="renombra-lista banco__desliza">
        <div className="renombra-renglones">
          {programa.map((_, lugar) => (
            <Instruccion key={lugar} estado={estado} lugar={lugar} pieza={pieza} />
          ))}
          <svg
            className="renombra-esperas"
            viewBox={`0 0 10 ${programa.length * RENGLON}`}
            preserveAspectRatio="none"
            aria-hidden
          >
            {hilosDe(estado).map(({ de, a, camino }) => (
              <path key={`${de} ${a}`} d={camino} {...relacion(de, a)} />
            ))}
          </svg>
          {ciclo > 0 && <span className="renombra-ahora" aria-hidden />}
        </div>
      </div>
    </div>
  );
}

// — La tabla y los registros ————————————————————————————————————————————————————————————————

function Cajon({ estado, registro, pieza }: Suyo & { readonly registro: number }) {
  const situacion = situacionDe(estado, registro);
  const { valor, listo } = estado.registros[registro - 1] ?? { valor: 0, listo: false };
  const falta = situacion !== 'libre' && !listo;
  return (
    <span
      className="renombra-cajon"
      data-situacion={situacion}
      data-falta={si(falta)}
      {...pieza(idDeRegistro(registro))}
    >
      <small>P{registro}</small>
      <b data-valor>{situacion === 'libre' ? '·' : falta ? '…' : valor}</b>
    </span>
  );
}

const Fila = ({ estado, desde, pieza }: Suyo & { readonly desde: number }) => (
  <div className="renombra-fila">
    {estado.registros.slice(desde, desde + COLUMNAS).map((_, i) => (
      <Cajon key={i} estado={estado} registro={desde + i + 1} pieza={pieza} />
    ))}
  </div>
);

/** El hueco entre los nombres y una fila de cajones, con los hilos que van a ella. */
function Hilos({
  estado,
  haciaArriba,
  relacion,
}: Pick<Props, 'estado' | 'relacion'> & { readonly haciaArriba: boolean }) {
  return (
    <svg
      className="renombra-hilos"
      viewBox={`0 0 ${HUECO.ancho} ${HUECO.alto}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      {hilosDeLosNombres(estado)
        .filter(({ arriba }) => arriba === haciaArriba)
        .map(({ nombre, registro, camino }) => (
          <path key={nombre} d={camino} {...relacion(idDeNombre(nombre), idDeRegistro(registro))} />
        ))}
    </svg>
  );
}

function Armario({
  estado,
  conDosFilas,
  pieza,
  relacion,
}: Suyo & Pick<Props, 'relacion'> & { readonly conDosFilas: boolean }) {
  return (
    <div className="renombra-armario banco__desliza">
      <Fila estado={estado} desde={0} pieza={pieza} />
      <Hilos estado={estado} haciaArriba relacion={relacion} />
      <div className="renombra-tabla">
        {Object.entries(estado.tabla).map(([nombre, registro]) => (
          <span key={nombre} className="renombra-nombre" {...pieza(idDeNombre(nombre))}>
            <code>{nombre}</code>
            <b data-valor>P{registro}</b>
          </span>
        ))}
        <span className="renombra-titulo" {...pieza('tabla')}>
          Tabla
        </span>
        <span className="renombra-titulo" {...pieza('registros')}>
          Registros
        </span>
      </div>
      {conDosFilas && (
        <>
          <Hilos estado={estado} haciaArriba={false} relacion={relacion} />
          <Fila estado={estado} desde={COLUMNAS} pieza={pieza} />
        </>
      )}
    </div>
  );
}

/** Los números libres, en fila: el de delante es el próximo que se da, y los que vuelven se ponen detrás. */
const Libres = ({ estado: { libres, renombra }, pieza }: Suyo) => (
  <p className="renombra-libres" {...pieza('libres')}>
    <span>Libres</span>
    {libres.map((registro) => (
      <b key={registro}>P{registro}</b>
    ))}
    {libres.length === 0 && <em>{renombra ? 'ninguno' : 'no hay: cada nombre tiene el suyo'}</em>}
  </p>
);

function Vista({ estado, escena, paso, medio, pieza, relacion }: Props) {
  const seCambia = escena === LA_QUE_SE_CAMBIA && medio === 'pantalla';
  const conDosFilas = seCambia || estado.registros.length > COLUMNAS;
  const dibujo = useSeguir<HTMLDivElement>('[data-aqui]', paso);
  const medidas: Medidas = {
    '--instrucciones': seCambia ? 16 : estado.programa.length,
    '--letras': loMasLargo([...estado.programa.map(({ texto }) => texto), LA_RENOMBRADA_MAS_LARGA]),
    '--a-la-vista': CICLOS_A_LA_VISTA,
    '--columnas': COLUMNAS,
    '--filas': conDosFilas ? 2 : 1,
    '--renglones-de-libres': estado.registros.length > 12 || seCambia ? 2 : 1,
  };
  return (
    <div
      className="renombra banco__desliza"
      ref={dibujo}
      style={medidas}
      data-medio={medio}
      data-se-cambia={si(seCambia)}
    >
      <Programa estado={estado} pieza={pieza} relacion={relacion} />
      <Armario estado={estado} conDosFilas={conDosFilas} pieza={pieza} relacion={relacion} />
      <Libres estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDelRenombrador, {
  Vista,
  viajes,
  ajustes,
  ajustables: [LA_QUE_SE_CAMBIA],
});
