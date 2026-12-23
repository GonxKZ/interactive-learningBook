import com.sun.jdi.AbsentInformationException;
import com.sun.jdi.ArrayReference;
import com.sun.jdi.BooleanValue;
import com.sun.jdi.ByteValue;
import com.sun.jdi.CharValue;
import com.sun.jdi.ClassType;
import com.sun.jdi.Field;
import com.sun.jdi.IntegerValue;
import com.sun.jdi.LocalVariable;
import com.sun.jdi.Location;
import com.sun.jdi.Method;
import com.sun.jdi.ObjectReference;
import com.sun.jdi.ReferenceType;
import com.sun.jdi.StackFrame;
import com.sun.jdi.StringReference;
import com.sun.jdi.ThreadReference;
import com.sun.jdi.VMDisconnectedException;
import com.sun.jdi.Value;
import com.sun.jdi.VirtualMachine;
import com.sun.jdi.VoidValue;
import com.sun.jdi.connect.Connector;
import com.sun.jdi.connect.ListeningConnector;
import com.sun.jdi.event.BreakpointEvent;
import com.sun.jdi.event.ClassPrepareEvent;
import com.sun.jdi.event.Event;
import com.sun.jdi.event.EventSet;
import com.sun.jdi.event.MethodEntryEvent;
import com.sun.jdi.event.MethodExitEvent;
import com.sun.jdi.event.VMDeathEvent;
import com.sun.jdi.event.VMDisconnectEvent;
import com.sun.jdi.request.EventRequest;
import com.sun.jdi.request.EventRequestManager;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Sigue un programa de Java desde otra máquina virtual, línea a línea, y anota en cada una qué lleva a qué.
 *
 * <pre>java --add-modules jdk.jdi --add-opens jdk.jdi/com.sun.tools.jdi=ALL-UNNAMED ObservarJava.java pedido.txt</pre>
 *
 * El pedido tiene en cada línea una clave y su valor, separados por tabuladores. Deja junto a él lo que escribe el
 * programa, en salida.txt, y lo que ha visto, en resultado.json.
 *
 * Usa la interfaz de depuración del JDK. Pone una parada en cada línea de las clases del ejemplo y no llama a ningún
 * método del programa: de una lista o de un mapa lee sus campos, como haría un depurador, para que mirar no cambie
 * nada. De un objeto que ya no alcanza ninguna variable dice la verdad: sigue ahí hasta que pasa el recolector.
 */
final class ObservarJava {
    private String programa;
    /** Lo que se le añade a la máquina virtual del programa. */
    private String opciones = "";
    private final List<String> archivos = new ArrayList<>();
    private final List<String> funciones = new ArrayList<>();
    /** Por archivo, la primera y la última línea que interesan; vacío si interesan todas. */
    private final Map<String, int[]> lineas = new HashMap<>();
    private int maximo;
    private long limite;
    private final Path salida;
    private final Path resultado;

    private VirtualMachine maquina;
    private ThreadReference principal;
    private final List<String> instantes = new ArrayList<>();
    private final Map<Long, Integer> numeros = new HashMap<>();
    private final List<ObjectReference> objetos = new ArrayList<>();
    /** De qué archivo del ejemplo es cada clase; vacío si no es de ninguno. */
    private final Map<ReferenceType, String> deQuien = new HashMap<>();
    private final Map<String, ReferenceType> suyas = new TreeMap<>();
    private final Deque<Integer> marcos = new ArrayDeque<>();
    private int llamadas;
    private String devuelto = "null";
    /** Lo que había en el instante anterior, sin su línea ni lo que acababa de volver. */
    private String ultimo = "";
    private String fin = "termina";
    private String problema;

    /** Un fallo que se le cuenta al autor tal cual. */
    private static final class NoSePuede extends Exception {
        private static final long serialVersionUID = 1L;

        NoSePuede(String motivo) {
            super(motivo);
        }
    }

    private ObservarJava(Path pedido) throws IOException {
        for (String linea : Files.readAllLines(pedido)) {
            String[] partes = linea.split("\t");
            switch (partes[0]) {
                case "programa" -> programa = partes[1];
                case "opciones" -> opciones = " " + partes[1];
                case "archivo" -> archivos.add(partes[1]);
                case "funcion" -> funciones.add(partes[1]);
                case "lineas" -> lineas.put(partes[1], new int[] {Integer.parseInt(partes[2]), Integer.parseInt(partes[3])});
                case "instantes" -> maximo = Integer.parseInt(partes[1]);
                case "segundos" -> limite = System.nanoTime() + TimeUnit.SECONDS.toNanos(Long.parseLong(partes[1]));
                default -> throw new IllegalArgumentException("no se entiende el pedido: " + linea);
            }
        }
        salida = pedido.resolveSibling("salida.txt");
        resultado = pedido.resolveSibling("resultado.json");
    }

