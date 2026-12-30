/** Lo que va escrito detrás de cada lámina, ¿se lee antes que ella? De usar y tirar. */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir, SIN_BIBLIOTECA } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const LISTA = [
  {"capitulo": "v1/bytes-y-texto", "lamina": "lam-utf-8-byte-a-byte", "antes": "lcaminoquépuedesaberquienlolee", "despues": "eleurollevadoscerosdelan"},
  {"capitulo": "v1/dram", "lamina": "lam-celda-dram", "antes": "uáldelasdosnecesitaquelaayuden", "despues": "despuésdelempujónladesei"},
  {"capitulo": "v1/isa-y-microarquitectura", "lamina": "lam-isa-frente-a-microarquitectura", "antes": "registroscuálhahecholascuentas", "despues": "nolleganialdobleelsencil"},
  {"capitulo": "v1/isa-y-microarquitectura", "lamina": "lam-anatomia-de-una-instruccion", "antes": "teendóndeestabaescritacadacosa", "despues": "quedaun21porque100028son"},
  {"capitulo": "v1/lo-indecidible", "lamina": "lam-maquina-de-turing", "antes": "nunacintaenelsitiodelavariable", "despues": "fíjateenquelaprimeramáqu"},
  {"capitulo": "v1/mover-datos", "lamina": "lam-caminos-de-un-byte", "antes": "scaenquémomentotrabajaunnúcleo", "despues": "elnúcleohacopiadocadalín"},
  {"capitulo": "v1/prediccion-de-saltos", "lamina": "lam-predictor-de-saltos", "antes": "dequesaledelcontadordeprograma", "despues": "latablatieneuntamañoyunp"},
  {"capitulo": "v1/sin-sistema-operativo", "lamina": "lam-con-y-sin-sistema", "antes": "ántodeesotendríasqueescribirtú", "despues": "entuordenadornadalinuxel"},
  {"capitulo": "v2/defensas-de-memoria", "lamina": "lam-una-capacidad-cheri", "antes": "irporcasualidadestaesunsíounno", "despues": "haycheriensimuladoresenc"},
  {"capitulo": "v2/nucleo-y-privilegios", "lamina": "lam-modos-del-procesador-y-puertas-de-entrada", "antes": "enlaláminaybuscadóndehaquedado", "despues": "consyscallladirecciónseq"},
  {"capitulo": "v2/nucleo-y-privilegios", "lamina": "lam-donde-vive-cada-servicio", "antes": "cuestaatuprogramallegarhastaél", "despues": "enelmonolíticoloteníaeln"},
  {"capitulo": "v2/procesos", "lamina": "lam-anatomia-de-un-proceso", "antes": "egundofíjateenquésecopiayquéno", "despues": "enlasinstruccionesdelpro"},
  {"capitulo": "v2/reemplazo-de-paginas", "lamina": "lam-memoria-como-cache-de-paginas", "antes": "lrugenenabledquecontesta0x0007", "despues": "muchagentedicequelinuxus"},
  {"capitulo": "v2/sistemas-de-archivos", "lamina": "lam-capas-de-un-sistema-de-archivos", "antes": "osyoperacionesyvolveremosaesta", "despues": "elárbolquevesalhacerlses"},
  {"capitulo": "v3/abi-y-ffi", "lamina": "lam-api-frente-a-abi", "antes": "ndaybuscalagravedadapartirdel4", "despues": "deahísaleel180quees09cdo"},
  {"capitulo": "v3/compiladores-que-se-compilan", "lamina": "lam-diagramas-en-t", "antes": "scondicioneshafalladoencadauno", "despues": "elcompiladorquesecopiade"},
  {"capitulo": "v3/criterios-de-diseno-de-lenguajes", "lamina": "lam-criterios-que-chocan", "antes": "ibalasdosquéhanhechoenesostres", "despues": "enlostreselcompiladortie"},
  {"capitulo": "v3/lenguaje-e-implementacion", "lamina": "lam-del-texto-a-la-ejecucion", "antes": "aoquehayaquecambiardeordenador", "despues": "lascincocuentassondeverd"},
  {"capitulo": "v4/clases", "lamina": "lam-clase-por-dentro", "antes": "ollevaleunbyteencualquiersitio", "despues": "sondieciséisaunquelosmie"},
  {"capitulo": "v4/especializar-y-sobrecargar", "lamina": "lam-embudo-de-la-sobrecarga", "antes": "daunaantesdetocarlasenlalámina", "despues": "conenviarcartaseenvíaun3"},
  {"capitulo": "v4/historia-de-cpp", "lamina": "lam-como-trabaja-wg21", "antes": "emesaenmesahastaquesepuedeusar", "despues": "ladelaempresanollegatanl"},
  {"capitulo": "v4/nombres-dependientes", "lamina": "lam-donde-busca-el-compilador", "antes": "eneldibujoestácadaunaensusitio", "despues": "sehallamadoaladegeo"},
  {"capitulo": "v4/raii", "lamina": "lam-desenrollado-de-pila", "antes": "eadelprogramaymiraquiénsesalva", "despues": "losdossitiosvacíosseaban"},
  {"capitulo": "v4/semantica-de-valor", "lamina": "lam-copia-superficial-y-profunda", "antes": "eraciónyglibclareconoceyaborta", "despues": "conlaasignaciónpasalomis"},
  {"capitulo": "v4/traits-y-sfinae", "lamina": "lam-sfinae-poda-candidatas", "antes": "cribeenladeclaracióndeenvolver", "despues": "alcambiarlodesitiosevequ"},
  {"capitulo": "v5/evaluacion-perezosa", "lamina": "lam-reduccion-de-grafos", "antes": "odoantesdeentrarenlasfunciones", "despues": "conlasumacopiadahayquesu"},
  {"capitulo": "v5/inmutabilidad", "lamina": "lam-tres-inmutabilidades", "antes": "econcuálhabríaconservadoanasu7", "despues": "conelnombrefijolohabríap"},
  {"capitulo": "v5/inmutabilidad", "lamina": "lam-hamt", "antes": "paranhastaencontrarcadapalabra", "despues": "enlarama18nopuedehaberun"},
  {"capitulo": "v5/limites-del-recolector", "lamina": "lam-fuerza-de-las-referencias", "antes": "davíahastaqueelarchivosecierra", "despues": "tienenquepasarcuatrofalt"},
  {"capitulo": "v5/logica-flujos-y-actores", "lamina": "lam-variable-de-flujo-de-datos", "antes": "cuandobasetodavíanohadadosu200", "despues": "sinelcerrojopuedensalir3"},
  {"capitulo": "v5/nombres-en-python", "lamina": "lam-tres-modelos-de-variable", "antes": "probarenlaláminaenlaqdecadauno", "despues": "enchayquedeclararqcomoun"},
  {"capitulo": "v5/paradigmas", "lamina": "lam-mapa-de-conceptos-de-van-roy", "antes": "ocidadesvacambiandoderespuesta", "despues": "aclefaltanlasclausurasya"},
  {"capitulo": "v5/pyobject", "lamina": "lam-cabecera-pyobject", "antes": "runnombreybuscacuálcambiaenel5", "despues": "conqpcambiaunbyteelprime"},
  {"capitulo": "v5/recoleccion-concurrente", "lamina": "lam-invariante-tricolor", "antes": "yquiéntendríaquehaberhechoalgo", "despues": "elrecolectornopodíahacer"},
  {"capitulo": "v6/algoritmos-de-cadenas", "lamina": "lam-funcion-de-fallo", "antes": "nintentohaceavanzarelsiguiente", "despues": "lafuncióndefalloesesatab"},
  {"capitulo": "v6/arboles-equilibrados", "lamina": "lam-nodo-rojinegro", "antes": "scaenquébandejadeldeabajoestán", "despues": "delosnodosanchossalenlas"},
  {"capitulo": "v6/arboles-para-la-cache", "lamina": "lam-nodo-arbol-b-en-lineas", "antes": "yencuándosepuedepedircadalínea", "despues": "delnodoanchohanvenidotre"},
  {"capitulo": "v6/arrays-vectores-y-listas", "lamina": "lam-vector-y-lista-en-memoria", "antes": "torycuántasalsumarlosdelalista", "despues": "enelvectorsondosyenlalis"},
  {"capitulo": "v6/caminos-y-flujos", "lamina": "lam-red-residual", "antes": "síqueporéltambiénsepasaalrevés", "despues": "sellegaacanaladiqueydand"},
  {"capitulo": "v6/cerrojos", "lamina": "lam-cola-mcs", "antes": "ahayatresesperandootrescientos", "despues": "lodifícilestáenunlockent"},
  {"capitulo": "v6/colas-de-prioridad", "lamina": "lam-monticulo-en-array", "antes": "asíhastael3sinmirarlosalambres", "despues": "sellegaconunarestayunadi"},
  {"capitulo": "v6/consultas-de-intervalo", "lamina": "lam-fenwick-por-bits", "antes": "adavezsinoloponeenningunaparte", "despues": "paralostrecesonla13la12y"},
  {"capitulo": "v6/grafos", "lamina": "lam-grafo-en-csr", "antes": "unatablaoconunvectorporvértice", "despues": "parasabercuántosvecinost"},
  {"capitulo": "v6/medir", "lamina": "lam-distribucion-de-tiempos", "antes": "ensaquéhabríasconcluidoconella", "despues": "enlasegundaparejabtardav"},
  {"capitulo": "v6/ordenar", "lamina": "lam-arbol-de-decision", "antes": "biandesitiolosdosquesecomparan", "despues": "tresnúmerospuedenestarde"},
  {"capitulo": "v6/swisstables", "lamina": "lam-swisstable-grupo-de-control", "antes": "ántascajassedestapanconcadauna", "despues": "conla7unaconla13ningunap"},
  {"capitulo": "v6/tablas-hash", "lamina": "lam-tabla-hash-encadenada-y-abierta", "antes": "cuántasveceshayqueiralamemoria", "despues": "conlistassontresviajesal"},
  {"capitulo": "v7/bucle-del-juego", "lamina": "lam-linea-de-tiempo-del-bucle", "antes": "lasseisprimerasimágenesunaauna", "despues": "loquesepagaesquetodoseve"},
  {"capitulo": "v7/deteccion-de-colisiones", "lamina": "lam-bvh-de-una-escena", "antes": "latocanopuedetocarnadadedentro", "despues": "cadanodoguardasucajaquéc"},
  {"capitulo": "v7/dividir-un-sistema", "lamina": "lam-niveles-de-the", "antes": "asiesenivelpodríairunomásabajo", "despues": "elordensaledequiénnecesi"},
  {"capitulo": "v7/ecs", "lamina": "lam-arquetipos-y-dispersos", "antes": "overseencadaunaademásdelbarril", "despues": "enlastablassemueveeltone"},
  {"capitulo": "v7/limites-de-lo-distribuido", "lamina": "lam-particion-en-dos-grupos", "antes": "ayalgunamaneradeacertarsiempre", "despues": "nolahayylademostraciónes"},
  {"capitulo": "v7/maquinas-de-8-y-16-bits", "lamina": "lam-memoria-de-video-vga", "antes": "sescribeelprocesadorencadacaso", "despues": "unpíxelhacostadounaescri"},
  {"capitulo": "v7/maquinas-de-8-y-16-bits", "lamina": "lam-sprite-con-mascara", "antes": "lprogramaycuántosacabapintando", "despues": "mira256parapintar106ypre"},
  {"capitulo": "v7/patrones-clasicos-de-comportamiento", "lamina": "lam-strategy-en-cinco-formas", "antes": "adaunasinadielehapuestoninguna", "despues": "enlastresprimerassecambi"},
  {"capitulo": "v7/patrones-de-la-nube", "lamina": "lam-saga-con-pivote", "antes": "ncoquemiralaclaveyconotroqueno", "despues": "ningunadelastresaveríasd"},
  {"capitulo": "v7/paxos", "lamina": "lam-dos-fases-de-paxos", "antes": "aporquéahorasípuedeponerelazul", "despues": "concapagadacontestanadye"},
  {"capitulo": "v7/raft", "lamina": "lam-registros-divergentes", "antes": "éhaceellídermientrasnocontesta", "despues": "ellíderarreglalosregistr"},
  {"capitulo": "v7/registro-y-recuperacion", "lamina": "lam-registro-y-paginas", "antes": "rlastresquélespasaalasotrasdos", "despues": "lasotrasdostienencosasde"},
  {"capitulo": "v7/repartir-carga-y-maquinas", "lamina": "lam-camino-de-un-paquete-por-maglev", "antes": "elarespuestavuelvapordondevino", "despues": "larespuestanovuelvepordo"},
  {"capitulo": "v7/repartir-datos", "lamina": "lam-tabla-de-dedos", "antes": "averporquéesaveznovadirectoaél", "despues": "enlastresbúsquedassehace"},
  {"capitulo": "v7/resiliencia-entre-servicios", "lamina": "lam-estados-del-disyuntor", "antes": "dassehabránperdidoparaentonces", "despues": "sepierdenquincelascincoq"},
  {"capitulo": "v7/transacciones-distribuidas", "lamina": "lam-espera-de-commit", "antes": "odeesostrescasossalemalelorden", "despues": "laesperaaguantaqueseapag"},
  {"capitulo": "v7/tres-dimensiones-sin-gpu", "lamina": "lam-arbol-bsp-de-un-mapa", "antes": "ndocambiasoloelordenenquesalen", "despues": "conlasmismasochoparedese"},
];
const LISTADOS = `import { evidencia } from '#ui/composicion/libro.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';
export const entregada = entregarEvidencia(evidencia);

`;

