import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const TABLA = { recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'pág. 13, tabla II' } as const;
const SOK = (lugar: string) => ({ recurso: TABLA.recurso, lugar });
const FRENA = 'Cuánto frena, de media y como mucho';
const USABA = '¿Se usaba?';
const RODEA = 'Por dónde se rodea';

const tabla: TablaExplicada = {
  id: 'tab-coste-y-despliegue',
  filas: [
    {
      id: 'sin-ejecutar',
      rotulo: 'Páginas que no se ejecutan',
      causa: 'A cada página se le quita el permiso de escribir o el de ejecutar.',
      relaciones: [
        {
          con: 'bibliotecas',
          explicacion: 'Desde que no se puede traer código, lo que hay que esconder es el que ya está.',
        },
      ],
      citas: [TABLA],
      celdas: [
        {
          columna: FRENA,
          causa: 'El procesador ya miraba los permisos de la página en cada acceso. Es un permiso más.',
        },
        {
          columna: USABA,
          causa: 'No cuesta nada y casi ningún programa la nota.',
          casos: [
            {
              cuando: 'El programa fabrica código mientras funciona, como un navegador',
              pasa: 'Es el único reparo que le ponen. Tiene que escribir la página y después cambiarle el permiso.',
              visto: null,
            },
          ],
          citas: [TABLA],
        },
        {
          columna: RODEA,
          causa: 'La biblioteca de C se puede ejecutar y está en todos los programas.',
          casos: [
            {
              cuando: 'Se buscan trozos que acaben en `ret`',
              pasa: 'Basta con el byte `c3`. En la biblioteca de C hay miles, y algunos están dentro de otras instrucciones.',
              visto: {
                ejemplo: 'dificultar-el-ataque/trozos',
                linea: '1669529 bytes de código, y 8930 valen c3',
              },
            },
          ],
          citas: [SOK('págs. 5 y 6')],
        },
      ],
    },
    {
      id: 'bibliotecas',
      rotulo: 'Bibliotecas al azar',
      causa:
        'Las bibliotecas se cargan en un sitio distinto cada vez. El programa principal se quedaba entonces en el suyo.',
      relaciones: [
        {
          con: 'todo-al-azar',
          explicacion:
            'Lo que queda quieto se puede usar. Con el programa principal en su sitio bastan sus propios trozos.',
        },
      ],
      citas: [SOK('pág. 8, §V.A')],
      celdas: [
        {
          columna: FRENA,
          causa:
            'Las bibliotecas ya se compilaban para funcionar en cualquier dirección, así que no hay que añadir nada.',
        },
        {
          columna: USABA,
          causa: 'Era lo que traía puesto la mayoría de las distribuciones de Linux.',
          citas: [SOK('págs. 8 y 13')],
        },
        {
          columna: RODEA,
          causa: 'La biblioteca se mueve entera, y de una dirección salen todas las demás.',
          casos: [
            {
              cuando: 'Se mira tres veces a qué distancia quedan `puts` y `exit`',
              pasa: 'Cada vez están en otro sitio, y la distancia no cambia.',
              visto: {
                ejemplo: 'dificultar-el-ataque/una-basta',
                linea: 'puts en ‹A›, exit en ‹B›, a 287456 bytes',
              },
            },
          ],
          citas: [SOK('págs. 6 y 8')],
        },
      ],
    },
    {
      id: 'canario',
      rotulo: 'Canario',
      causa: 'Un número secreto entre los arrays de la función y la dirección de vuelta.',
      relaciones: [
        {
          con: 'sombra',
          explicacion:
            'Las dos guardan la dirección de vuelta. Esta se fía de un secreto y la otra, de una copia.',
        },
      ],
      citas: [SOK('pág. 12, §VIII.B')],
      celdas: [
        {
          columna: FRENA,
          causa:
            'Son unas pocas instrucciones al entrar y al salir. Lo nota quien llama mucho a funciones muy cortas.',
        },
        {
          columna: USABA,
          causa:
            'Además de barato, funciona con las bibliotecas de siempre, porque cada función lleva el suyo y no necesita que las demás lo tengan.',
        },
        {
          columna: RODEA,
          causa: 'Solo nota lo que le pasa por encima.',
          casos: [
            {
              cuando: 'Se escribe en el puesto 6, justo detrás del canario',
              pasa: 'La función termina como si nada.',
              visto: { ejemplo: 'dificultar-el-ataque/por-puestos', linea: 'casillas[6] = 1   vuelve' },
            },
          ],
        },
      ],
    },
    {
      id: 'todo-al-azar',
      rotulo: 'Todo al azar, en 32 bits',
      causa: 'También se mueve el programa principal. Para eso hay que compilarlo como las bibliotecas.',
      relaciones: [
        {
          con: 'sin-ejecutar',
          explicacion: 'Sin aquella no serviría de mucho, porque bastaría con saltar a los datos propios.',
        },
      ],
      citas: [SOK('págs. 8 y 13')],
      celdas: [
        {
          columna: FRENA,
          causa:
            'Un x86 de 32 bits tiene pocos registros, y aquí uno se gasta en recordar dónde ha quedado el programa.',
        },
        {
          columna: USABA,
          causa: 'La ponen de ejemplo de que con un 10 % ya no se despliega algo.',
          casos: [
            {
              cuando: 'Se mira hoy en un Linux de 64 bits',
              pasa: 'Viene puesta. En este portátil también cambian de sitio las variables globales.',
              visto: { ejemplo: 'dificultar-el-ataque/bits', linea: 'global  00003ffffffff000  34 bits' },
            },
          ],
          citas: [TABLA],
        },
        {
          columna: RODEA,
          causa: 'Moverlo todo quita los puntos fijos. No evita que un error enseñe una dirección.',
        },
      ],
    },
    {
      id: 'sombra',
      rotulo: 'Pila sombra',
      causa: 'Una segunda pila con una copia de cada dirección de vuelta.',
      relaciones: [
        {
          con: 'cfi',
          explicacion:
            'Se completan. Esta sabe a dónde tiene que volver cada función, y la otra vigila las llamadas.',
        },
      ],
      citas: [SOK('pág. 12, §VIII.B')],
      celdas: [
        {
          columna: FRENA,
          causa:
            'Cada llamada guarda dos veces y cada vuelta compara. La cifra es de una que no protegía la copia.',
          casos: [
            {
              cuando: 'La copia se protege cambiando el permiso de su página cada vez',
              pasa: 'El programa va diez veces más lento.',
              visto: null,
            },
          ],
          citas: [SOK('pág. 12, §VIII.B')],
        },
        {
          columna: USABA,
          causa:
            'Los programas con excepciones deshacen varias llamadas de golpe, y las dos pilas dejan de ir a la par.',
        },
        {
          columna: RODEA,
          causa: 'Solo mira las vueltas.',
          casos: [
            {
              cuando: 'Se cambia el puntero que usa un botón',
              pasa: 'La función que se ejecuta es otra, y todas las vueltas están bien.',
              visto: { ejemplo: 'dificultar-el-ataque/destinos', linea: 'abro todas las puertas' },
            },
          ],
        },
      ],
    },
    {
      id: 'cfi',
      rotulo: 'CFI, la primera que se publicó',
      causa:
        'Antes de cada salto indirecto comprueba que el destino lleve una marca. La publicaron Abadi y otros.',
      relaciones: [
        {
          con: 'sin-ejecutar',
          explicacion:
            'La necesita. Si se pudieran ejecutar los datos, se podría fabricar un destino con su marca.',
        },
      ],
      citas: [SOK('págs. 12 y 13')],
      celdas: [
        {
          columna: FRENA,
          causa: 'También comprueba las vueltas, que son muchas más que las llamadas por puntero.',
          casos: [
            {
              cuando: 'Se le añade una pila sombra para las vueltas',
              pasa: 'Sube al 21 % de media y al 56 % como mucho.',
              visto: null,
            },
          ],
          citas: [TABLA],
        },
        {
          columna: USABA,
          causa:
            'No funcionaba con bibliotecas que no llevaran sus marcas, y casi todos los programas usan alguna ajena.',
        },
        {
          columna: RODEA,
          causa:
            'Una función puede volver a cualquiera de los sitios desde los que se la llama, y a la CFI le valen todos.',
          casos: [
            {
              cuando: 'El destino malo es del mismo tipo que los buenos',
              pasa: 'La de Clang, que es más fina que aquella, también lo deja pasar.',
              visto: { ejemplo: 'dificultar-el-ataque/destinos', linea: 'cierro la puerta 21' },
            },
          ],
        },
      ],
    },
    {
      id: 'cada-acceso',
      rotulo: 'Comprobar cada acceso a memoria',
      causa:
        'Es SoftBound con CETS. Apunta los límites de cada puntero y si su bloque sigue vivo, y lo mira antes de usarlo.',
      relaciones: [
        {
          con: 'canario',
          explicacion: 'Haría innecesarias todas las demás, porque el error no llegaría a escribir nada.',
        },
      ],
      citas: [SOK('págs. 9 y 13')],
      celdas: [
        {
          columna: FRENA,
          causa:
            'Los programas usan la memoria todo el rato, y antes de cada uso hay que buscar los límites y compararlos.',
          casos: [
            {
              cuando: 'Solo se comprueban los límites y no el tiempo',
              pasa: 'Baja al 67 % de media y al 150 % como mucho.',
              visto: null,
            },
          ],
          citas: [TABLA],
        },
        {
          columna: USABA,
          causa:
            'Cuesta más de once veces lo que suele aceptarse, y además hay que volver a compilar las bibliotecas.',
        },
        {
          columna: RODEA,
          causa: 'La tabla II deja su casilla con una raya. Es la única que lo consigue.',
        },
      ],
    },
  ],
};

export default tabla;
