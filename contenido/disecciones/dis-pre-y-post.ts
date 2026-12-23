import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp26 = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });
const p2900 = (lugar: string) => ({ recurso: '08-paper-2025-berne-p2900r14-contracts', lugar });

const texto = `int descontar(const int saldo, int gasto)
    pre(gasto >= 0)
    pre(gasto <= saldo)
    post(queda: queda <= saldo)
{
    int resto = saldo - gasto;
    contract_assert(resto >= 0);
    return resto;
}
`;

const diseccion: Diseccion = {
  id: 'dis-pre-y-post',
  titulo: 'Una función con su contrato escrito',
  pregunta: '¿Cuándo se mira cada condición, y a quién señala si es falsa?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una función que recibe un saldo y un gasto y da un entero. Quien la llame tiene que dar un gasto que no sea negativo ni pase del saldo. Ella promete que lo que queda no pasa del saldo que había.',
  tramos: {
    declaracion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 42 }],
    'declaracion/const': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 20 }],
    entrada: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 20 }],
    'entrada/palabra': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 8 }],
    'entrada/condicion': [{ linea: 2, columna: 9, lineaFinal: 2, columnaFinal: 19 }],
    segunda: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 24 }],
    salida: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 32 }],
    'salida/nombre': [{ linea: 4, columna: 10, lineaFinal: 4, columnaFinal: 15 }],
    'salida/condicion': [{ linea: 4, columna: 17, lineaFinal: 4, columnaFinal: 31 }],
    cuerpo: [{ linea: 5, columna: 1, lineaFinal: 9, columnaFinal: 2 }],
    'cuerpo/dentro': [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 32 }],
  },
  piezas: [
    {
      id: 'declaracion',
      padre: null,
      nombre: 'La declaración',
      categoria: 'norma',
      queEs: 'Lo de siempre: qué da y qué recibe.',
      porQue: 'El contrato va detrás de todo esto y delante del cuerpo, o del punto y coma si no hay cuerpo.',
      cita: p2900('§3.2.1'),
    },
    {
      id: 'declaracion/const',
      padre: 'declaracion',
      nombre: 'Un parámetro que no cambia',
      categoria: 'norma',
      queEs: 'Impide que la función cambie `saldo`.',
      porQue: 'Lo pide `post`, que lo usa al final. `gasto` no sale allí y no lo necesita.',
      sinElla: 'No compilaría, porque la función podría haber cambiado `saldo` antes de llegar a `post`.',
      cita: cpp26('§9.4.1, párr. 7'),
    },
    {
      id: 'entrada',
      padre: null,
      nombre: 'Una precondición',
      categoria: 'norma',
      queEs: 'Se mira al entrar, con los parámetros ya puestos.',
      porQue: 'Si es falsa, se ha equivocado quien ha llamado.',
      termino: 'asercion-de-contrato',
    },
    {
      id: 'entrada/palabra',
      padre: 'entrada',
      nombre: '`pre`',
      categoria: 'norma',
      queEs: 'Una palabra que solo es especial en este sitio.',
      porQue: 'En cualquier otro es un nombre corriente, y los programas que ya la usaban siguen compilando.',
      cita: p2900('§3.2.1'),
    },
    {
      id: 'entrada/condicion',
      padre: 'entrada',
      nombre: 'La condición',
      categoria: 'norma',
      queEs: 'Una expresión que da verdadero o falso.',
      porQue: 'Los nombres de fuera se ven como `const`, para que mirar no cambie nada.',
      cita: p2900('§3.4.2'),
    },
    {
      id: 'segunda',
      padre: null,
      nombre: 'Otra precondición',
      categoria: 'norma',
      queEs: 'Se mira después de la primera.',
      porQue: 'Separadas, el aviso dice cuál de las dos ha fallado. Con un `&&` se perdería.',
    },
    {
      id: 'salida',
      padre: null,
      nombre: 'Una postcondición',
      categoria: 'norma',
      queEs: 'Se mira al volver, si se vuelve con normalidad.',
      porQue: 'Si es falsa, se ha equivocado esta función.',
      termino: 'asercion-de-contrato',
      cita: cpp26('§9.4.1, párr. 1'),
    },
    {
      id: 'salida/nombre',
      padre: 'salida',
      nombre: 'Un nombre para el resultado',
      categoria: 'norma',
      queEs: 'Lo que devuelve la función, que no tenía nombre.',
      porQue: 'Se elige uno cualquiera, y solo vale dentro de esta condición.',
      sinElla: 'La condición no podría hablar de lo que se devuelve.',
      cita: cpp26('§9.4.2'),
    },
    {
      id: 'salida/condicion',
      padre: 'salida',
      nombre: 'Lo que promete',
      categoria: 'norma',
      queEs: 'Que gastar no aumenta el saldo.',
      porQue: 'Dice algo del resultado sin repetir la cuenta que hace el cuerpo.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'Lo que hace la función.',
      porQue: 'Puede dar por bueno lo que pide `pre`.',
    },
    {
      id: 'cuerpo/dentro',
      padre: 'cuerpo',
      nombre: '`contract_assert`',
      categoria: 'norma',
      queEs: 'Se mira al pasar por esta línea.',
      porQue:
        'Quien la escribe está seguro de que aquí es verdad. No sale en la declaración, porque a quien llama no le importa.',
      termino: 'asercion-de-contrato',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'entrada',
      hacia: 'segunda',
      explicacion: 'Se miran en el orden en que están escritas.',
    },
    {
      tipo: 'precede',
      desde: 'segunda',
      hacia: 'cuerpo',
      explicacion: 'El cuerpo empieza cuando se han mirado las dos.',
    },
    {
      tipo: 'precede',
      desde: 'cuerpo',
      hacia: 'salida',
      explicacion: 'Se mira con sus variables ya destruidas.',
    },
    {
      tipo: 'necesita',
      desde: 'salida/condicion',
      hacia: 'declaracion/const',
      explicacion: 'Usa `saldo` cuando la función ya ha acabado.',
    },
    { tipo: 'necesita', desde: 'salida/condicion', hacia: 'salida/nombre', explicacion: 'Habla de él.' },
    {
      tipo: 'controla',
      desde: 'entrada/palabra',
      hacia: 'entrada/condicion',
      explicacion: 'Dice cuándo se mira.',
    },
    {
      tipo: 'describe',
      desde: 'segunda',
      hacia: 'declaracion',
      explicacion: 'Relaciona sus dos parámetros.',
    },
    {
      tipo: 'protege',
      desde: 'segunda',
      hacia: 'cuerpo/dentro',
      explicacion: 'Si esta se cumple, la de dentro también.',
    },
  ],
  recorridos: [
    {
      id: 'bien',
      titulo: 'Con 100 y 30',
      pasos: [
        { pieza: 'entrada', texto: '30 no es negativo.' },
        { pieza: 'segunda', texto: 'Y no pasa de 100.' },
        { pieza: 'cuerpo/dentro', texto: 'El resto es 70.' },
        { pieza: 'salida', texto: '70 no pasa de 100, y se devuelve.' },
      ],
    },
    {
      id: 'mal',
      titulo: 'Con 100 y 300, avisando y siguiendo',
      pasos: [
        { pieza: 'entrada', texto: '300 no es negativo.' },
        { pieza: 'segunda', texto: 'Pasa de 100. Primer aviso, y se sigue.' },
        { pieza: 'cuerpo/dentro', texto: 'El resto es −200. Segundo aviso.' },
        { pieza: 'salida', texto: '−200 no pasa de 100. Esta se cumple, y se devuelve −200.' },
      ],
    },
  ],
  fuentes: [cpp26('§9.4'), p2900('§3.2')],
};

export default diseccion;
