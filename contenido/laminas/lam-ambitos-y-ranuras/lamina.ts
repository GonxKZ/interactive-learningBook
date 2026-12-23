import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const NYSTROM: Cita = {
  recurso: '06-2021-nystrom-crafting-interpreters-11-resolving-and-binding',
  lugar: '§11.1',
};
const CS143: Cita = {
  recurso: '06-2012-stanford-cs143-18-semantic-analysis',
  lugar: 'pág. 12 y 13',
};

const fuera: readonly Pieza[] = [
  {
    id: 'de-l',
    padre: null,
    nombre: 'Lo que ya trae L',
    categoria: 'implementacion',
    queEs: '`escribe`, `texto` y las demás funciones que no hay que declarar.',
    porQue: 'Es donde se mira al final, cuando un nombre no está en ningún ámbito del programa.',
    sinElla: '`escribe(frase)` sería un nombre sin declarar.',
  },
  {
    id: 'programa',
    padre: null,
    nombre: 'El ámbito del programa',
    ingles: 'global scope',
    categoria: 'implementacion',
    termino: 'ambito',
    queEs: 'La caja de fuera. En ella se declaran las funciones con nombre.',
    porQue: 'Lo que se declara aquí se ve desde todo lo que viene detrás.',
    sinElla: '`principal` no podría llamar a `contador`.',
    detalle: ['Cada nombre se apunta al acabar su función. Por eso ninguna se ve a sí misma.'],
    cita: CS143,
  },
];

const deContador: readonly Pieza[] = [
  {
    id: 'contador',
    padre: 'programa',
    nombre: 'El ámbito de `contador`',
    categoria: 'implementacion',
    queEs: 'De la línea 1 a la 7, con un parámetro y una variable.',
    porQue: 'Lo que hay dentro no se ve desde `principal`.',
    detalle: ['Necesita dos ranuras.'],
  },
  {
    id: 'nombre',
    padre: 'contador',
    nombre: 'La declaración de `nombre`',
    categoria: 'implementacion',
    queEs: 'Un parámetro. Le toca la ranura 0, y está capturado.',
    porQue: 'Los parámetros se numeran antes que nada, en el orden en que están escritos.',
    sinElla: 'La función de dentro no sabría qué texto poner delante de la cuenta.',
  },
  {
    id: 'n-de-contador',
    padre: 'contador',
    nombre: 'La `n` de la línea 2',
    categoria: 'implementacion',
    termino: 'variable-libre',
    queEs: 'Una variable. Le toca la ranura 1, y está capturada.',
    porQue: 'La usa la función de la línea 3, que sigue existiendo cuando `contador` ha terminado.',
    sinElla: 'No habría dónde guardar cuántas veces se ha llamado.',
    detalle: ['Como está capturada, su valor no puede perderse con las demás ranuras de `contador`.'],
  },
  {
    id: 'la-de-dentro',
    padre: 'contador',
    nombre: 'El ámbito de la función sin nombre',
    categoria: 'implementacion',
    termino: 'clausura',
    queEs: 'De la línea 3 a la 6. No declara nada, así que no tiene ninguna ranura.',
    porQue: 'Desde aquí se ven los ámbitos que la rodean en el texto, aunque se la llame desde otro sitio.',
    detalle: ['Se crea con dos variables que no son suyas, `n` y `nombre`.'],
  },
  {
    id: 'usos-de-n',
    padre: 'la-de-dentro',
    nombre: 'Los usos de `n` en las líneas 4 y 5',
    categoria: 'implementacion',
    queEs: 'Tres, porque en `n = n + 1` hay dos, el que escribe y el que lee.',
    porQue: 'No están en su ámbito. Se encuentran al mirar en el siguiente, el de `contador`.',
    cita: NYSTROM,
  },
  {
    id: 'uso-de-nombre',
    padre: 'la-de-dentro',
    nombre: 'El uso de `nombre` en la línea 5',
    categoria: 'implementacion',
    queEs: 'Un texto que esta función lee y no cambia.',
    porQue: 'También está un ámbito más afuera, y por eso se captura.',
  },
];

