/**
 * Doce fichas de papel, una por función. El lector lee su código, piensa si falla y deja que el analizador le ponga el
 * sello. Los errores se apuntan en una balanza que crece hacia los dos lados desde el centro.
 */
import {
  IDS_DE_POLITICA,
  POLITICAS,
} from '#dominio/instrumentos/ins-analizador-por-exceso-o-por-defecto/analizador.ts';
import type { IdPolitica } from '#dominio/instrumentos/ins-analizador-por-exceso-o-por-defecto/analizador.ts';
import { BATERIA } from '#dominio/instrumentos/ins-analizador-por-exceso-o-por-defecto/bateria.ts';
import type { Funcion } from '#dominio/instrumentos/ins-analizador-por-exceso-o-por-defecto/funcion.ts';
import { escribirFuncion } from '#dominio/instrumentos/ins-analizador-por-exceso-o-por-defecto/funcion.ts';
import { mesaDelAnalizador } from '#dominio/instrumentos/ins-analizador-por-exceso-o-por-defecto/instrumento.ts';
import {
  claseDe,
  cuantos,
  idDeFuncion,
} from '#dominio/instrumentos/ins-analizador-por-exceso-o-por-defecto/piezas.ts';
import { Molde } from '../../laboratorio/Molde.tsx';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { useAsomar } from '../comun/asomar.ts';

type Props = PropsDeVista<typeof mesaDelAnalizador>;

const lineasDe = (funcion: Funcion): readonly string[] => escribirFuncion(funcion).split('\n');
/** Los errores posibles hacia cada lado: seis fallan y seis están bien. */
const HUECOS = [1, 2, 3, 4, 5, 6] as const;

/** La función que el lector tiene elegida, ella o una de sus líneas. Si no hay ninguna, la última que se ha leído. */
function abierta({ juicios }: Props['estado'], pieza: Props['pieza']): Funcion | undefined {
  const elegida = BATERIA.find((funcion) => {
    const id = idDeFuncion(funcion.id);
    return [id, ...lineasDe(funcion).map((_, lugar) => `${id}/linea-${lugar + 1}`)].some(
      (una) => pieza(una)['data-elegida'] === '',
    );
  });
  return elegida ?? BATERIA.find(({ id }) => id === juicios.at(-1)?.id) ?? BATERIA[0];
}

function Listado({
  funcion,
  estado,
  pieza,
  abierto = false,
}: Pick<Props, 'estado' | 'pieza'> & { readonly funcion: Funcion; readonly abierto?: boolean }) {
  const falla = estado.juicios.find(({ id }) => id === funcion.id)?.falla === true;
  return (
    <pre className="analizador__listado" data-abierto={abierto ? '' : undefined}>
      {lineasDe(funcion).map((linea, lugar) => (
        <code
          key={lugar}
          data-sin-valor={falla && linea.trim() === `return ${funcion.variable};` ? '' : undefined}
          {...pieza(`${idDeFuncion(funcion.id)}/linea-${lugar + 1}`)}
        >
          {linea.slice(0, linea.length - linea.trimStart().length)}
          <span>{linea.trimStart()}</span>
        </code>
      ))}
    </pre>
  );
}

