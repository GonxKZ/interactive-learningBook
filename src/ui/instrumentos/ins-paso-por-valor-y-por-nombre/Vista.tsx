/**
 * Dos hojas. La de arriba es de quien llama y está escrita a máquina: sus variables y su llamada. La de abajo es el
 * procedimiento, impreso. Por nombre, el argumento se recorta de la primera y se pega en la segunda, en cada sitio donde
 * ponía el parámetro, y una bandera dice qué variable mira en ese momento. Por valor se calcula una vez, al entrar, y el
 * número se queda en una variable nueva.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelPaso } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/instrumento.ts';
import {
  conComa,
  delArgumento,
  dondeMira,
  motor,
} from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/motor.ts';
import {
  FUERA,
  PROCEDIMIENTOS,
  escribirLlamada,
  leerLlamada,
  preparar,
} from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/procedimientos.ts';
import { sinMarcas } from '../../laboratorio/atributos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { Algol } from '../comun/Algol.tsx';
import { useSeguir } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { enFajo } from './papeletas.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelPaso>;
type Repartidor = Pick<Props, 'pieza' | 'relacion'>;

// — Las variables ——————————————————————————————————————————————————————————————

/** Los argumentos que miran cada variable. Por nombre, cada uno la mira mientras sea ella. */
function quienesMiran(estado: Props['estado']): ReadonlyMap<IdPieza, readonly string[]> {
  const miran = new Map<IdPieza, readonly string[]>();
  for (const cual of PROCEDIMIENTOS[estado.procedimiento].parametros)
    for (const donde of dondeMira(estado, cual)) miran.set(donde, [...(miran.get(donde) ?? []), cual]);
  return miran;
}

interface DeVariable extends Repartidor {
  readonly id: IdPieza;
  readonly miran: ReadonlyMap<IdPieza, readonly string[]>;
}

/** Los parámetros que son esa variable ahora mismo, plantados debajo de ella. */
const Banderas = ({ id, miran, relacion }: Pick<DeVariable, 'id' | 'miran' | 'relacion'>) =>
  (miran.get(id) ?? []).map((cual) => (
    <span key={cual} className="pornombre__bandera" {...relacion(`argumentos/${cual}`, id)}>
      {cual}
    </span>
  ));

const Variable = ({
  nombre,
  valor,
  debajo,
  ...suyo
}: DeVariable & {
  readonly nombre?: string;
  readonly valor: number | null;
  readonly debajo?: string;
}) => (
  <span className="pornombre__variable" {...suyo.pieza(suyo.id)}>
    {nombre !== undefined && <span className="pornombre__nombre">{nombre}</span>}
    <b className="pornombre__caja" data-vacia={valor === null ? '' : undefined} data-valor>
      {valor === null ? '\u00a0' : conComa(valor)}
    </b>
    <span className="pornombre__debajo">
      {debajo}
      <Banderas {...suyo} />
    </span>
  </span>
);

const DeQuienLlama = ({
  memoria: { variables, v },
  ...suyo
}: Omit<DeVariable, 'id'> & { readonly memoria: Props['estado']['memoria'] }) => (
  <div className="pornombre__memoria" {...suyo.pieza('fuera')}>
    {FUERA.variables.map((cual) => (
      <Variable key={cual} {...suyo} id={`fuera/${cual}`} nombre={cual} valor={variables[cual] ?? null} />
    ))}
    <span className="pornombre__array" {...suyo.pieza('fuera/v')}>
      <span className="pornombre__nombre">v</span>
      {v.map((valor, lugar) => (
        <Variable
          key={lugar}
          {...suyo}
          id={`fuera/v/${lugar + 1}`}
          valor={valor}
          debajo={String(lugar + 1)}
        />
      ))}
    </span>
    <span className="pornombre__rotulo">quien llama</span>
  </div>
);

const DeEstaLlamada = ({
  memoria: { dentro },
  ...suyo
}: Omit<DeVariable, 'id'> & { readonly memoria: Props['estado']['memoria'] }) => (
  <div className="pornombre__memoria" {...suyo.pieza('dentro')}>
    {Object.entries(dentro).map(([cual, valor]) => (
      <Variable key={cual} {...suyo} id={`dentro/${cual}`} nombre={cual} valor={valor} />
    ))}
    <span className="pornombre__rotulo">esta llamada</span>
  </div>
);

// — La llamada ————————————————————————————————————————————————————————————————

/** Lo que hay entre un argumento y el siguiente, y detrás del último. */
const separa = (lugar: number, cuantos: number): string => (lugar === cuantos - 1 ? ')' : ',');