    public static void main(String[] argumentos) throws Exception {
        new ObservarJava(Path.of(argumentos[0])).seguir();
        // La conexión con la otra máquina deja hilos en marcha.
        System.exit(0);
    }

    private void seguir() throws Exception {
        ListeningConnector conector = com.sun.jdi.Bootstrap.virtualMachineManager().listeningConnectors().stream()
                .filter(uno -> uno.name().equals("com.sun.jdi.SocketListen"))
                .findFirst()
                .orElseThrow();
        Map<String, Connector.Argument> conexion = conector.defaultArguments();
        conexion.get("localAddress").setValue("127.0.0.1");
        conexion.get("timeout").setValue("30000");
        String direccion = conector.startListening(conexion);
        String conObservador = programa.replaceFirst(
                "^java\\b", Matcher.quoteReplacement("java -agentlib:jdwp=transport=dt_socket,server=n,suspend=y,address=" + direccion + opciones));
        Process proceso = new ProcessBuilder("/bin/bash", "-c", "exec " + conObservador)
                .redirectInput(ProcessBuilder.Redirect.from(Path.of("/dev/null").toFile()))
                .redirectErrorStream(true)
                .redirectOutput(salida.toFile())
                .start();
        try {
            maquina = conector.accept(conexion);
        } catch (IOException | com.sun.jdi.connect.IllegalConnectorArgumentsException error) {
            proceso.destroyForcibly();
            problema = "«" + programa + "» no ha llegado a empezar: " + leerSalida().strip();
        }
        if (maquina != null) {
            try {
                atender();
            } catch (NoSePuede motivo) {
                problema = motivo.getMessage();
            } catch (VMDisconnectedException acabado) {
                // El programa ha terminado mientras se le preguntaba algo.
            }
            if (!fin.equals("termina") || problema != null) {
                proceso.destroyForcibly();
            }
        }
        if (!proceso.waitFor(Math.max(1, limite - System.nanoTime()), TimeUnit.NANOSECONDS)) {
            proceso.destroyForcibly().waitFor();
            fin = "tiempo";
        }
        int codigo = proceso.exitValue();
        boolean termina = fin.equals("termina") && problema == null;
        Files.writeString(resultado, "{\"instantes\":[" + String.join(",\n", instantes) + "],\"fin\":" + texto(fin)
                + ",\"codigo\":" + (termina ? codigo : "null") + ",\"senal\":null,\"salida\":" + texto(leerSalida())
                + ",\"problema\":" + (problema == null ? "null" : texto(problema)) + "}");
    }

    // — Los sucesos ————————————————————————————————————————————————————————————————————

    private void atender() throws NoSePuede {
        EventRequestManager peticiones = maquina.eventRequestManager();
        peticiones.createClassPrepareRequest().enable();
        while (true) {
            EventSet sucesos;
            try {
                sucesos = maquina.eventQueue().remove(Math.max(1, TimeUnit.NANOSECONDS.toMillis(limite - System.nanoTime())));
            } catch (InterruptedException interrumpido) {
                throw new IllegalStateException(interrumpido);
            }
            if (sucesos == null) {
                fin = "tiempo";
                return;
            }
            // Al volver de una función y seguir en la misma línea llegan juntos la vuelta y la parada.
            for (Event suceso : sucesos) {
                switch (suceso) {
                    case ClassPrepareEvent una -> preparar(una.referenceType(), peticiones);
                    case MethodEntryEvent una when esDelEjemplo(una.location()) -> {
                        ajustarMarcos(una.thread(), 1);
                        marcos.push(++llamadas);
                    }
                    case MethodExitEvent una when esDelEjemplo(una.location()) -> volver(una);
                    case BreakpointEvent una -> parar(una.thread(), una.location());
                    case VMDeathEvent una -> {
                        return;
                    }
                    case VMDisconnectEvent una -> {
                        return;
                    }
                    default -> {
                    }
                }
                if (!fin.equals("termina")) {
                    return;
                }
            }
            sucesos.resume();
        }
    }

    /** Pone una parada en cada línea de una clase del ejemplo. */
    private void preparar(ReferenceType clase, EventRequestManager peticiones) {
        if (archivoDe(clase) == null) {
            return;
        }
        suyas.put(clase.name(), clase);
        // Por su nombre: con la clase se pedirían también las llamadas de las que heredan de ella, y llegarían dos veces.
        var entradas = peticiones.createMethodEntryRequest();
        entradas.addClassFilter(clase.name());
        entradas.enable();
        var vueltas = peticiones.createMethodExitRequest();
        vueltas.addClassFilter(clase.name());
        vueltas.enable();
        for (Method metodo : clase.methods()) {
            if (esDelCompilador(metodo) || metodo.isAbstract() || metodo.isNative()) {
                continue;
            }
            try {
                for (Location lugar : metodo.allLineLocations()) {
                    var parada = peticiones.createBreakpointRequest(lugar);
                    parada.setSuspendPolicy(EventRequest.SUSPEND_ALL);
                    parada.enable();
                }
            } catch (AbsentInformationException sinLineas) {
                problema = "falta la información de depuración: compila con «javac -g»";
            }
        }
    }