/** Las doce funciones en una tira de papel, que corre hasta la que se ha cogido. */
function Codigo({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const funcion = abierta(estado, pieza);
  const tira = useAsomar<HTMLDivElement>('[data-abierto]', funcion?.id ?? null);
  if (funcion === undefined) return null;
  const juicio = estado.juicios.find(({ id }) => id === funcion.id);
  return (
    <>
      <div className="analizador__codigo banco__desliza" ref={tira}>
        {BATERIA.map((una) => (
          <Listado key={una.id} funcion={una} abierto={una === funcion} estado={estado} pieza={pieza} />
        ))}
      </div>
      <div className="analizador__leer">
        {actuar !== null && juicio === undefined && (
          <button
            type="button"
            onClick={() => {
              actuar({ tipo: 'mirar', funcion: funcion.id });
            }}
          >
            que <span className="analizador__quien">el analizador</span> lea <code>{funcion.nombre}</code>
          </button>
        )}
      </div>
    </>
  );
}

function Ficha({
  funcion,
  estado,
  pieza,
  medio,
}: Pick<Props, 'estado' | 'pieza' | 'medio'> & { readonly funcion: Funcion }) {
  const juicio = estado.juicios.find(({ id }) => id === funcion.id);
  return (
    <div
      className="analizador__ficha"
      data-clase={juicio === undefined ? undefined : claseDe(juicio)}
      {...pieza(idDeFuncion(funcion.id))}
    >
      <code>{funcion.nombre}</code>
      {juicio === undefined ? (
        <span>sin leer</span>
      ) : (
        <>
          <b data-valor>{juicio.avisa ? 'avisa' : 'calla'}</b>
          <span>
            <i>{juicio.falla ? 'y ' : 'y está '}</i>
            {juicio.falla ? 'falla' : 'bien'}
          </span>
        </>
      )}
      {/* En papel no se puede coger ninguna, y van las doce con su código. */}
      {medio === 'papel' && <Listado funcion={funcion} estado={estado} pieza={pieza} />}
    </div>
  );
}

function Balanza({ estado: { juicios }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const [positivos, negativos] = [cuantos(juicios, 'falso-positivo'), cuantos(juicios, 'falso-negativo')];
  const lado = (cual: 'exceso' | 'defecto', numero: number, nombre: string) => (
    <div className="analizador__lado" data-lado={cual}>
      <span className="analizador__pesas" aria-hidden="true">
        {HUECOS.map((hueco) => (
          <i key={hueco} data-llena={hueco <= numero ? '' : undefined} />
        ))}
      </span>
      <span>
        <b>{numero}</b> {numero === 1 ? `falso ${nombre}` : `falsos ${nombre}s`}
      </span>
    </div>
  );
  return (
    <div className="analizador__balanza" {...pieza('cuenta')}>
      {/* El espacio separa los dos letreros para quien los oye y para quien los pide de viva voz. */}
      {lado('exceso', positivos, 'positivo')} {lado('defecto', negativos, 'negativo')}
    </div>
  );
}

/** Cómo decide. El nombre guarda el sitio del más largo, para que al cambiarlo no se mueva lo de debajo. */
function Politica({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <p className="analizador__politica">
      <span className="analizador__asi">El analizador decide así: </span>
      <span className="apilado">
        <b data-valor {...pieza('analizador')}>
          {POLITICAS[estado.politica].nombre}
        </b>
        <span className="apilado__moldes" aria-hidden="true">
          {IDS_DE_POLITICA.map((id) => (
            <b key={id}>
              <Molde texto={POLITICAS[id].nombre} />
            </b>
          ))}
        </span>
      </span>
    </p>
  );
}

function Vista(props: Props) {
  const { estado, pieza, medio } = props;
  const ultima = estado.juicios.at(-1)?.id;
  const fichas = useAsomar<HTMLDivElement>(
    `[data-pieza="${ultima === undefined ? '' : idDeFuncion(ultima)}"]`,
    ultima ?? null,
  );
  return (
    <div className="analizador banco__desliza" data-medio={medio}>
      <div className="analizador__mesa">
        <Politica {...props} />
        {medio === 'pantalla' && <Codigo {...props} />}
        <div className="analizador__fichas banco__desliza" ref={fichas} {...pieza('funciones')}>
          {BATERIA.map((funcion) => (
            <Ficha key={funcion.id} funcion={funcion} estado={estado} pieza={pieza} medio={medio} />
          ))}
        </div>
        <Balanza {...props} />
      </div>
    </div>
  );
}

const esPolitica = (valor: string): valor is IdPolitica => valor in POLITICAS;

export default registrarVista(mesaDelAnalizador, {
  Vista,
  viajes: ({ sucesos }) =>
    sucesos.flatMap((suceso) =>
      suceso.tipo === 'juzga'
        ? [
            {
              desde: 'analizador',
              hacia: idDeFuncion(suceso.funcion.id),
              que: suceso.juicio.avisa ? 'avisa' : 'calla',
            },
          ]
        : [],
    ),
  ajustables: ['elige-la-politica'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'politica',
      rotulo: 'El analizador decide así',
      opciones: IDS_DE_POLITICA.map((valor) => ({ valor, rotulo: POLITICAS[valor].nombre })),
      leer: ({ politica }) => politica,
      poner: (configuracion, valor) => (esPolitica(valor) ? { politica: valor } : configuracion),
    },
  ],
});
