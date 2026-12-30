/** Lo que se cuenta de cada paso, en una o dos frases que se entienden sin mirar el dibujo. */
import { citarCodigo } from '#dominio/texto/marcado.ts';
import type { Efecto, Espera, Suceso } from './maquina.ts';
import { contar, decirFin } from './piezas.ts';

const ESPERAS: Readonly<Record<Espera['clase'], string>> = {
  hijos: 'Espera a que termine alguno de sus hijos.',
  datos: 'La tubería está vacía y todavía hay quien puede escribir en ella.',
  hueco: 'La tubería está llena y tiene que esperar a que alguien lea.',
};

const APERTURAS = {
  leer: 'para leerlo',
  crear: 'y el núcleo lo crea vacío',
  vaciar: 'y el núcleo borra lo que tenía',
};

function contarEfecto(llamada: string, efecto: Efecto): string {
  switch (efecto.tipo) {
    case 'pipe':
      return `llama a ${llamada}. El núcleo crea una tubería y le da sus dos extremos, el ${efecto.lectura} para leer y el ${efecto.escritura} para escribir.`;
    case 'fork':
      return `llama a ${llamada} y nace el proceso ${efecto.hijo}, que es otro bash con copias de los mismos descriptores.`;
    case 'close':
      return `llama a ${llamada} y suelta ese descriptor. ${
        efecto.ultimo === null
          ? 'Otros procesos conservan el suyo.'
          : `Era el último extremo de ${efecto.ultimo} de esa tubería.`
      }`;
    case 'dup2':
      return `llama a ${llamada}. Ahora su descriptor ${efecto.a} lleva al mismo sitio que el ${efecto.de}.`;
    case 'open':
      return `abre ${citarCodigo(efecto.archivo)} ${APERTURAS[efecto.como]}. Le toca el descriptor ${efecto.fd}, el más pequeño que tenía libre.`;
    case 'open-falla':
      return `intenta abrir ${citarCodigo(efecto.archivo)}, que no existe.`;
    case 'execvp':
      return `llama a ${llamada}. El mismo proceso, con el mismo número y los mismos descriptores, ejecuta ahora ${citarCodigo(efecto.programa)}.`;
    case 'execvp-falla':
      return `llama a ${llamada} y la llamada falla, porque no hay ningún programa ${citarCodigo(efecto.programa)}. Sigue siendo bash.`;
    case 'wait':
      return `llama a ${llamada} y recoge al ${efecto.hijo.pid} (${efecto.hijo.nombre}), que terminó ${decirFin(efecto.hijo.fin)}. El zombi desaparece.`;
    case 'readdir':
      return efecto.cuantos === 0
        ? `llama a ${llamada} y encuentra la carpeta vacía.`
        : `llama a ${llamada} y encuentra ${contar(efecto.cuantos, 'archivo', 'archivos')} en la carpeta.`;
    case 'read':
      return `llama a ${llamada} y recibe ${contar(efecto.cuantas, 'línea', 'líneas')}.`;
    case 'read-fin':
      return `llama a ${llamada} y recibe un cero, que quiere decir que no queda nada por leer${
        efecto.de === 'lectura' ? ' ni nadie que pueda escribir más' : ''
      }.`;
    case 'write':
      return `llama a ${llamada} y escribe ${contar(efecto.cuantas, 'línea', 'líneas')} en ${efecto.en}.${
        efecto.quedan === 0 ? '' : ` No caben más y se queda con ${efecto.quedan} por escribir.`
      }`;
    case 'write-rota':
      return `llama a ${llamada}, pero ya no queda nadie que lea de esa tubería. El núcleo le envía \`SIGPIPE\` y muere.`;
    case 'exit':
      return `llama a ${llamada}. Termina, se cierran sus descriptores y queda como zombi hasta que su padre lo recoja.`;
  }
}

export function narrarSuceso(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'llamada':
      return `El ${suceso.pid} (${suceso.nombre}) ${contarEfecto(citarCodigo(suceso.llamada), suceso.efecto)}`;
    case 'bloqueado':
      return `El ${suceso.pid} (${suceso.nombre}) no puede seguir. ${ESPERAS[suceso.espera.clase]}`;
    case 'muerto':
      return `El ${suceso.pid} (${suceso.nombre}) recibe \`SIGKILL\` y muere sin poder hacer nada. Queda como zombi hasta que bash lo recoja.`;
    case 'ya-ha-terminado':
      return `El ${suceso.pid} (${suceso.nombre}) ya ha terminado. Solo queda de él lo que su padre tiene que recoger.`;
    case 'en-el-indicador':
      return suceso.error === null
        ? 'El 100 (bash) ya ha acabado con esta línea y espera la siguiente.'
        : `El 100 (bash) no tiene nada que ejecutar. ${suceso.error}`;
    case 'es-el-interprete':
      return 'En este instrumento, el 100 (bash) no se puede matar, porque es quien recoge a los demás.';
    case 'no-existe':
      return `No hay ningún proceso ${suceso.pid}.`;
  }
}
