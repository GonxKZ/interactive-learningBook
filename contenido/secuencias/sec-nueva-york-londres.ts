import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const G2 = '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp';
const G4 = '16_lib_2013_grigorik_hpbn_04_transport_layer_security_tls';

/** Los tiempos son los de `cuenta.py primera`: 28 ms de ida, 1 ms de servidor y nada de ancho de banda. */
const secuencia: Secuencia = {
  id: 'sec-nueva-york-londres',
  titulo: 'Una página de 14 KB, desde el primer paquete hasta el último',
  unidadDeTiempo: 'ms',
  participantes: [
    {
      id: 'nueva-york',
      nombre: 'Navegador, en Nueva York',
      queEs: 'Quiere una página de un servidor con el que no ha hablado nunca.',
    },
    {
      id: 'londres',
      nombre: 'Servidor, en Londres',
      queEs: 'Tarda un milisegundo en preparar la página, y solo se pone cuando le llega la petición.',
    },
  ],
  intercambios: [
    {
      id: 'syn',
      de: 'nueva-york',
      a: 'londres',
      sale: 0,
      llega: 28,
      texto: 'SYN',
      explicacion: 'Pide abrir una conexión de TCP y dice desde qué número va a contar sus bytes.',
    },
    {
      id: 'syn-ack',
      de: 'londres',
      a: 'nueva-york',
      sale: 28,
      llega: 56,
      texto: 'SYN-ACK',
      explicacion: 'Lleva el número del servidor y confirma el del navegador.',
    },
    {
      id: 'saludo',
      de: 'nueva-york',
      a: 'londres',
      sale: 56,
      llega: 84,
      texto: 'ACK y saludo de TLS',
      explicacion:
        'El tercer paquete de TCP no se espera. Detrás va ya el primero de TLS, con los métodos de cifrado que conoce el navegador.',
    },
    {
      id: 'certificado',
      de: 'londres',
      a: 'nueva-york',
      sale: 84,
      llega: 112,
      texto: 'certificado',
      explicacion: 'El servidor elige un método, enseña quién es y manda su mitad de la clave.',
    },
    {
      id: 'clave',
      de: 'nueva-york',
      a: 'londres',
      sale: 112,
      llega: 140,
      texto: 'la otra mitad de la clave',
      explicacion:
        'El navegador ya puede cifrar. Con TLS 1.2 espera a que le confirmen que todo ha ido bien. Con False Start mandaría aquí la petición.',
    },
    {
      id: 'confirmado',
      de: 'londres',
      a: 'nueva-york',
      sale: 140,
      llega: 168,
      texto: 'de acuerdo',
      explicacion: 'Han pasado tres idas y vueltas y nadie ha pedido todavía la página.',
    },
    {
      id: 'peticion',
      de: 'nueva-york',
      a: 'londres',
      sale: 168,
      llega: 196,
      texto: 'la petición',
      explicacion: 'Es lo primero que le importa al usuario.',
    },
    {
      id: 'pagina',
      de: 'londres',
      a: 'nueva-york',
      sale: 197,
      llega: 225,
      texto: '10 segmentos',
      explicacion:
        'La página entera cabe en la primera ráfaga. Si midiera 15 KB, el resto esperaría otra ida y vuelta.',
    },
  ],
  actividades: [
    {
      id: 'espera-tcp',
      de: 'nueva-york',
      desde: 0,
      hasta: 56,
      texto: 'abrir TCP',
      explicacion: 'Una ida y vuelta. Se ahorra si la conexión ya estaba abierta.',
      espera: true,
    },
    {
      id: 'espera-tls',
      de: 'nueva-york',
      desde: 56,
      hasta: 168,
      texto: 'abrir TLS 1.2',
      explicacion: 'Dos idas y vueltas. Con TLS 1.3 es una, y la petición sale en el milisegundo 112.',
      espera: true,
    },
    {
      id: 'prepara',
      de: 'londres',
      desde: 196,
      hasta: 197,
      texto: '1 ms',
      explicacion: 'Todo lo que se puede ganar haciendo más rápido el programa del servidor está aquí.',
      espera: false,
    },
    {
      id: 'espera-pagina',
      de: 'nueva-york',
      desde: 168,
      hasta: 225,
      texto: 'pedir y recibir',
      explicacion: 'La única ida y vuelta que hace falta siempre.',
      espera: true,
    },
  ],
  citas: [
    { recurso: G2, lugar: '«Three-Way Handshake», figura 2-1' },
    { recurso: G4, lugar: '«TLS Handshake», figura 4-2' },
  ],
};

export default secuencia;
