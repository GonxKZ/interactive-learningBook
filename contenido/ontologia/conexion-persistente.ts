import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conexion-persistente',
  nombre: 'conexión persistente',
  ingles: 'persistent connection',
  variantes: ['persistent connection', 'keep-alive', 'HTTP keepalive'],
  necesidad:
    'Abrir una conexión cuesta varias idas y vueltas. Una página pide decenas de cosas al mismo servidor, y pagar la apertura en cada una multiplica la espera.',
  definicion:
    'Conexión que sigue abierta cuando termina una respuesta de HTTP, para que la petición siguiente salga por ella sin volver a saludar.',
  frontera:
    'No permite pedir varias cosas a la vez. Cualquiera de los dos lados puede cerrarla cuando lleva un rato callada, y el cliente se entera al ir a usarla.',
  falsosAmigos: [
    {
      palabra: 'keepalive',
      idioma: 'en',
      aclaracion:
        'TCP tiene otra cosa con el mismo nombre, unos paquetes vacíos que comprueban de vez en cuando si el otro lado sigue vivo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con libcurl basta con volver a usar el mismo manejador. Crear uno nuevo para cada petición abre otra conexión.',
      codigo: 'curl_easy_perform(h);  // y otra vez, con el mismo h',
    },
    cpp: { como: 'Igual que en C.' },
    java: { como: '`HttpClient` guarda las conexiones abiertas. Hay que crear uno y usarlo para todo.' },
    python: {
      como: 'Con `http.client.HTTPConnection`, haciendo varias peticiones con el mismo objeto. `urllib.request.urlopen` abre una cada vez.',
      codigo: "c = http.client.HTTPConnection('a'); c.request('GET', '/1'); c.getresponse().read()",
    },
    rust: {
      noExiste:
        'La biblioteca estándar no trae HTTP. Las crates que lo hacen guardan las conexiones en el cliente.',
    },
    cuda: { noExiste: 'CUDA no tiene llamadas de red.' },
  },
  vecinos: [
    {
      termino: 'tiempo-de-ida-y-vuelta',
      vinculo: 'presupone',
      explicacion: 'Es lo que se ahorra, al menos uno por cada petición después de la primera.',
    },
    {
      termino: 'peticiones-en-tuberia',
      vinculo: 'se-distingue-de',
      explicacion:
        'La conexión persistente espera cada respuesta antes de pedir otra cosa. En tubería no se espera.',
    },
  ],
  citas: [
    { recurso: 'fielding-2022-rfc9112-http11', lugar: '§9.3' },
    { recurso: '16_lib_2013_grigorik_hpbn_11_http1x', lugar: '«Benefits of Keepalive Connections»' },
  ],
});
