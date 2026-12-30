/** El descenso recursivo de L con la regla del capítulo. El motor es el analizador sintáctico del lenguaje. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motorDescensoRecursivo } from '#dominio/lenguaje-l/index.ts';
import type {
  Acabado,
  AccionDeGuion,
  EstadoDeGuion,
  SucesoDeLectura,
  VistaDeLectura,
} from '#dominio/lenguaje-l/index.ts';

/** `suelo.l`, el del capítulo. */
const SUELO = `estructura Particula { id: Ent, x: Num, y: Num, vx: Num, vy: Num }

# rebota contra el suelo y pierde un poco
regla suelo(p: Particula, dt: Num) -> Particula {
    si p.y < 0.0 y p.vy < 0.0 {
        devuelve p con { y: 0.0, vy: -0.9 * p.vy };
    }
    devuelve p;
}
`;

const lugarDe = (
  { vista: { nodos } }: EstadoDeGuion<VistaDeLectura, SucesoDeLectura>,
  cual: (nodo: VistaDeLectura['nodos'][number]) => boolean,
): number => nodos.findIndex(cual);

export const mesaDelDescenso: Mesa<
  { readonly fuente: string },
  EstadoDeGuion<VistaDeLectura, SucesoDeLectura>,
  AccionDeGuion,
  SucesoDeLectura | Acabado
> = {
  ficha: {
    id: 'ins-descenso-recursivo-de-l',
    titulo: 'Un programa que se mete en cajas',
    resumen:
      'El analizador sintáctico de L leyendo un programa, con las reglas que tiene abiertas y los nodos que va haciendo.',
    representa: [
      'Es el analizador de L. Cada regla abierta es una función suya que todavía no ha acabado, y cada caja, un nodo del árbol.',
      'Los nodos salen en el orden en que se hacen. Primero los de dentro y después el que los contiene.',
    ],
    omite: [
      'La tabla con la que se decide entre dos operadores. Está en el instrumento del método de Pratt.',
      'Las funciones que solo eligen a cuál llamar, como `sentencia`. Mientras deciden no abren ninguna regla.',
    ],
    fuentes: [{ recurso: '06-2021-nystrom-crafting-interpreters-06-parsing-expressions', lugar: '§6.2' }],
  },
  motor: motorDescensoRecursivo,
  escenarios: [
    {
      id: 'la-regla-suelo',
      titulo: 'La regla `suelo`, ficha a ficha',
      invitacion:
        'La estructura ya está leída. Mira cuántas reglas esperan cuando se llega a `p.y`, y en qué orden se cierran las cajas.',
      configuracion: { fuente: SUELO },
      // Entrar en el programa, entrar en la estructura y acabarla.
      preparacion: ['paso', 'paso', 'salir'],
      horizonte: 140,
      // Al empezar, dentro de la condición, lo más hondo que se llega y el final.
      fotogramas: [0, 41, 99, 131],
      prediccion: {
        pregunta: '¿Qué caja se cierra antes, la del `si` o la de `p.y < 0.0`?',
        opciones: ['La del `si`, que se empieza a leer antes', 'La de `p.y < 0.0`'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) =>
          lugarDe(estado, ({ clase }) => clase === 'si') < lugarDe(estado, ({ rotulo }) => rotulo === '<')
            ? 0
            : 1,
        explicacion: ([{ estado }]) => {
          const condicion = lugarDe(estado, ({ rotulo }) => rotulo === '<') + 1;
          const si = lugarDe(estado, ({ clase }) => clase === 'si') + 1;
          return `La comparación es el nodo número ${condicion} y el \`si\`, el ${si}. La función que lee el \`si\` empieza antes, pero no puede hacer su nodo hasta que tiene la condición y el bloque que van dentro.`;
        },
      },
    },
  ],
};

export default registrar(mesaDelDescenso);