const dePrincipal: readonly Pieza[] = [
  {
    id: 'principal',
    padre: 'programa',
    nombre: 'El ámbito de `principal`',
    categoria: 'implementacion',
    queEs: 'De la línea 8 a la 16. Tiene otro dentro, el del `para`.',
    porQue: 'Las ranuras se cuentan por función, y las de aquí empiezan otra vez en la 0.',
    detalle: [
      'Con cinco ranuras le basta, aunque en total use seis, porque hay una que se aprovecha dos veces.',
    ],
  },
  {
    id: 'portada',
    padre: 'principal',
    nombre: 'La declaración de `portada`',
    categoria: 'implementacion',
    queEs: 'La función que ha devuelto `contador`. Va en la ranura 0.',
    porQue: 'Se guarda para poder llamarla en cada vuelta.',
    sinElla: 'Cada vuelta crearía un contador nuevo, y la cuenta no pasaría de 1.',
  },
  {
    id: 'para',
    padre: 'principal',
    nombre: 'El ámbito del `para`',
    categoria: 'implementacion',
    queEs: 'De la línea 10 a la 13. Ocupa cuatro ranuras, de la 1 a la 4.',
    porQue: 'Al cerrarse, las cuatro quedan libres.',
  },
  {
    id: 'ocultas',
    padre: 'para',
    nombre: 'Dos ranuras sin nombre',
    categoria: 'implementacion',
    queEs: 'La 1 y la 2. En ellas se guarda por dónde va la cuenta y dónde acaba.',
    porQue: 'El final se calcula una vez, antes de la primera vuelta, y hay que tenerlo en algún sitio.',
    sinElla: 'Habría que volver a calcular el final en cada vuelta.',
    detalle: ['No tienen nombre, así que ningún uso puede llegar a ellas.'],
  },
  {
    id: 'i',
    padre: 'para',
    nombre: 'La declaración de `i`',
    categoria: 'implementacion',
    queEs: 'La variable del `para`. Va en la ranura 3.',
    porQue: 'En este programa nadie la lee. La gramática pide que esté.',
  },
  {
    id: 'frase',
    padre: 'para',
    nombre: 'La declaración de `frase`',
    categoria: 'implementacion',
    queEs: 'Lo que ha devuelto `portada()` en esta vuelta. Va en la ranura 4.',
    porQue: 'Se declara dentro del bucle, y fuera de él no existe.',
    sinElla: 'La línea 12 no tendría qué escribir.',
  },
  {
    id: 'n-de-principal',
    padre: 'principal',
    nombre: 'La `n` de la línea 14',
    categoria: 'implementacion',
    queEs: 'Otra variable que se llama igual. Va en la ranura 1, y no está capturada.',
    porQue: 'La ranura 1 era de las ocultas del `para`, que ya ha terminado.',
    sinElla: 'La línea 15 sería un error. La `n` de `contador` no se ve desde aquí.',
  },
  {
    id: 'uso-de-n',
    padre: 'principal',
    nombre: 'El uso de `n` en la línea 15',
    categoria: 'implementacion',
    queEs: 'Lee la que se acaba de declarar.',
    porQue: 'Está en el primer ámbito en el que se mira.',
  },
];

const lamina: Lamina = {
  id: 'lam-ambitos-y-ranuras',
  titulo: 'Los ámbitos de dos funciones, uno dentro de otro',
  pregunta: '¿Con qué declaración va cada uso, y en qué ranura está?',
  omite: [
    'De lo que ya trae L solo están `escribe` y `texto`, que son las que se usan.',
    'Los usos de `contador`, `portada` y `frase` van dentro de la pieza de su declaración.',
    'Las cajas son trozos del texto del programa. No dicen nada de cuánto dura cada variable al ejecutarlo.',
  ],
  fuentes: [NYSTROM, CS143],
  piezas: [...fuera, ...deContador, ...dePrincipal],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'usos-de-n',
      hacia: 'n-de-contador',
      explicacion: 'Un ámbito más afuera, en la línea 2.',
    },
    {
      tipo: 'apunta',
      desde: 'uso-de-nombre',
      hacia: 'nombre',
      explicacion: 'Un ámbito más afuera, en la línea 1.',
    },
    {
      tipo: 'apunta',
      desde: 'uso-de-n',
      hacia: 'n-de-principal',
      explicacion: 'En el mismo ámbito, una línea más arriba.',
    },
    {
      tipo: 'necesita',
      desde: 'la-de-dentro',
      hacia: 'n-de-contador',
      explicacion: 'La captura. Tiene que poder leerla y cambiarla después de que `contador` termine.',
    },
    {
      tipo: 'necesita',
      desde: 'la-de-dentro',
      hacia: 'nombre',
      explicacion: 'La captura, para leerla.',
    },
    {
      tipo: 'necesita',
      desde: 'la-de-dentro',
      hacia: 'de-l',
      explicacion: 'Usa `texto`, que no está en ningún ámbito del programa.',
    },
    {
      tipo: 'necesita',
      desde: 'para',
      hacia: 'portada',
      explicacion:
        'La línea 11 la llama. Está un ámbito más afuera, en la misma función, así que no hay captura.',
    },
    {
      tipo: 'necesita',
      desde: 'para',
      hacia: 'frase',
      explicacion: 'La línea 12 la escribe.',
    },
    {
      tipo: 'necesita',
      desde: 'principal',
      hacia: 'programa',
      explicacion: 'De ahí sale `contador`, el de la línea 9.',
    },
    {
      tipo: 'precede',
      desde: 'ocultas',
      hacia: 'n-de-principal',
      explicacion: 'Usaron antes la misma ranura, la 1.',
    },
    {
      tipo: 'precede',
      desde: 'i',
      hacia: 'frase',
      explicacion: 'Se declara antes y le toca el número anterior.',
    },
  ],
  recorridos: [
    {
      id: 'buscar-la-n-de-dentro',
      titulo: 'Buscar la n de la línea 4',
      pasos: [
        { pieza: 'usos-de-n', texto: 'En la línea 4 hay una `n`.' },
        { pieza: 'la-de-dentro', texto: 'En este ámbito no se ha declarado nada. Hay que salir.' },
        {
          pieza: 'n-de-contador',
          texto: 'En el de `contador` hay una. Es de otra función, así que se marca como capturada.',
        },
      ],
    },
    {
      id: 'numerar-principal',
      titulo: 'Repartir las ranuras de principal',
      pasos: [
        { pieza: 'portada', texto: 'La primera es la 0.' },
        { pieza: 'ocultas', texto: 'Al llegar al `para` hacen falta dos que no se ven, la 1 y la 2.' },
        { pieza: 'i', texto: 'Después la 3.' },
        { pieza: 'frase', texto: 'Y la 4. Es la más alta, y por eso `principal` necesita cinco.' },
        { pieza: 'para', texto: 'Se cierra el bucle. De la 1 a la 4 vuelven a estar libres.' },
        { pieza: 'n-de-principal', texto: 'La siguiente es otra vez la 1.' },
      ],
    },
  ],
};

export default lamina;
