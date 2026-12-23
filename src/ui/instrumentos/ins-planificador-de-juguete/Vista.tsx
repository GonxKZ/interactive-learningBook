/**
 * Un ábaco con una varilla por tarea. La cuenta corre de «bloqueadas» a «listas» y de ahí al procesador, donde solo
 * cabe una. Al lado, el tiempo: un renglón por tarea, con los ratos que ha corrido y, rayado, lo que ha esperado en
 * la lista. Las que se apartan salen de su varilla y se quedan en la bandeja.
 */
import { avisosDe, esperasDe, ratosDe } from '#dominio/instrumentos/ins-planificador-de-juguete/historia.ts';
import { mesaDelPlanificador } from '#dominio/instrumentos/ins-planificador-de-juguete/instrumento.ts';
import {
  idDeHistoria,
  idDeRato,
  idDeTarea,
} from '#dominio/instrumentos/ins-planificador-de-juguete/piezas-de-la-historia.ts';
import { elegida } from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import {
  COMO_MUCHO,
  escribirTareas,
  leerTareas,
} from '#dominio/instrumentos/ins-planificador-de-juguete/tareas-escritas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Eje, enElInstante, enElTiempo, Rollo } from '../linea-de-tiempo/Rollo.tsx';
import type { Medidas } from '../linea-de-tiempo/Rollo.tsx';
import { alcance, saltoEnPapel, zonasDelRenglon } from '../linea-de-tiempo/renglones.ts';
import { DEDO } from '../linea-de-tiempo/tiempo.ts';
import type { Escala } from '../linea-de-tiempo/tiempo.ts';
import { cuandoSale, escalaDe, loQueLeQueda, sitioDeLaCuenta, varillas } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelPlanificador>;
type Con = Pick<Props, 'estado' | 'pieza'>;
type DeUna = Con & { readonly cual: number };

/* — La escala, una vez por configuración ————————————————————————————————— */

const escalas = new WeakMap<Configuracion, Escala>();

function laEscala(escena: string, configuracion: Configuracion): Escala {
  const sabida = escalas.get(configuracion);
  if (sabida !== undefined) return sabida;
  const suya = mesaDelPlanificador.escenarios.find(({ id }) => id === escena);
  const historias =
    suya?.comparar === undefined ? [configuracion] : [suya.configuracion, suya.comparar.configuracion];
  const escala = escalaDe(historias, suya?.horizonte ?? 0);
  escalas.set(configuracion, escala);
  return escala;
}

/* — El ábaco ———————————————————————————————————————————————————————————————— */

const SITIOS = [
  ['bloqueadas', 'Bloqueadas'],
  ['listas', 'Listas'],
  ['procesador', 'Corre'],
] as const;

function Varilla({ estado, anterior, pieza, cual }: DeUna & Pick<Props, 'anterior'>) {
  const tarea = estado.tareas[cual];
  if (tarea === undefined) return null;
  const id = idDeTarea(cual);
  const [antes, ahora] = [sitioDeLaCuenta(anterior ?? estado, cual), sitioDeLaCuenta(estado, cual)];
  const recorrido: Medidas = {
    '--de-x': antes.x,
    '--a-x': ahora.x,
    '--de-y': antes.y,
    '--a-y': ahora.y,
    '--sale': cuandoSale(anterior, estado),
  };
  return (
    <div
      className="abaco__varilla"
      data-tinte={cual}
      data-le-toca={elegida(estado) === cual ? '' : undefined}
      {...pieza(id)}
    >
      <b className="abaco__nombre">{tarea.nombre}</b>
      <span className="abaco__queda" {...pieza(`${id}/trabajo`)}>
        <span data-valor>{loQueLeQueda(tarea)}</span>
      </span>
      <i className="abaco__cuenta" data-estado={tarea.estado} style={recorrido}>
        {estado.politica !== 'superbucle' && tarea.prioridad}
      </i>
    </div>
  );
}

function Abaco({ estado, anterior, pieza }: Con & Pick<Props, 'anterior'>) {
  return (
    <div className="abaco">
      {SITIOS.map(([id, rotulo]) => (
        <span key={id} className="abaco__sitio" data-sitio={id} {...pieza(id)}>
          <span>{rotulo}</span>
        </span>
      ))}
      <div className="abaco__varillas">
        {varillas(estado).map((cual) => (
          <Varilla key={cual} estado={estado} anterior={anterior} pieza={pieza} cual={cual} />
        ))}
      </div>
      {estado.politica !== 'superbucle' && (
        <span className="abaco__bandeja" {...pieza('suspendidas')}>
          Apartadas
        </span>
      )}
    </div>
  );
}

/* — El tiempo ——————————————————————————————————————————————————————————————— */