function Llamada({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { procedimiento, argumentos, porValor, ultimos } = estado;
  const { parametros } = PROCEDIMIENTOS[procedimiento];
  return (
    <div className="pornombre__llamada" {...pieza('argumentos')}>
      <span className="pornombre__quien">
        {procedimiento}(<small>ha dado</small>
      </span>
      {parametros.map((cual, lugar) => {
        const { cantos, enteras } = enFajo(delArgumento(estado, cual));
        const nuevas = ultimos.filter(({ parametro }) => parametro === cual).length;
        const nueva = (orden: number): '' | undefined => (orden >= enteras.length - nuevas ? '' : undefined);
        return (
          <span key={cual} className="pornombre__argumento" {...pieza(`argumentos/${cual}`)}>
            <span>
              <span className="pornombre__recorte" data-taco={porValor.includes(cual) ? undefined : ''}>
                {argumentos[cual]}
              </span>
              {separa(lugar, parametros.length)}
            </span>
            <span className="pornombre__fajo">
              {Array.from({ length: cantos }, (_, orden) => (
                <i key={orden} />
              ))}
              {enteras.slice(0, -1).map((texto, orden) => (
                <span key={orden} className="pornombre__papeleta" data-nueva={nueva(orden)}>
                  <span>{texto}</span>
                </span>
              ))}
              <b
                className="pornombre__papeleta"
                data-vacia={enteras.length === 0 ? '' : undefined}
                data-nueva={nuevas > 0 ? '' : undefined}
                data-valor
              >
                {enteras.at(-1) ?? '–'}
              </b>
            </span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * La pestaña por la que entra cada argumento, con el parámetro que lo recibe debajo. Dice de qué manera pasa. Al tocarla
 * se cambia, y la llamada empieza otra vez.
 */
function Modo({
  cual,
  separado,
  estado,
  actuar,
}: Pick<Props, 'estado' | 'actuar'> & { readonly cual: string; readonly separado: string }) {
  const modo = estado.porValor.includes(cual) ? 'valor' : 'nombre';
  const escrito = (
    <>
      <span className="pornombre__via" data-modo={modo}>
        <span>por </span>
        {modo}
      </span>
      <span>
        <i>{cual}</i>
        {separado}
      </span>
    </>
  );
  if (actuar === null) return <span className="pornombre__modo">{escrito}</span>;
  const accion = { tipo: 'cambia-el-modo', parametro: cual } as const;
  return (
    <button
      type="button"
      className="pornombre__modo"
      onClick={() => {
        actuar(accion);
      }}
    >
      {escrito}
      <span className="pornombre__que-hace">{sinMarcas(motor.describir(accion, estado))}</span>
    </button>
  );
}

const Cabecera = ({ estado, actuar }: Pick<Props, 'estado' | 'actuar'>) => {
  const { parametros } = PROCEDIMIENTOS[estado.procedimiento];
  return (
    <div className="pornombre__cabecera">
      <span className="pornombre__quien">
        <i>{estado.procedimiento}</i>(
      </span>
      {parametros.map((cual, lugar) => (
        <Modo
          key={cual}
          cual={cual}
          separado={separa(lugar, parametros.length)}
          estado={estado}
          actuar={actuar}
        />
      ))}
    </div>
  );
};

// — El programa ———————————————————————————————————————————————————————————————

/** Con el teclado, lo que se desliza tiene que poder enfocarse. */
const SE_DESLIZA = { role: 'group', tabIndex: 0, 'aria-label': 'El programa' } as const;

function Programa({
  estado,
  sucesos,
  medio,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'sucesos' | 'medio'> & Repartidor) {
  const { preparado, donde, fin, porValor, ultimos } = estado;
  if (preparado.tipo === 'no-se-lee')
    return (
      <div className="pornombre__programa" {...pieza('programa')}>
        <Marcado texto={`${preparado.porque}.`} />
      </div>
    );
  const { lineas, instrucciones } = preparado;
  const cambiadas = new Map(preparado.cambiadas.map(({ de, a }) => [a, de]));
  const sigue = fin === 'bien' ? null : instrucciones[donde]?.linea;
  const hecha = sucesos.flatMap((uno) => (uno.tipo === 'hace' ? [uno.instruccion.linea] : [])).at(-1);
  // El bloque que se inventa la regla del paso por valor, alrededor del cuerpo.
  const delBloque = porValor.length === 0 ? 0 : porValor.length + 1;
  const anadida = (linea: number): boolean =>
    linea < delBloque || (delBloque > 0 && linea === lineas.length - 1);
  const renglones = (
    <div {...pieza('programa')}>
      {lineas.map(({ nivel, trozos }, linea) => {
        const sangria: Medidas = { '--nivel': nivel };
        return (
          <span
            key={linea}
            className="pornombre__renglon"
            style={sangria}
            data-anadido={anadida(linea) ? '' : undefined}
            data-actual={linea === sigue ? '' : undefined}
            data-mal={linea === sigue && fin !== null ? '' : undefined}
          >
            {trozos.map(({ texto, parametro }, cual) =>
              parametro === null ? (
                <Algol key={cual} texto={texto} {...(texto.startsWith('begin') && { antes: cambiadas })} />
              ) : (
                <span
                  key={cual}
                  className="pornombre__recorte"
                  data-recien={
                    linea === hecha && ultimos.some((uno) => uno.parametro === parametro) ? '' : undefined
                  }
                  {...relacion(
                    `argumentos/${parametro}`,
                    porValor.includes(parametro) ? `dentro/${parametro}` : 'programa',
                  )}
                >
                  {texto}
                </span>
              ),
            )}
          </span>
        );
      })}
    </div>
  );
  return (
    <div className="pornombre__programa banco__desliza" {...(medio === 'pantalla' && SE_DESLIZA)}>
      {renglones}
    </div>
  );
}

// — Las dos hojas —————————————————————————————————————————————————————————————

function Vista({ estado, sucesos, paso, medio, pieza, relacion, actuar }: Props) {
  const { procedimiento, memoria } = estado;
  const entero = useSeguir<HTMLDivElement>('[data-actual]', paso);
  const miran = quienesMiran(estado);
  const columnas: Medidas = {
    '--letras': procedimiento.length,
    '--cuantos': PROCEDIMIENTOS[procedimiento].parametros.length,
  };
  const escribeFuera = sucesos.some((uno) => uno.tipo === 'hace' && uno.destino?.startsWith('fuera/'));
  return (
    <div ref={entero} className="formas banco__desliza pornombre" style={columnas}>
      <div className="pornombre__hoja" data-de="quien-llama">
        <DeQuienLlama memoria={memoria} miran={miran} pieza={pieza} relacion={relacion} />
        <Llamada estado={estado} pieza={pieza} />
        <span
          className="pornombre__alcance"
          data-escribe={escribeFuera ? '' : undefined}
          {...relacion('programa', 'fuera')}
        />
      </div>
      <div className="pornombre__hoja" data-de="procedimiento">
        <Cabecera estado={estado} actuar={actuar} />
        <Programa estado={estado} sucesos={sucesos} medio={medio} pieza={pieza} relacion={relacion} />
        <DeEstaLlamada memoria={memoria} miran={miran} pieza={pieza} relacion={relacion} />
      </div>
    </div>
  );
}

type Configuracion = Props['configuracion'];

/** Las variables de dentro que se llaman como algo de los argumentos. Sin ninguna, la regla del nombre no cambia nada. */
const chocan = (configuracion: Configuracion): boolean => {
  const preparado = preparar({ ...configuracion, renombra: true });
  return preparado.tipo === 'preparado' && preparado.cambiadas.length > 0;
};

export default registrarVista(mesaDelPaso, {
  Vista,
  viajes,
  ajustables: mesaDelPaso.escenarios.map(({ id }) => id),
  ajustes: [
    {
      clase: 'texto',
      id: 'llamada',
      rotulo: 'La llamada',
      ayuda: 'Se puede llamar a `suma(k, x, n)`, a `cuadrado(x)` y a `cambia(x, y)`, con `i`, `t` y `v`.',
      renglones: 1,
      leer: escribirLlamada,
      poner: (configuracion, texto) => {
        const leida = leerLlamada(texto);
        if ('porque' in leida) return { error: `${sinMarcas(leida.porque)}.` };
        const nueva = { ...configuracion, ...leida };
        const preparado = preparar(nueva);
        return preparado.tipo === 'no-se-lee' ? { error: `${sinMarcas(preparado.porque)}.` } : nueva;
      },
    },
    {
      clase: 'activar',
      id: 'renombra',
      rotulo: 'Cambiar el nombre de la de dentro',
      ayuda: 'Es lo que manda el informe cuando dos variables se llaman igual.',
      disponible: chocan,
      leer: ({ renombra }) => renombra,
      poner: (configuracion, renombra) => ({ ...configuracion, renombra }),
    },
  ],
});