    private void volver(MethodExitEvent suceso) throws NoSePuede {
        comprobarHilo(suceso.thread());
        int marco = marcos.isEmpty() ? 0 : marcos.peek();
        Value valor = suceso.returnValue();
        if (!esDelCompilador(suceso.method())) {
            devuelto = valor instanceof VoidValue
                    ? "null"
                    : "{\"marco\":" + marco + ",\"valor\":" + valorDe(valor, nombreDeTipo(suceso.method().returnTypeName())) + "}";
        }
        boolean acaba = funciones.isEmpty() && lineas.isEmpty() && suceso.method().name().equals("main") && marcos.size() == 1;
        if (acaba) {
            anotar(suceso.thread(), suceso.location(), true);
        }
        if (!marcos.isEmpty()) {
            marcos.pop();
        }
    }

    private void parar(ThreadReference hilo, Location lugar) throws NoSePuede {
        comprobarHilo(hilo);
        ajustarMarcos(hilo, 0);
        if (interesa(lugar)) {
            anotar(hilo, lugar, false);
        }
        devuelto = "null"; // Solo se cuenta en el instante que sigue a la vuelta.
    }

    private boolean interesa(Location lugar) {
        String metodo = lugar.method().name();
        if (!funciones.isEmpty() && !funciones.contains(metodo)
                && !funciones.contains(nombreDeClase(lugar.declaringType()) + "." + metodo)) {
            return false;
        }
        int[] tramo = lineas.get(archivoDe(lugar.declaringType()));
        return lineas.isEmpty() || tramo != null && tramo[0] <= lugar.lineNumber() && lugar.lineNumber() <= tramo[1];
    }

    /** Cuando una excepción se salta varias funciones, la máquina no avisa de que han vuelto. */
    private void ajustarMarcos(ThreadReference hilo, int sinContar) throws NoSePuede {
        int vivos = (int) pilaDe(hilo).stream().filter(uno -> esDelEjemplo(uno.location())).count() - sinContar;
        while (marcos.size() > vivos) {
            marcos.pop();
        }
    }

    private void comprobarHilo(ThreadReference hilo) throws NoSePuede {
        if (principal == null) {
            principal = hilo;
        }
        if (!principal.equals(hilo)) {
            throw new NoSePuede("el programa usa varios hilos, y en Java solo se sabe seguir uno");
        }
    }

    // — De quién es cada cosa ——————————————————————————————————————————————————————————

    private String archivoDe(ReferenceType clase) {
        String suyo = deQuien.computeIfAbsent(clase, nueva -> {
            if (nueva.classLoader() == null) {
                return ""; // De la biblioteca de Java.
            }
            try {
                String ruta = nueva.sourcePaths(null).getFirst();
                for (String archivo : archivos) {
                    if (archivo.equals(ruta) || archivo.endsWith("/" + ruta) || ruta.endsWith("/" + archivo)) {
                        return archivo;
                    }
                }
            } catch (AbsentInformationException sinFuente) {
                return "";
            }
            return "";
        });
        return suyo.isEmpty() ? null : suyo;
    }

    /** Los métodos que añade el compilador, como los puentes de los genéricos, no están en el código. */
    private static boolean esDelCompilador(Method metodo) {
        return metodo.isBridge() || metodo.isSynthetic() && !esLambda(metodo);
    }

    private boolean esDelEjemplo(Location lugar) {
        return archivoDe(lugar.declaringType()) != null;
    }

    private static boolean esLambda(Method metodo) {
        return metodo.name().startsWith("lambda$");
    }

    private static List<StackFrame> pilaDe(ThreadReference hilo) throws NoSePuede {
        try {
            return hilo.frames();
        } catch (com.sun.jdi.IncompatibleThreadStateException error) {
            throw new NoSePuede("el depurador ha perdido el hilo del programa: " + error.getMessage());
        }
    }

    // — Los nombres ————————————————————————————————————————————————————————————————————

    private static String nombreDeClase(ReferenceType clase) {
        return nombreDeTipo(clase.name());
    }

    /** El tipo como se escribe: sin su paquete y, si está dentro de otra clase, sin ella. */
    private static String nombreDeTipo(String completo) {
        if (completo.contains("$$Lambda")) {
            return "lambda";
        }
        return completo.replaceAll("(?:\\w+\\.)+(?=\\w)", "").replaceAll("\\b\\w+\\$(?=[\\p{L}_])", "");
    }

