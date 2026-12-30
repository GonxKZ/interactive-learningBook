import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-tls',
  nombre: 'registro de TLS',
  ingles: 'TLS record',
  variantes: ['registros de TLS', 'TLS record'],
  necesidad:
    'TCP entrega una fila de bytes sin separaciones, y para comprobar que nadie ha tocado los datos hay que saber qué trozo cubre cada comprobación.',
  definicion:
    'Trozo en el que TLS parte lo que se envía. Lleva una cabecera de 5 bytes, hasta 16 384 bytes de datos cifrados y una marca que solo puede calcular quien tenga la clave.',
  frontera:
    'No tiene por qué coincidir con un segmento ni con lo que escribió el programa. En un segmento pueden ir varios registros, y uno grande ocupa varios segmentos.',
  falsosAmigos: [
    {
      palabra: 'record',
      idioma: 'en',
      aclaracion:
        'En una base de datos un *record* es una fila de la tabla. Aquí es un sobre con datos cifrados.',
    },
    {
      palabra: 'registro',
      idioma: 'es',
      aclaracion: 'En un procesador, un registro guarda un número. No tienen nada que ver.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo forma la biblioteca. En OpenSSL se limita su tamaño con una llamada.',
      codigo: 'SSL_set_max_send_fragment(ssl, 1400);',
    },
    cpp: { como: 'Igual que en C, con la misma biblioteca.' },
    java: { como: 'Lo forma `SSLEngine`. `SSLParameters.setMaximumPacketSize` limita lo que mide cada uno.' },
    python: {
      noExiste:
        'El módulo `ssl` no deja elegir el tamaño. Se consigue escribiendo pocos bytes en cada llamada.',
    },
    rust: { como: 'En la crate `rustls`, con el campo `max_fragment_size` de la configuración.' },
    cuda: { noExiste: 'CUDA no tiene llamadas de red.' },
  },
  vecinos: [
    {
      termino: 'bloqueo-en-cabeza-de-linea',
      vinculo: 'se-distingue-de',
      explicacion:
        'El registro lo provoca cuando es grande, porque no se puede leer nada hasta tenerlo entero.',
    },
    {
      termino: 'datagrama',
      vinculo: 'se-distingue-de',
      explicacion: 'El datagrama viaja solo. Los registros van uno detrás de otro por una conexión.',
    },
  ],
  citas: [
    { recurso: 'rescorla-2018-rfc8446-tls13', lugar: '§5.1 y §5.2' },
    { recurso: '16_lib_2013_grigorik_hpbn_04_transport_layer_security_tls', lugar: '«TLS Record Protocol»' },
  ],
});
