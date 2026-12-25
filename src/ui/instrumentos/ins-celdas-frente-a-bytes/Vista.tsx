/**
 * Los mismos treinta y dos bytes en una regla con dos escalas. En la de arriba, que cuenta celdas, se lee el puntero de B.
 * En la de abajo, que cuenta bytes, el de C. Entre el 1 que se suma y el byte que se lee hay que multiplicar en algún
 * sitio, y ahí va la rueda: antes del puntero si lo hace el compilador, y detrás si se hace en cada lectura.
 */
import { mesaDeLasCeldas } from '#dominio/instrumentos/ins-celdas-frente-a-bytes/instrumento.ts';
import { BYTES, MODOS, esDeB, letraDe } from '#dominio/instrumentos/ins-celdas-frente-a-bytes/memoria.ts';
import type { Manera, Operacion } from '#dominio/instrumentos/ins-celdas-frente-a-bytes/memoria.ts';
import { byteDe } from '#dominio/instrumentos/ins-celdas-frente-a-bytes/motor.ts';
import type { Accion, Estado, Suceso } from '#dominio/instrumentos/ins-celdas-frente-a-bytes/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import { Rueda } from './Rueda.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLasCeldas>;

const ROTULO: Readonly<Record<Operacion, string>> = {
  reparte: 'celda',
  escala: '×2',
  lee: 'lee',
  separa: 'mitad',
  avanza: '+1',
};

/** Las letras, sin las comillas ni la barra que llevan dentro de una frase. */
const sinComillas = (texto: string): string => texto.replace(/^«\\?(.)»$/u, '$1');
const sinBarra = (texto: string): string => texto.replace('\\', '');

/* — Del 1 al byte ————————————————————————————————————————————————————————— */