    private static final Pattern TIPO_GENERICO = Pattern.compile("L([^<;]+)|T([^;]+);|[<>;*+\\-\\[BCDFIJSZ]");
    private static final Map<Character, String> PRIMITIVOS = Map.of(
            'B', "byte", 'C', "char", 'D', "double", 'F', "float", 'I', "int", 'J', "long", 'S', "short", 'Z', "boolean");

    /** «Ljava/util/List<Ljava/lang/Integer;>;» es «List<Integer>». */
    private static String deLaFirma(String firma) {
        int[] lugar = {0};
        return leerFirma(firma, lugar);
    }

    private static String leerFirma(String firma, int[] lugar) {
        char clase = firma.charAt(lugar[0]++);
        switch (clase) {
            case '[':
                return leerFirma(firma, lugar) + "[]";
            case '*':
                return "?";
            case '+':
                return "? extends " + leerFirma(firma, lugar);
            case '-':
                return "? super " + leerFirma(firma, lugar);
            case 'T': {
                int acaba = firma.indexOf(';', lugar[0]);
                String nombre = firma.substring(lugar[0], acaba);
                lugar[0] = acaba + 1;
                return nombre;
            }
            case 'L': {
                StringBuilder nombre = new StringBuilder();
                List<String> argumentos = new ArrayList<>();
                while (firma.charAt(lugar[0]) != ';') {
                    char letra = firma.charAt(lugar[0]++);
                    if (letra == '<') {
                        while (firma.charAt(lugar[0]) != '>') {
                            argumentos.add(leerFirma(firma, lugar));
                        }
                        lugar[0]++;
                    } else if (letra == '.') {
                        // «Mapa<K,V>.Entrada»: solo cuenta la de dentro.
                        nombre.setLength(0);
                        argumentos.clear();
                    } else {
                        nombre.append(letra == '/' ? '.' : letra);
                    }
                }
                lugar[0]++;
                String corto = nombreDeTipo(nombre.toString());
                return argumentos.isEmpty() ? corto : corto + "<" + String.join(", ", argumentos) + ">";
            }
            default:
                return PRIMITIVOS.getOrDefault(clase, String.valueOf(clase));
        }
    }

    private static String nombreDeFuncion(Method metodo) {
        String clase = nombreDeClase(metodo.declaringType());
        if (metodo.isConstructor()) {
            return "new " + clase;
        }
        if (metodo.isStaticInitializer()) {
            return "static de " + clase;
        }
        if (esLambda(metodo)) {
            String donde = metodo.name().split("\\$")[1];
            return "lambda de " + (donde.equals("new") ? "new " + clase : donde.equals("static") ? clase : donde);
        }
        return metodo.name().equals("main") ? "main" : clase + "." + metodo.name();
    }

    // — Los valores ————————————————————————————————————————————————————————————————————

    private String valorDe(Value valor, String tipo) {
        if (valor == null) {
            return unValor(tipo, "null", null);
        }
        if (valor instanceof ObjectReference objeto) {
            return unValor(tipo, "", numeroDe(objeto));
        }
        if (valor instanceof CharValue letra) {
            return unValor(tipo, entreComillas(String.valueOf(letra.value()), '\''), null);
        }
        return unValor(tipo, valor.toString(), null);
    }

    private static String unValor(String tipo, String escrito, Integer lleva) {
        return "{\"tipo\":" + texto(tipo) + ",\"texto\":" + texto(escrito) + ",\"a\":" + lleva + "}";
    }

    private static String campo(String nombre, String valor) {
        return "{\"nombre\":" + texto(nombre) + ",\"valor\":" + valor + "}";
    }

    private int numeroDe(ObjectReference objeto) {
        return numeros.computeIfAbsent(objeto.uniqueID(), nuevo -> {
            objetos.add(objeto);
            return objetos.size();
        });
    }

    private static Value leer(ObjectReference objeto, String nombre) {
        Field campo = objeto.referenceType().fieldByName(nombre);
        return campo == null ? null : objeto.getValue(campo);
    }

    private static int entero(ObjectReference objeto, String nombre) {
        return leer(objeto, nombre) instanceof IntegerValue numero ? numero.value() : 0;
    }