function Renglon({ estado, pieza, cual, dedo }: DeUna & { readonly dedo: number }) {
  const id = idDeTarea(cual);
  const debe = estado.tareas[cual]?.vencidas.length ?? 0;
  const ratos = ratosDe(estado, cual);
  const zonas = zonasDelRenglon(ratos, estado.ahora, dedo);
  return (
    <div className="juguete__renglon" data-tinte={cual}>
      <span className="juguete__debe" data-monton={debe > 1 ? '' : undefined} {...pieza(`${id}/vencidas`)}>
        <b data-valor>{debe}</b>
      </span>
      <span className="tiempo-tira" {...pieza(idDeHistoria(cual))}>
        {esperasDe(estado, cual).map((espera) => (
          <i key={espera.desde} className="juguete__espera" style={enElTiempo(espera)}>
            <b>{espera.hasta - espera.desde}</b>
          </i>
        ))}
        {ratos.map((rato, lugar) => (
          <span
            key={rato.desde}
            className="tiempo-trozo"
            style={{ ...enElTiempo(rato), ...alcance(rato, zonas[lugar] ?? rato) }}
            {...pieza(idDeRato(rato))}
          >
            <i className="tiempo-bloque" />
          </span>
        ))}
        {avisosDe(estado, cual).map((cuando) => (
          <i key={cuando} className="juguete__aviso" style={enElInstante(cuando)} />
        ))}
      </span>
    </div>
  );
}

function Vista({ estado, anterior, escena, configuracion, paso, medio, pieza }: Props) {
  const { politica, ahora, cambios } = estado;
  const escala = laEscala(escena, configuracion);
  const enPapel = medio === 'papel';
  const ancho = Math.max(ahora, enPapel ? 1 : escala.ventana);
  const medidas: Medidas = {
    '--antes': anterior?.ahora ?? ahora,
    '--ahora': ahora,
    '--este-paso': paso,
    // En papel no hay quien desplace nada: la historia entera se ajusta al ancho.
    '--minima': enPapel ? 0 : escala.minima,
    '--ventana': ancho,
    '--varillas': estado.tareas.length,
  };
  return (
    <div className="tiempo juguete banco__desliza" data-politica={politica} style={medidas}>
      <div className="juguete__cabecera">
        <p className="juguete__reloj" {...pieza('reloj')}>
          <b data-valor>{ahora} ms</b>
        </p>
        <p className="juguete__cambios">
          <b>{cambios}</b> {cambios === 1 ? 'cambio' : 'cambios'} de tarea
        </p>
      </div>
      <Abaco estado={estado} anterior={anterior} pieza={pieza} />
      <Rollo ancho={ancho}>
        <i className="tiempo-ahora" style={enElInstante(ahora)} />
        {varillas(estado).map((cual) => (
          <Renglon key={cual} estado={estado} pieza={pieza} cual={cual} dedo={DEDO / escala.minima} />
        ))}
        <Eje hasta={ancho} salto={enPapel ? saltoEnPapel(ancho) : escala.salto} />
      </Rollo>
    </div>
  );
}

/* — Lo que se puede cambiar —————————————————————————————————————————————————— */

const POLITICAS = [
  { valor: 'superbucle', rotulo: 'Un bucle que las llama por turno' },
  { valor: 'cooperativa', rotulo: 'La más urgente, cuando la otra acabe' },
  { valor: 'expropiativa', rotulo: 'La más urgente, y se lo quita a la otra' },
] as const;

const accionesDe = ({ politica, tareas }: Estado): readonly Accion[] =>
  tareas.flatMap(({ estado }, tarea): readonly Accion[] => {
    if (estado === 'suspendida') return [{ tipo: 'reanudar', tarea }];
    const avisar: Accion = { tipo: 'avisar', tarea };
    return politica === 'superbucle' ? [avisar] : [avisar, { tipo: 'suspender', tarea }];
  });

export default registrarVista(mesaDelPlanificador, {
  Vista,
  viajes,
  acciones: accionesDe,
  ajustes: [
    {
      clase: 'elegir',
      id: 'politica',
      rotulo: 'A quién le toca',
      opciones: POLITICAS,
      leer: ({ politica }) => politica,
      poner: (configuracion, valor) => ({
        ...configuracion,
        politica: POLITICAS.find((politica) => politica.valor === valor)?.valor ?? configuracion.politica,
      }),
    },
    {
      clase: 'activar',
      id: 'turnos',
      rotulo: 'Las que son igual de urgentes se turnan en cada tic',
      disponible: ({ politica }) => politica === 'expropiativa',
      leer: ({ turnos }) => turnos,
      poner: (configuracion, turnos) => ({ ...configuracion, turnos }),
    },
    {
      clase: 'numero',
      id: 'tic',
      rotulo: 'Cada cuánto hay un tic',
      minimo: 1,
      maximo: 10,
      escribir: (ms) => `${ms} ms`,
      disponible: ({ politica }) => politica !== 'superbucle',
      leer: ({ tic }) => tic,
      poner: (configuracion, tic) => ({ ...configuracion, tic }),
    },
    {
      clase: 'texto',
      id: 'tareas',
      rotulo: 'Las tareas',
      ayuda: `Una por renglón, hasta ${COMO_MUCHO}: su nombre, los milisegundos que necesita y cada cuántos le toca, o «siempre», y su prioridad.`,
      renglones: COMO_MUCHO,
      leer: ({ tareas }) => escribirTareas(tareas),
      poner: (configuracion, escrito) => {
        const tareas = leerTareas(escrito);
        return 'error' in tareas ? tareas : { ...configuracion, tareas };
      },
    },
  ],
});