function Tren({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { manera, puntero, letra, celda, direccion, hechas } = estado;
  const { salto, declaracion } = MODOS[manera];
  const deB = esDeB(manera);
  const ultima = hechas.at(-1);
  return (
    <div className="escalas-tren" data-cuenta={deB ? 'celdas' : 'bytes'}>
      <code className="escalas-declara">{declaracion}</code>
      <div className="escalas-suma" data-activa={ultima === 'avanza' ? '' : undefined} {...pieza('tipo')}>
        <b>+1</b>
        {deB ? (
          <small data-valor>{manera === 'b-letra' ? '1 letra' : '1 celda'}</small>
        ) : (
          <>
            <Rueda por={salto} esValor />
            <small>al compilar</small>
          </>
        )}
      </div>
      <i className="escalas-varilla" {...relacion('tipo', 'puntero')} />
      <div className="escalas-visor" data-activa={ultima === 'avanza' ? '' : undefined} {...pieza('puntero')}>
        <b data-valor>
          {puntero}
          {manera === 'b-letra' && <i>{` i: ${letra}`}</i>}
        </b>
        <small>{deB ? 'p, celda' : 'p, byte'}</small>
      </div>
      <span className="escalas-paso">
        <i className="escalas-varilla" {...relacion('puntero', 'direccion')} />
        {deB && (
          <Rueda
            por={2}
            dientes={hechas.filter((una) => una === 'escala').length}
            activa={ultima === 'escala'}
          />
        )}
        {deB && <small>{celda === null ? 'al leer' : `celda ${celda}`}</small>}
      </span>
      <div
        className="escalas-visor"
        data-activa={ultima === 'escala' ? '' : undefined}
        {...pieza('direccion')}
      >
        <b data-valor>{direccion ?? '··'}</b>
        <small>byte</small>
      </div>
    </div>
  );
}

/* — La regla ————————————————————————————————————————————————————————————— */

/** Los bytes que se acaban de leer. De la palabra que lee B para una letra, los dos hasta que se queda con uno. */
function leidosAhora({
  manera,
  puntero,
  letra,
  direccion,
  palabra,
  hechas,
}: Estado): readonly [number, number] {
  const ultima = hechas.at(-1);
  const donde = direccion ?? 0;
  if (palabra !== null) return [donde, donde + 2];
  if (ultima === 'separa') return [puntero * 2 + letra, puntero * 2 + letra + 1];
  return ultima === 'lee' ? [donde, donde + MODOS[manera].ocupa] : [0, 0];
}

function Regla({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const deB = esDeB(estado.manera);
  const aqui = byteDe(estado);
  const [desde, hasta] = leidosAhora(estado);
  const marcaDe = (byte: number): Marca | undefined =>
    byte >= desde && byte < hasta
      ? 'activa'
      : byte >= aqui && byte < aqui + MODOS[estado.manera].ocupa
        ? 'usada'
        : undefined;
  const bandera = (
    <b className="escalas-bandera" {...relacion('puntero', `memoria/${aqui}`)}>
      p
    </b>
  );
  return (
    <div className="escalas-regla" data-cuenta={deB ? 'celdas' : 'bytes'} {...pieza('memoria')}>
      {Array.from({ length: BYTES.length / 2 }, (_, celda) => (
        <div key={celda} className="escalas-celda">
          <small className="escalas-numero-de-celda">
            {deB && estado.puntero === celda && bandera}
            {celda}
          </small>
          {[celda * 2, celda * 2 + 1].map((byte) => (
            <span key={byte} className="escalas-byte" {...pieza(`memoria/${byte}`)}>
              <b
                className="formas-caja"
                data-marca={marcaDe(byte)}
                data-es={letraDe(BYTES[byte] ?? 0).startsWith('«') ? 'letra' : 'numero'}
                data-valor
              >
                {sinComillas(letraDe(BYTES[byte] ?? 0))}
              </b>
              <small>
                {!deB && aqui === byte && bandera}
                {byte}
              </small>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/* — Lo que ha costado ———————————————————————————————————————————————————— */

function Cuenta({
  estado: { manera, cuantos, hechas, leidos },
  configuracion,
  pieza,
}: Pick<Props, 'estado' | 'configuracion' | 'pieza'>) {
  const { operaciones } = MODOS[manera];
  // Con un tipo más ancho se leen menos. El sitio es el de la historia de la que se ha partido.
  const medidas: Medidas = {
    '--cuantos': Math.max(cuantos, configuracion.cuantos),
    '--pasos': operaciones.length,
  };
  return (
    <div className="escalas-cuenta" style={medidas}>
      <div className="escalas-hechas" {...pieza('hechas')}>
        <p className="formas__titulo">
          Operaciones: <b data-valor>{hechas.length}</b>
        </p>
        {hechas.map((una, orden) => (
          <span
            key={orden}
            className="formas-caja"
            data-marca={orden === hechas.length - 1 ? 'activa' : 'usada'}
          >
            {ROTULO[una]}
          </span>
        ))}
      </div>
      <div className="escalas-leido" {...pieza('leido')}>
        <p className="formas__titulo">Leído</p>
        {leidos.map((uno, orden) => (
          <b key={orden} data-valor={orden === 0 ? '' : undefined}>
            {sinBarra(uno)}
          </b>
        ))}
      </div>
    </div>
  );
}

/** Dos filas de la regla y los números de la tercera, para que no se corte por encima de unas letras. */
const LO_MENOS = 4.75;

const Vista = ({ estado, configuracion, paso, pieza, relacion }: Props) => (
  <Dibujo paso={paso}>
    <Tren estado={estado} pieza={pieza} relacion={relacion} />
    <Cede minimo={LO_MENOS}>
      <Regla estado={estado} pieza={pieza} relacion={relacion} />
    </Cede>
    <Cuenta estado={estado} configuracion={configuracion} pieza={pieza} />
  </Dibujo>
);

function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'escala':
        return [{ desde: 'puntero', hacia: 'direccion', que: `×2` }];
      case 'lee':
        return estado.palabra === null
          ? [{ desde: `memoria/${suceso.direccion}`, hacia: 'leido', que: sinBarra(suceso.que) }]
          : [];
      case 'separa':
        return [{ desde: `memoria/${byteDe(anterior)}`, hacia: 'leido', que: sinBarra(suceso.que) }];
      case 'avanza':
        return [{ desde: 'tipo', hacia: 'puntero', que: `+${suceso.ahora - suceso.antes}` }];
      case 'reparte':
      case 'vuelve-a-empezar':
      case 'ya-esta':
        return [];
    }
  });
}

const DE_B: readonly Manera[] = ['b-palabra', 'b-letra'];
const DE_C: readonly Manera[] = ['char', 'short', 'int', 'entrada'];

/** Probar con otro tipo del mismo lenguaje, o empezar en la otra línea del directorio. */
const acciones = ({ manera, desde }: Estado): readonly Accion[] => [
  ...(esDeB(manera) ? DE_B : DE_C)
    .filter((una) => una !== manera)
    .map((una): Accion => ({ tipo: 'cambia-la-manera', manera: una })),
  { tipo: 'cambia-el-principio', desde: desde < 16 ? 16 : 0 },
];

export default registrarVista(mesaDeLasCeldas, { Vista, viajes, acciones });