    /** Lo que hay dentro de un objeto: su texto y sus partes. */
    private String describir(int numero, ObjectReference objeto) {
        String clase = objeto.referenceType().name();
        String escrito = "";
        List<String> campos = new ArrayList<>();
        if (objeto instanceof StringReference cadena) {
            escrito = entreComillas(cadena.value(), '"');
        } else if (objeto instanceof ArrayReference serie) {
            String tipo = nombreDeTipo(clase).replaceFirst("\\[]$", "");
            int cual = 0;
            for (Value dato : serie.getValues()) {
                campos.add(campo("[" + cual++ + "]", valorDe(dato, tipo)));
            }
        } else if (clase.matches("java\\.lang\\.(Integer|Long|Short|Byte|Boolean|Character|Double|Float)")) {
            Value dentro = leer(objeto, "value");
            escrito = dentro instanceof CharValue letra ? entreComillas(String.valueOf(letra.value()), '\'') : String.valueOf(dentro);
        } else if (clase.equals("java.lang.StringBuilder") || clase.equals("java.lang.StringBuffer")) {
            escrito = entreComillas(textoDe(objeto), '"');
        } else if (esEnumerado(objeto)) {
            escrito = leer(objeto, "name") instanceof StringReference nombre ? nombre.value() : "";
            campos.addAll(camposPropios(objeto));
        } else {
            campos.addAll(elementos(deLaBiblioteca(objeto), objeto));
            campos.addAll(camposPropios(objeto));
        }
        return "{\"numero\":" + numero + ",\"tipo\":" + texto(nombreDeClase(objeto.referenceType())) + ",\"texto\":" + texto(escrito)
                + ",\"campos\":[" + String.join(",", campos) + "],\"vivo\":true}";
    }

    private static boolean esEnumerado(ObjectReference objeto) {
        return heredaDe(objeto, "java.lang.Enum");
    }

    private static boolean heredaDe(ObjectReference objeto, String nombre) {
        ClassType clase = objeto.referenceType() instanceof ClassType una ? una : null;
        while (clase != null && !clase.name().equals(nombre)) {
            clase = clase.superclass();
        }
        return clase != null;
    }

    /** La clase de un objeto o, si es del ejemplo, la primera de la que hereda que no lo es. */
    private String deLaBiblioteca(ObjectReference objeto) {
        ReferenceType clase = objeto.referenceType();
        while (clase instanceof ClassType una && archivoDe(una) != null) {
            clase = una.superclass();
        }
        return clase.name();
    }

    /** Los campos de un objeto que declaran las clases del ejemplo, de la más antigua a la suya. */
    private List<String> camposPropios(ObjectReference objeto) {
        List<String> campos = new ArrayList<>();
        for (Field campo : objeto.referenceType().allFields()) {
            if (!campo.isStatic() && !campo.isSynthetic() && archivoDe(campo.declaringType()) != null) {
                campos.add(campo(campo.name(), valorDe(objeto.getValue(campo), tipoDe(campo))));
            }
        }
        return campos;
    }

    private static String tipoDe(Field campo) {
        return campo.genericSignature() == null ? nombreDeTipo(campo.typeName()) : deLaFirma(campo.genericSignature());
    }

    private static String textoDe(ObjectReference constructor) {
        if (!(leer(constructor, "value") instanceof ArrayReference bytes)) {
            return "";
        }
        int cuantos = entero(constructor, "count");
        boolean cortas = leer(constructor, "coder") instanceof ByteValue modo && modo.value() == 0;
        byte[] copia = new byte[cortas ? cuantos : 2 * cuantos];
        if (copia.length > 0) {
            int cual = 0;
            for (Value uno : bytes.getValues(0, copia.length)) {
                copia[cual++] = ((ByteValue) uno).value();
            }
        }
        return new String(copia, cortas ? StandardCharsets.ISO_8859_1 : StandardCharsets.UTF_16LE);
    }

