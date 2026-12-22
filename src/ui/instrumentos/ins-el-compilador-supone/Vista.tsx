import { mesaDelCompilador } from '#dominio/instrumentos/ins-el-compilador-supone/instrumento.ts';
import { segundaSentencia } from '#dominio/instrumentos/ins-el-compilador-supone/motor.ts';
import type { Forma, Opcion } from '#dominio/instrumentos/ins-el-compilador-supone/reglas.ts';
import { EN_C, TIPOS } from '#dominio/instrumentos/ins-tipo-efectivo/tipos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelCompilador>;

const FORMAS: readonly { readonly valor: Forma; readonly rotulo: string }[] = [
  { valor: 'asignar', rotulo: 'Con una asignación' },
  { valor: 'copiar', rotulo: 'Con memcpy' },
];
const OPCIONES: readonly { readonly valor: Opcion; readonly rotulo: string }[] = [
  { valor: 'sin-optimizar', rotulo: '-O0' },
  { valor: 'o2', rotulo: '-O2' },
  { valor: 'o2-sin-regla', rotulo: '-O2 -fno-strict-aliasing' },
];

/** El tipo del segundo puntero, declarado como en C: `int **b` y no `int * *b`. */
const parametro = (tipo: string): string => (tipo.endsWith('*') ? `${tipo}*b` : `${tipo} *b`);

function Fuente({ estado: { programa, linea }, pieza }: Props) {
  const marcas = (lugar: number) => ({
    'data-hecha': linea > lugar ? '' : undefined,
    'data-ahora': linea === lugar ? '' : undefined,
  });
  return (
    <div className="supone-columna">
      <div className="supone-rotulo">Lo que está escrito</div>
      <code className="supone-linea">{`int f(int *a, ${parametro(EN_C[programa.tipo])}) {`}</code>
      <code className="supone-linea" data-dentro="" {...marcas(0)} {...pieza('primera')}>
        *a = 1;
      </code>
      <code className="supone-linea" data-dentro="" {...marcas(1)} {...pieza('segunda')}>
        {segundaSentencia(programa)}
      </code>
      <code className="supone-linea" data-dentro="" {...marcas(2)}>
        return *a;
      </code>
      <code className="supone-linea">{'}'}</code>
    </div>
  );
}

function Nota({ estado: { linea, sabe }, pieza }: Props) {
  return (
    <div className="supone-columna">
      <div className="supone-rotulo">Lo que el compilador recuerda</div>
      {linea === 0 ? (
        <div className="supone-papel" data-vacio="">
          nada todavía
        </div>
      ) : (
        <div className="supone-papel" data-tachado={sabe === null ? '' : undefined} {...pieza('nota')}>
          <s data-valor>
            <code>*a</code> vale 1
          </s>
          {sabe === null && <span>ya no se fía</span>}
        </div>
      )}
    </div>
  );
}

function Generado({ estado: { linea, lee }, pieza }: Props) {
  return (
    <div className="supone-columna">
      <div className="supone-rotulo">Lo que genera</div>
      {linea >= 1 && <div className="supone-orden">escribe 1 en la dirección de a</div>}
      {linea >= 2 && <div className="supone-orden">escribe 0 en la dirección de b</div>}
      {lee === true && (
        <div className="supone-orden" {...pieza('lectura')}>
          lee la dirección de a y devuelve lo que haya
        </div>
      )}
      {lee === false && (
        <div className="supone-orden" data-constante="" {...pieza('constante')}>
          devuelve 1
        </div>
      )}
    </div>
  );
}

function Ejecucion({ estado: { linea, x, devuelve }, pieza }: Props) {
  return (
    <div className="supone-ejecucion">
      <div className="supone-dato" {...pieza('x')}>
        en la memoria, x <b data-valor>{x}</b>
      </div>
      {linea === 4 && (
        <div className="supone-dato" data-distinto={devuelve === x ? undefined : ''} {...pieza('resultado')}>
          f devuelve <b data-valor>{devuelve}</b>
        </div>
      )}
    </div>
  );
}

function Vista(props: Props) {
  return (
    <div className="supone">
      <Fuente {...props} />
      <Nota {...props} />
      <Generado {...props} />
      <Ejecucion {...props} />
    </div>
  );
}

export default registrarVista(mesaDelCompilador, {
  Vista,
  ajustables: ['float', 'libre'],
  ajustes: [
    {
      // Con catorce tipos, una lista dejaría el dibujo fuera de la pantalla. La tira los recorre uno a uno.
      clase: 'numero',
      id: 'tipo',
      rotulo: 'Tipo del segundo puntero',
      ayuda:
        'struct caja lleva dentro un int, struct ajena lleva un float, y real_libre es un float con may_alias.',
      minimo: 0,
      maximo: TIPOS.length - 1,
      escribir: (lugar) => EN_C[TIPOS[lugar] ?? 'int'],
      leer: ({ tipo }) => TIPOS.indexOf(tipo),
      poner: (programa, lugar) => ({ ...programa, tipo: TIPOS[lugar] ?? programa.tipo }),
    },
    {
      clase: 'elegir',
      id: 'forma',
      rotulo: 'Cómo se escribe por él',
      opciones: FORMAS,
      leer: ({ forma }) => forma,
      poner: (programa, elegida) => ({
        ...programa,
        forma: FORMAS.find(({ valor }) => valor === elegida)?.valor ?? programa.forma,
      }),
    },
    {
      clase: 'elegir',
      id: 'opcion',
      rotulo: 'Opciones de compilación',
      opciones: OPCIONES,
      leer: ({ opcion }) => opcion,
      poner: (programa, elegida) => ({
        ...programa,
        opcion: OPCIONES.find(({ valor }) => valor === elegida)?.valor ?? programa.opcion,
      }),
    },
  ],
});
