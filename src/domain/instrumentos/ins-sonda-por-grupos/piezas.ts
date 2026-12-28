/** Las piezas del corro: los ocho grupos, la clave que está en marcha y lo que han mirado entre todas. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { GRUPOS, vaciasDe } from './corro.ts';
import type { Grupo } from './corro.ts';
import type { Estado } from './motor.ts';

export const deGrupo = (lugar: number): string => `grupo-${lugar}`;

const TODAS = [...Array.from({ length: GRUPOS }, (_, lugar) => deGrupo(lugar)), 'clave', 'miradas'];
export const piezas = (): readonly string[] => TODAS;

const FILA = new Intl.ListFormat('es');

function loQueHay(grupo: Grupo): string {
  const llenas = grupo.llenas + grupo.claves.length;
  const [vacias, { borradas }] = [vaciasDe(grupo), grupo];
  const partes = [
    `${llenas} llenas`,
    ...(borradas === 0 ? [] : [`${borradas} ${borradas === 1 ? 'borrada' : 'borradas'}`]),
    ...(vacias === 0 ? [] : [`${vacias} ${vacias === 1 ? 'vacía' : 'vacías'}`]),
  ];
  const suyas = grupo.claves.length === 0 ? '' : `, y dentro ${FILA.format(grupo.claves)}`;
  return `${FILA.format(partes)}${suyas}`;
}

function queImplica(grupo: Grupo): string {
  if (vaciasDe(grupo) > 0) {
    return 'Quedan casillas vacías. Una búsqueda que llegue aquí y no encuentre su clave se para, porque de haber llegado se habría quedado.';
  }
  return grupo.borradas > 0
    ? 'La borrada se puede volver a usar al meter. Al buscar no cuenta como vacía, porque cuando estaba ocupada otras claves pasaron de largo.'
    : 'Está lleno. Lo que no quepa se va a otro grupo, y una búsqueda que llegue aquí tiene que seguir.';
}

function examinarGrupo({ grupos, camino }: Estado, lugar: number): PiezaViva | null {
  const grupo = grupos[lugar];
  if (grupo === undefined) return null;
  const siguiente = camino[camino.indexOf(lugar) + 1];
  return {
    id: deGrupo(lugar),
    padre: null,
    nombre: `Grupo ${lugar}`,
    valor: loQueHay(grupo),
    explicacion: queImplica(grupo),
    partes: [],
    relaciones:
      !camino.includes(lugar) || siguiente === undefined
        ? []
        : [{ tipo: 'precede', hacia: deGrupo(siguiente), explicacion: 'De aquí se ha saltado a ese.' }],
  };
}

function examinarClave({ enCurso, camino, acabadas }: Estado): PiezaViva {
  const ultima = enCurso ?? acabadas.at(-1);
  const donde = enCurso === null ? acabadas.at(-1)?.donde : undefined;
  return {
    id: 'clave',
    padre: null,
    nombre: ultima === undefined ? 'La clave' : `La clave ${ultima.clave}`,
    valor: camino.length === 0 ? 'todavía ninguna' : `ha mirado ${FILA.format(camino.map(String))}`,
    explicacion:
      ultima === undefined
        ? 'Cada clave empieza en el grupo que dice su H1.'
        : enCurso !== null
          ? 'Todavía no ha acabado.'
          : donde === null || donde === undefined
            ? 'Se ha dejado de buscar.'
            : `Está en el grupo ${donde}.`,
    partes: [],
    relaciones: [],
  };
}

const examinarMiradas = ({ miradas, acabadas }: Estado): PiezaViva => ({
  id: 'miradas',
  padre: null,
  nombre: 'Lo que se ha mirado entre todas',
  valor: `${miradas} ${miradas === 1 ? 'grupo' : 'grupos'}`,
  explicacion: 'Mirar un grupo es traer sus dieciséis bytes de control y compararlos de una vez.',
  cifras: [{ nombre: 'Claves que han acabado', valor: String(acabadas.length), categoria: 'ilustracion' }],
  partes: [],
  relaciones: [],
});

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'clave') return examinarClave(estado);
  if (id === 'miradas') return examinarMiradas(estado);
  const [, lugar] = /^grupo-(\d)$/u.exec(id) ?? [];
  return lugar === undefined ? null : examinarGrupo(estado, Number(lugar));
}