    /** Los elementos de las colecciones más corrientes, leídos de sus campos. */
    private List<String> elementos(String clase, ObjectReference objeto) {
        List<String> campos = new ArrayList<>();
        switch (clase) {
            case "java.util.ArrayList" -> enSerie(campos, leer(objeto, "elementData"), entero(objeto, "size"));
            case "java.util.Vector", "java.util.Stack" ->
                enSerie(campos, leer(objeto, "elementData"), entero(objeto, "elementCount"));
            case "java.util.PriorityQueue" -> enSerie(campos, leer(objeto, "queue"), entero(objeto, "size"));
            case "java.util.Arrays$ArrayList" -> enSerie(campos, leer(objeto, "a"), Integer.MAX_VALUE);
            case "java.util.ImmutableCollections$ListN" -> enSerie(campos, leer(objeto, "elements"), Integer.MAX_VALUE);
            case "java.util.ImmutableCollections$List12" -> {
                campos.add(campo("[0]", valorDe(leer(objeto, "e0"), "Object")));
                // Cuando solo hay uno, en el sitio del segundo hay un objeto que dice que está vacío.
                Value segundo = leer(objeto, "e1");
                if (segundo instanceof ObjectReference otro && !otro.referenceType().name().equals("java.lang.Object")) {
                    campos.add(campo("[1]", valorDe(segundo, "Object")));
                }
            }
            case "java.util.LinkedList" -> {
                int cual = 0;
                for (Value nodo = leer(objeto, "first"); nodo instanceof ObjectReference uno; nodo = leer(uno, "next")) {
                    campos.add(campo("[" + cual++ + "]", valorDe(leer(uno, "item"), "Object")));
                }
            }
            case "java.util.ArrayDeque" -> {
                if (leer(objeto, "elements") instanceof ArrayReference serie) {
                    int cual = 0;
                    for (int lugar = entero(objeto, "head"); lugar != entero(objeto, "tail"); lugar = (lugar + 1) % serie.length()) {
                        campos.add(campo("[" + cual++ + "]", valorDe(serie.getValue(lugar), "Object")));
                    }
                }
            }
            // El orden de estos cambia en cada ejecución: se enseñan por orden de clave.
            case "java.util.ImmutableCollections$Set12", "java.util.ImmutableCollections$SetN" -> {
                int cual = 1;
                for (Value uno : porOrden(sueltos(objeto, "e0", "e1", "elements"), 1)) {
                    campos.add(campo("elemento " + cual++, valorDe(uno, "Object")));
                }
            }
            case "java.util.ImmutableCollections$Map1", "java.util.ImmutableCollections$MapN" -> {
                List<Value> pares = porOrden(sueltos(objeto, "k0", "v0", "table"), 2);
                for (int cual = 0; cual < pares.size(); cual += 2) {
                    campos.add(campo("[" + claveDe(pares.get(cual)) + "]", valorDe(pares.get(cual + 1), "Object")));
                }
            }
            case "java.util.HashMap", "java.util.LinkedHashMap" -> {
                for (ObjectReference entrada : entradas(objeto)) {
                    campos.add(campo("[" + claveDe(leer(entrada, "key")) + "]", valorDe(leer(entrada, "value"), "Object")));
                }
            }
            case "java.util.TreeMap" -> {
                for (ObjectReference entrada : enOrden(leer(objeto, "root"))) {
                    campos.add(campo("[" + claveDe(leer(entrada, "key")) + "]", valorDe(leer(entrada, "value"), "Object")));
                }
            }
            case "java.util.HashSet", "java.util.LinkedHashSet" -> {
                int cual = 1;
                if (leer(objeto, "map") instanceof ObjectReference mapa) {
                    for (ObjectReference entrada : entradas(mapa)) {
                        campos.add(campo("elemento " + cual++, valorDe(leer(entrada, "key"), "Object")));
                    }
                }
            }
            case "java.util.TreeSet" -> {
                int cual = 1;
                if (leer(objeto, "m") instanceof ObjectReference mapa) {
                    for (ObjectReference entrada : enOrden(leer(mapa, "root"))) {
                        campos.add(campo("elemento " + cual++, valorDe(leer(entrada, "key"), "Object")));
                    }
                }
            }
            case "java.util.Optional", "java.util.concurrent.atomic.AtomicReference", "java.util.concurrent.atomic.AtomicInteger",
                    "java.util.concurrent.atomic.AtomicLong" -> campos.add(campo("value", valorDe(leer(objeto, "value"), "Object")));
            default -> {
                if (heredaDe(objeto, "java.lang.Throwable")) {
                    campos.add(campo("detailMessage", valorDe(leer(objeto, "detailMessage"), "String")));
                }
            }
        }
        return campos;
    }

    /** Lo que guarda una colección que no cambia: en dos campos si es pequeña, y en un array con huecos si no. */
    private static List<Value> sueltos(ObjectReference objeto, String uno, String otro, String serie) {
        List<Value> todos = new ArrayList<>();
        if (leer(objeto, serie) instanceof ArrayReference array) {
            todos.addAll(array.getValues());
        } else {
            todos.add(leer(objeto, uno));
            todos.add(leer(objeto, otro));
        }
        // En lugar del segundo elemento, cuando no lo hay, está un objeto sin nada.
        todos.removeIf(dato -> dato == null || dato.type().name().equals("java.lang.Object"));
        return todos;
    }

    /** Los mismos datos, de «cuantos» en «cuantos», ordenados por cómo se escribe el primero de cada grupo. */
    private List<Value> porOrden(List<Value> datos, int cuantos) {
        TreeMap<String, List<Value>> grupos = new TreeMap<>(
                java.util.Comparator.comparingInt(String::length).thenComparing(java.util.Comparator.naturalOrder()));
        for (int cual = 0; cual < datos.size(); cual += cuantos) {
            grupos.put(claveDe(datos.get(cual)), datos.subList(cual, cual + cuantos));
        }
        return grupos.values().stream().flatMap(List::stream).toList();
    }

    private void enSerie(List<String> campos, Value dentro, int cuantos) {
        if (dentro instanceof ArrayReference serie) {
            for (int cual = 0; cual < Math.min(cuantos, serie.length()); cual++) {
                campos.add(campo("[" + cual + "]", valorDe(serie.getValue(cual), "Object")));
            }
        }
    }