for (const [width, height] of [
  [1366, 768],
  [1920, 1080],
  [390, 844],
] as const)
  test(`respuesta antes, a ${width}`, async ({ page }) => {
    test.setTimeout(1_380_000);
    const rutas = [...new Set(LISTA.map(({ capitulo }) => capitulo))];
    const capitulos = Object.fromEntries(
      await Promise.all(
        rutas.map(async (ruta) => [
          `${ruta}.mdx`,
          LISTADOS + (await readFile(new URL(`contenido/${ruta}.mdx`, RAIZ), 'utf8')),
        ]),
      ),
    );
    const { bien, avisos } = await construir('respuesta', capitulos, { ...SIN_BIBLIOTECA, ESTRATOS_BORRADOR: '1' });
    expect(bien, avisos).toBe(true);
    const servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/respuesta/dist/', RAIZ)));
    await page.setViewportSize({ width, height });
    let antes = 0;
    try {
      for (const ruta of rutas) {
        await page.goto(`${servidor.origen}/libro/${ruta.split('/').at(-1) ?? ''}/`);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(2500);
        const suyas = LISTA.filter(({ capitulo }) => capitulo === ruta);
        const dichas = await page.evaluate(
          ([lista, porPliego]) => {
            const paginas = document.querySelector<HTMLElement>('.hojas > .paginas')!;
            const marco = paginas.getBoundingClientRect();
            const ancho = paginas.clientWidth / porPliego;
            const en = (uno: Element | undefined | null): number => {
              const caja = uno?.getClientRects()[0];
              return caja === undefined ? -1 : Math.floor((caja.left - marco.left + paginas.scrollLeft + 2) / ancho) + 1;
            };
            const llano = (t: string | null): string => (t ?? '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
            const hijos = [...paginas.children];
            const textos = hijos.map((uno) => llano(uno.textContent));
            return lista.map(({ lamina, antes, despues }) => {
              const suya = document.getElementById(lamina);
              const p = hijos[textos.findIndex((t) => t.endsWith(antes))];
              const r = hijos[textos.findIndex((t) => t.startsWith(despues))];
              return [lamina, en(p), en(r), en(suya)] as const;
            });
          },
          [suyas, width > 800 ? 2 : 1] as const,
        );
        for (const [lamina, pregunta, respuesta, lam] of dichas) {
          const como = respuesta === -1 || lam === -1 ? 'NO SE SABE' : respuesta < lam ? 'ANTES' : 'detrás';
          if (como === 'ANTES') antes += 1;
          console.log(`== R ${width} ${como} ${ruta} ${lamina}: pregunta ${pregunta}, detrás ${respuesta}, lámina ${lam}`);
        }
      }
    } finally {
      console.log(`== R ${width} EN TOTAL: ${antes} de ${LISTA.length}`);
      await servidor.cerrar();
    }
  });
