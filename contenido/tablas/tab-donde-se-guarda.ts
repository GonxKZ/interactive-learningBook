import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const MTE = '04-paper-2018-serebryany-mte-2018';
const CHERI = '04-paper-2019-watson-cheri-intro-2019';
const GUIA = '04-paper-2020-watson-cheri-c-2020';
const CORNUCOPIA = '04-paper-2020-filardo-cornucopia-2020';
const INFORME = '04-paper-2024-whitehouse-oncd-2024';
const DONDE = 'Dónde está el dato';
const CORTA = 'Qué error corta';
const PASA = 'Qué deja pasar';
const PIDE = 'Qué pide';

const visto = (cual: string, linea: string): Visto => ({ ejemplo: `defensas-de-memoria/${cual}`, linea });

const tabla: TablaExplicada = {
  id: 'tab-donde-se-guarda',
  filas: [
    {
      id: 'biblioteca',
      rotulo: 'Biblioteca que comprueba',
      causa: 'Es la misma biblioteca, compilada con una opción que hace mirar los índices.',
      relaciones: [
        {
          con: 'handle',
          explicacion:
            'Aquí el contenedor sabe cuánto mide. Allí la tabla sabe, además, si el objeto sigue siendo el mismo.',
        },
      ],
      celdas: [
        {
          columna: DONDE,
          causa: 'El vector ya lo tenía para sus propias cuentas, así que no ocupa nada más.',
        },
        {
          columna: CORTA,
          causa: 'El programa para antes de leer o escribir.',
          casos: [
            {
              cuando: 'No se enciende',
              pasa: 'Se lee la nota 4 de un vector que tiene tres.',
              visto: visto('con-limites', 'nota 4: 0'),
            },
          ],
        },
        {
          columna: PASA,
          causa: 'Un puntero o una referencia no preguntan al vector.',
          casos: [
            {
              cuando: 'El vector se ha mudado y se escribe por una referencia de antes',
              pasa: 'El 10 se escribe en memoria liberada y la nota no cambia.',
              visto: visto('con-limites', 'la primera nota es 7'),
            },
          ],
        },
        { columna: PIDE, causa: 'Una opción al compilar, y arreglar los índices malos que salgan.' },
      ],
    },
    {
      id: 'handle',
      rotulo: 'Handle con generación',
      causa:
        'Se reparten números en vez de direcciones, y para llegar al objeto hay que preguntar a la tabla.',
      relaciones: [
        {
          con: 'mte',
          explicacion:
            'Las dos comparan un número pequeño que cambia al borrar. El de aquí va en orden y el de allí, al azar.',
        },
      ],
      celdas: [
        {
          columna: DONDE,
          causa: 'La mitad del handle dice el lugar y la otra, cuántas veces se había vaciado.',
        },
        {
          columna: CORTA,
          causa:
            'Al borrar cambia el contador del lugar, y los handles repartidos se quedan con el de antes.',
          casos: [
            {
              cuando: 'Se busca a ana cuando su lugar es de bruno',
              pasa: 'La tabla contesta que no está.',
              visto: visto('vuelta-entera', 'el de ana, 00000000: no está'),
            },
          ],
        },
        {
          columna: PASA,
          causa: 'La búsqueda devuelve un puntero corriente, que se puede guardar.',
          casos: [
            {
              cuando: 'El contador de 16 bits da la vuelta y nadie jubila el lugar',
              pasa: 'El handle de ana lleva a otra persona.',
              visto: visto('vuelta-entera', 'el de ana, 00000000: carla'),
            },
          ],
        },
        {
          columna: PIDE,
          causa:
            'Que los objetos vivan en una tabla y nadie guarde sus direcciones. En un programa ya escrito es mucho cambio.',
        },
      ],
    },
    {
      id: 'mte',
      rotulo: 'MTE',
      causa: 'El procesador compara dos números de cuatro bits en cada acceso.',
      relaciones: [
        {
          con: 'cheri',
          explicacion:
            'Las dos necesitan una etiqueta por cada 16 bytes. Esta se compara con otra, y la de allí solo dice sí o no.',
        },
      ],
      citas: [{ recurso: MTE, lugar: 'págs. 3 y 4' }],
      celdas: [
        {
          columna: DONDE,
          causa:
            'Cabe en los bits de arriba porque la dirección no los usa. Por eso el puntero sigue midiendo ocho bytes.',
        },
        {
          columna: CORTA,
          causa: 'De 16 etiquetas, 15 no son la del puntero.',
          casos: [
            {
              cuando: '`malloc` evita la etiqueta que el bloque tenía antes',
              pasa: 'La primera reutilización se detecta siempre. De media sigue aguantando 16.',
              visto: visto(
                'cuantas-veces',
                'distinta de la que había: a la primera, 0.00 %; de media, 16.00 veces',
              ),
            },
          ],
        },
        {
          columna: PASA,
          causa: 'Un bloque que no llena su último grano deja detrás unos bytes con su misma etiqueta.',
          casos: [
            {
              cuando: 'La etiqueta se saca al azar entre todas',
              pasa: 'Una de cada dieciséis veces coincide ya en la primera reutilización.',
              visto: visto('cuantas-veces', 'cualquiera: a la primera, 6.30 %; de media, 16.00 veces'),
            },
          ],
        },
        {
          columna: PIDE,
          causa:
            'El programa puede quedarse como está. Basta con que `malloc` y `free` pongan las etiquetas.',
        },
      ],
    },
    {
      id: 'cheri',
      rotulo: 'CHERI',
      causa: 'El puntero pasa a ser una capacidad, que lleva sus límites y no se puede fabricar.',
      relaciones: [
        {
          con: 'cheri-revoca',
          explicacion: 'Sola no sabe si el bloque se ha liberado. La otra le añade eso.',
        },
      ],
      citas: [{ recurso: CHERI, lugar: 'págs. 8 y 9' }],
      celdas: [
        {
          columna: DONDE,
          causa:
            'Los límites ocupan los ocho bytes que se le añaden. Que sea de verdad lo dice un bit aparte.',
        },
        {
          columna: CORTA,
          causa:
            'La dirección se compara con los límites, y lo que se haya escrito encima de una capacidad la deja sin valor.',
          casos: [
            {
              cuando: 'Se cambia un byte de un puntero corriente',
              pasa: 'Lleva al saldo de otro.',
              visto: visto('puntero-pisado', 'saldo: 5000'),
            },
            {
              cuando: 'Se cambia un byte de una capacidad, en nuestro modelo',
              pasa: 'Ya no se puede usar.',
              visto: visto('capacidad', 'no: no es una capacidad'),
            },
          ],
        },
        {
          columna: PASA,
          causa: 'Los límites que pone `malloc` son los del bloque entero.',
          casos: [
            {
              cuando: 'Se pide al compilador que limite también cada miembro',
              pasa: 'Para eso hay una opción. No viene puesta porque algunos programas correctos dejan de funcionar.',
              visto: null,
            },
          ],
          citas: [{ recurso: GUIA, lugar: 'págs. 15 y 16, §4.3.3' }],
        },
        {
          columna: PIDE,
          causa:
            'Los punteros miden el doble, así que cambian de tamaño las `struct` y hay que compilarlo todo, también las bibliotecas.',
        },
      ],
    },
    {
      id: 'cheri-revoca',
      rotulo: 'CHERI con revocación',
      causa: 'Antes de volver a dar un bloque se buscan las capacidades que llevan a él y se anulan.',
      relaciones: [
        {
          con: 'handle',
          explicacion:
            'Allí basta con cambiar un contador, porque todos preguntan a la tabla. Aquí hay que ir a buscar cada copia.',
        },
      ],
      citas: [{ recurso: CORNUCOPIA, lugar: 'págs. 2 a 4' }],
      celdas: [
        { columna: DONDE, causa: 'Se encuentran porque su bit las distingue de los datos.' },
        {
          columna: CORTA,
          causa: 'No busca el error. Evita que haya un puntero viejo y un dueño nuevo a la vez.',
          casos: [
            {
              cuando: 'Se lee después de liberar y antes de revocar',
              pasa: 'Se lee lo que había. En el modelo, un 7.',
              visto: visto('capacidad', 'en el 96 hay un 7'),
            },
            {
              cuando:
                'Se revoca un bloque con dos copias de su capacidad en la memoria y otra en un registro',
              pasa: 'Se anulan las tres.',
              visto: visto('capacidad', 'anuladas: 3'),
            },
          ],
        },
        {
          columna: PASA,
          causa: 'Un entero no tiene bit, y el recorrido no puede saber si es una dirección.',
        },
        {
          columna: PIDE,
          causa: 'Lo liberado tarda en volver a usarse. En el prototipo podía llegar a un cuarto del montón.',
          citas: [{ recurso: CORNUCOPIA, lugar: 'pág. 8' }],
        },
      ],
    },
    {
      id: 'lenguaje',
      rotulo: 'Lenguaje seguro',
      causa: 'Las reglas del lenguaje no dejan escribir el error, o lo comprueban por ti.',
      relaciones: [
        {
          con: 'biblioteca',
          explicacion:
            'Un índice que no se conoce hasta ejecutar también se compara aquí. La diferencia es que no se puede olvidar.',
        },
      ],
      citas: [{ recurso: INFORME, lugar: 'págs. 7 y 8' }],
      celdas: [
        {
          columna: DONDE,
          causa:
            'El compilador sabe de cada variable a qué lleva y hasta cuándo vale, o hay un recolector que no libera lo que alguien usa.',
        },
        {
          columna: CORTA,
          causa:
            'Muchos programas malos no llegan a compilar, y no hay nada que comprobar al ejecutar los buenos.',
        },
        {
          columna: PASA,
          causa: 'En esas partes el lenguaje deja de vigilar, y suelen ser las que hablan con C.',
          casos: [
            {
              cuando: 'El fallo no es de memoria',
              pasa: 'El informe avisa de que esos riesgos siguen ahí.',
              visto: null,
            },
          ],
          citas: [{ recurso: INFORME, lugar: 'pág. 8' }],
        },
        {
          columna: PIDE,
          causa:
            'En algo nuevo no cuesta más que elegirlo. En lo que ya existe se puede ir por partes, empezando por las de más riesgo.',
          citas: [{ recurso: INFORME, lugar: 'pág. 8' }],
        },
      ],
    },
  ],
};

export default tabla;