    /** Las entradas de un HashMap en el orden en que se recorren: por casillas, o por llegada si es un LinkedHashMap. */
    private static Collection<ObjectReference> entradas(ObjectReference mapa) {
        List<ObjectReference> encontradas = new ArrayList<>();
        if (leer(mapa, "head") instanceof ObjectReference primera) {
            for (Value una = primera; una instanceof ObjectReference entrada; una = leer(entrada, "after")) {
                encontradas.add(entrada);
            }
        } else if (leer(mapa, "table") instanceof ArrayReference casillas) {
            for (Value casilla : casillas.getValues()) {
                for (Value una = casilla; una instanceof ObjectReference entrada; una = leer(entrada, "next")) {
                    encontradas.add(entrada);
                }
            }
        }
        return encontradas;
    }

    private static List<ObjectReference> enOrden(Value raiz) {
        List<ObjectReference> encontradas = new ArrayList<>();
        if (raiz instanceof ObjectReference entrada) {
            encontradas.addAll(enOrden(leer(entrada, "left")));
            encontradas.add(entrada);
            encontradas.addAll(enOrden(leer(entrada, "right")));
        }
        return encontradas;
    }

    /** Cómo se escribe entre corchetes la clave de un mapa. */
    private String claveDe(Value clave) {
        if (clave instanceof StringReference cadena) {
            return entreComillas(cadena.value(), '"');
        }
        if (clave instanceof ObjectReference objeto) {
            Value dentro = objeto.referenceType().name().startsWith("java.lang.") ? leer(objeto, "value") : null;
            if (dentro != null) {
                return dentro.toString();
            }
            if (esEnumerado(objeto) && leer(objeto, "name") instanceof StringReference nombre) {
                return nombre.value();
            }
            return nombreDeClase(objeto.referenceType()) + " " + numeroDe(objeto);
        }
        return "null";
    }

    // — Los instantes ——————————————————————————————————————————————————————————————————

    private void anotar(ThreadReference hilo, Location lugar, boolean acaba) throws NoSePuede {
        if (problema != null) {
            throw new NoSePuede(problema);
        }
        if (instantes.size() == maximo) {
            fin = "instantes";
            return;
        }
        List<String> pila = new ArrayList<>();
        List<Integer> suyos = new ArrayList<>(marcos);
        int cual = 0;
        for (StackFrame marco : pilaDe(hilo)) {
            String archivo = archivoDe(marco.location().declaringType());
            if (archivo == null) {
                continue;
            }
            int numero = cual < suyos.size() ? suyos.get(cual) : 0;
            cual++;
            if (numero == 0) {
                throw new NoSePuede("el depurador ha perdido la cuenta de las llamadas del programa");
            }
            if (esDelCompilador(marco.location().method())) {
                continue;
            }
            pila.addFirst("{\"numero\":" + numero + ",\"funcion\":" + texto(nombreDeFuncion(marco.location().method()))
                    + ",\"archivo\":" + texto(archivo) + ",\"linea\":" + marco.location().lineNumber()
                    + ",\"datos\":[" + String.join(",", variables(marco)) + "]}");
        }
        List<String> estaticas = new ArrayList<>();
        for (ReferenceType clase : suyas.values()) {
            if (!clase.isInitialized()) {
                continue;
            }
            List<String> datos = new ArrayList<>();
            for (Field campo : clase.fields()) {
                if (campo.isStatic() && !campo.isSynthetic()) {
                    datos.add(campo(campo.name(), valorDe(clase.getValue(campo), tipoDe(campo))));
                }
            }
            if (!datos.isEmpty()) {
                estaticas.add("{\"de\":\"clase\",\"nombre\":" + texto(nombreDeClase(clase)) + ",\"datos\":[" + String.join(",", datos) + "]}");
            }
        }
        List<String> vistos = new ArrayList<>();
        // Describir uno puede descubrir otros, que se ponen a la cola.
        for (int uno = 0; uno < objetos.size(); uno++) {
            ObjectReference objeto = objetos.get(uno);
            vistos.add(objeto.isCollected()
                    ? "{\"numero\":" + (uno + 1) + ",\"tipo\":\"\",\"texto\":\"\",\"campos\":[],\"vivo\":false}"
                    : describir(uno + 1, objeto));
        }
        String visto = "\"pila\":[" + String.join(",", pila) + "],\"estaticas\":[" + String.join(",", estaticas)
                + "],\"objetos\":[" + String.join(",", vistos) + "],\"salida\":" + texto(leerSalida());
        // Casi siempre se ha parado ya en la llave que cierra «main», y desde ahí no cambia nada.
        if (acaba && visto.equals(ultimo)) {
            return;
        }
        ultimo = visto;
        instantes.add("{\"archivo\":" + texto(archivoDe(lugar.declaringType())) + ",\"linea\":"
                + (acaba ? "null" : lugar.lineNumber()) + ",\"devuelto\":" + (acaba ? "null" : devuelto) + "," + visto + "}");
    }

    private List<String> variables(StackFrame marco) {
        List<String> datos = new ArrayList<>();
        ObjectReference propio = marco.thisObject();
        Method metodo = marco.location().method();
        if (propio != null && !esLambda(metodo)) {
            datos.add(variable("this", lineaDeCabecera(metodo), valorDe(propio, nombreDeClase(metodo.declaringType()))));
        }
        try {
            Map<Integer, List<String>> porLinea = new TreeMap<>();
            for (LocalVariable una : marco.visibleVariables()) {
                int linea = lineaDe(una, metodo);
                String tipo = una.genericSignature() == null ? nombreDeTipo(una.typeName()) : deLaFirma(una.genericSignature());
                porLinea.computeIfAbsent(linea, nueva -> new ArrayList<>())
                        .add(variable(una.name(), linea, valorDe(marco.getValue(una), tipo)));
            }
            porLinea.values().forEach(datos::addAll);
        } catch (AbsentInformationException sinVariables) {
            problema = "falta la información de depuración: compila con «javac -g»";
        }
        return datos;
    }

    private static String variable(String nombre, int linea, String valor) {
        return "{\"nombre\":" + texto(nombre) + ",\"linea\":" + linea + ",\"valor\":" + valor + "}";
    }

    private final Map<String, Integer> declaradas = new HashMap<>();

    /** Una variable vale desde la instrucción que sigue a la que le da valor, y esa está en la línea que la declara. */
    private int lineaDe(LocalVariable una, Method metodo) {
        if (una.isArgument()) {
            return lineaDeCabecera(metodo);
        }
        Location desde = desdeDonde(una);
        int linea = 0;
        try {
            for (Location lugar : metodo.allLineLocations()) {
                if (lugar.codeIndex() < desde.codeIndex()) {
                    linea = lugar.lineNumber();
                }
            }
        } catch (AbsentInformationException sinLineas) {
            return lineaDeCabecera(metodo);
        }
        return linea == 0 ? desde.lineNumber() : linea;
    }

    /** Dónde empieza a valer una variable. La interfaz de depuración lo sabe, pero no tiene ningún método que lo diga. */
    private static Location desdeDonde(LocalVariable una) {
        try {
            var campo = una.getClass().getDeclaredField("scopeStart");
            campo.setAccessible(true);
            return (Location) campo.get(una);
        } catch (ReflectiveOperationException error) {
            throw new IllegalStateException("este JDK guarda de otra manera dónde vale una variable", error);
        }
    }

    /** La línea en la que se escribe el nombre de una función: la máquina solo sabe dónde empieza su cuerpo. */
    private int lineaDeCabecera(Method metodo) {
        return declaradas.computeIfAbsent(metodo.declaringType().name() + metodo.name() + metodo.signature(), nuevo -> {
            int primera = metodo.location().lineNumber();
            String nombre = metodo.isConstructor() ? nombreDeClase(metodo.declaringType()) : metodo.name();
            Pattern cabecera = Pattern.compile("\\b" + Pattern.quote(nombre) + "\\s*[({]");
            try {
                List<String> fuente = Files.readAllLines(Path.of(archivoDe(metodo.declaringType())));
                for (int linea = primera; linea > 0 && !esLambda(metodo); linea--) {
                    if (cabecera.matcher(fuente.get(linea - 1)).find()) {
                        return linea;
                    }
                }
            } catch (IOException sinFuente) {
                return primera;
            }
            return primera;
        });
    }

    // — Escribir ———————————————————————————————————————————————————————————————————————

    private String leerSalida() {
        try {
            return new String(Files.readAllBytes(salida), StandardCharsets.UTF_8);
        } catch (IOException error) {
            return "";
        }
    }

    /** Un texto como lo escribiría quien programa. */
    private static String entreComillas(String dentro, char comilla) {
        StringBuilder escrito = new StringBuilder().append(comilla);
        for (char letra : dentro.toCharArray()) {
            switch (letra) {
                case '\n' -> escrito.append("\\n");
                case '\t' -> escrito.append("\\t");
                case '\r' -> escrito.append("\\r");
                case '\\' -> escrito.append("\\\\");
                default -> {
                    if (letra == comilla) {
                        escrito.append('\\').append(letra);
                    } else if (letra < ' ') {
                        escrito.append(String.format("\\u%04x", (int) letra));
                    } else {
                        escrito.append(letra);
                    }
                }
            }
        }
        return escrito.append(comilla).toString();
    }

    /** Un texto en JSON. */
    private static String texto(String dentro) {
        StringBuilder escrito = new StringBuilder("\"");
        for (char letra : dentro.toCharArray()) {
            if (letra == '"' || letra == '\\') {
                escrito.append('\\').append(letra);
            } else if (letra < ' ' || Character.isSurrogate(letra)) {
                escrito.append(String.format("\\u%04x", (int) letra));
            } else {
                escrito.append(letra);
            }
        }
        return escrito.append('"').toString();
    }
}
