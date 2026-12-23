import com.sun.source.tree.*;
import com.sun.source.util.JavacTask;
import com.sun.source.util.SourcePositions;
import com.sun.source.util.TreeScanner;
import com.sun.source.util.Trees;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import javax.tools.JavaCompiler;
import javax.tools.ToolProvider;

/**
 * Lo que hay escrito en un archivo de Java, según el analizador del propio javac.
 *
 * <pre>java ArbolDeJava.java Suma.java arbol.txt</pre>
 *
 * Escribe una línea por nodo, separando con tabuladores cuántos nodos lo contienen, su clase, qué papel hace en el que
 * lo contiene, dónde empieza y dónde acaba, dónde acaba su cabecera (o -1 si no abre ningún bloque) y su nombre. Las
 * posiciones cuentan letras desde 0.
 */
final class ArbolDeJava extends TreeScanner<Void, Void> {
    private final CompilationUnitTree unidad;
    private final SourcePositions posiciones;
    private final String codigo;
    private final List<String> lineas = new ArrayList<>();
    private final Deque<String> clases = new ArrayDeque<>();
    private final Map<Tree, String> papeles = new IdentityHashMap<>();
    private int dentroDe;

    private ArbolDeJava(CompilationUnitTree unidad, SourcePositions posiciones, String codigo) {
        this.unidad = unidad;
        this.posiciones = posiciones;
        this.codigo = codigo;
    }

    public static void main(String[] argumentos) throws Exception {
        JavaCompiler javac = ToolProvider.getSystemJavaCompiler();
        var archivos = javac.getStandardFileManager(null, null, null);
        JavacTask tarea = (JavacTask) javac.getTask(null, archivos, null, null, null, archivos.getJavaFileObjects(argumentos[0]));
        ArbolDeJava lector = null;
        for (CompilationUnitTree unidad : tarea.parse()) {
            lector = new ArbolDeJava(unidad, Trees.instance(tarea).getSourcePositions(), unidad.getSourceFile().getCharContent(true).toString());
            lector.scan(unidad, null);
        }
        Files.write(Path.of(argumentos[1]), lector == null ? List.of() : lector.lineas);
    }

    @Override
    public Void scan(Tree nodo, Void nada) {
        if (nodo == null) {
            return null;
        }
        repartirPapeles(nodo);
        long desde = posiciones.getStartPosition(unidad, nodo);
        long hasta = posiciones.getEndPosition(unidad, nodo);
        // Lo que no está escrito, como el tipo de «var», no tiene sitio.
        boolean escrito = desde >= 0 && hasta > desde;
        if (escrito) {
            lineas.add(String.join("\t", String.valueOf(dentroDe), nodo.getKind().name(), papeles.getOrDefault(nodo, ""),
                    String.valueOf(desde), String.valueOf(hasta), String.valueOf(cabecera(nodo, desde)), nombre(nodo)));
            dentroDe++;
        }
        super.scan(nodo, nada);
        if (escrito) {
            dentroDe--;
        }
        return null;
    }

    private void repartirPapeles(Tree nodo) {
        switch (nodo) {
            case MethodInvocationTree llamada -> llamada.getArguments().forEach(uno -> papeles.put(uno, "argumento"));
            case NewClassTree nuevo -> nuevo.getArguments().forEach(uno -> papeles.put(uno, "argumento"));
            case NewArrayTree nuevo -> {
                nuevo.getDimensions().forEach(una -> papeles.put(una, "dimension"));
                if (nuevo.getInitializers() != null) {
                    nuevo.getInitializers().forEach(uno -> papeles.put(uno, "elemento"));
                }
            }
            case VariableTree variable when variable.getInitializer() != null -> papeles.put(variable.getInitializer(), "valor");
            case EnhancedForLoopTree bucle -> papeles.put(bucle.getExpression(), "recorrido");
            case CaseTree caso when caso.getBody() != null -> papeles.put(caso.getBody(), "cuerpo");
            case LambdaExpressionTree lambda -> papeles.put(lambda.getBody(), "cuerpo");
            case TypeCastTree molde -> papeles.put(molde.getExpression(), "valor");
            case InstanceOfTree pregunta -> papeles.put(pregunta.getExpression(), "valor");
            default -> { }
        }
    }

    @Override
    public Void visitClass(ClassTree clase, Void nada) {
        clases.push(clases.isEmpty() ? clase.getSimpleName().toString() : clases.peek() + "$" + clase.getSimpleName());
        super.visitClass(clase, nada);
        clases.pop();
        return null;
    }

    /** Hasta dónde llega lo que va delante de un bloque: «for (…)», «if (…)», «static int suma(int[] v)». */
    private long cabecera(Tree nodo, long desde) {
        Tree cuerpo = switch (nodo) {
            case MethodTree metodo -> metodo.getBody();
            case ForLoopTree bucle -> bucle.getStatement();
            case EnhancedForLoopTree bucle -> bucle.getStatement();
            case WhileLoopTree bucle -> bucle.getStatement();
            case DoWhileLoopTree bucle -> bucle.getStatement();
            case IfTree si -> si.getThenStatement();
            case TryTree intento -> intento.getBlock();
            case CatchTree atrapa -> atrapa.getBlock();
            case SynchronizedTree bloque -> bloque.getBlock();
            case LabeledStatementTree etiqueta -> etiqueta.getStatement();
            // La de una constante de una enumeración empieza en su nombre, y ahí no hay ningún «new».
            case NewClassTree nuevo when posiciones.getStartPosition(unidad, nuevo.getClassBody()) > desde -> nuevo.getClassBody();
            case LambdaExpressionTree lambda when lambda.getBody() instanceof BlockTree -> lambda.getBody();
            default -> null;
        };
        long hasta;
        if (cuerpo != null) {
            hasta = posiciones.getStartPosition(unidad, cuerpo);
        } else if (nodo instanceof ClassTree || nodo instanceof SwitchTree || nodo instanceof SwitchExpressionTree) {
            hasta = codigo.indexOf('{', (int) finalDeLoSuyo(nodo, desde));
        } else {
            return -1;
        }
        while (hasta > desde && Character.isWhitespace(codigo.charAt((int) hasta - 1))) {
            hasta--;
        }
        return hasta;
    }

    /** El final de lo último que va antes de la llave: así no estorba una llave dentro de una anotación. */
    private long finalDeLoSuyo(Tree nodo, long desde) {
        Tree ultimo = switch (nodo) {
            case SwitchTree eleccion -> eleccion.getExpression();
            case SwitchExpressionTree eleccion -> eleccion.getExpression();
            case ClassTree clase when !clase.getImplementsClause().isEmpty() -> clase.getImplementsClause().getLast();
            case ClassTree clase when clase.getExtendsClause() != null -> clase.getExtendsClause();
            case ClassTree clase -> clase.getModifiers();
            default -> null;
        };
        return ultimo == null ? desde : Math.max(desde, posiciones.getEndPosition(unidad, ultimo));
    }

    /** Lo que hace falta para reconocer un nodo: el nombre de una variable, el valor de un número, el método que se llama. */
    private String nombre(Tree nodo) {
        String suyo = switch (nodo) {
            case ClassTree clase -> clases.isEmpty() ? clase.getSimpleName().toString() : clases.peek() + "$" + clase.getSimpleName();
            case MethodTree metodo -> clases.peek() + " " + metodo.getName() + " " + metodo.getParameters().size();
            case VariableTree variable -> variable.getName().toString();
            case IdentifierTree nombre -> nombre.getName().toString();
            case MemberSelectTree miembro -> miembro.getIdentifier().toString();
            case MethodInvocationTree llamada -> ultimoNombre(llamada.getMethodSelect());
            case NewClassTree nuevo -> ultimoNombre(nuevo.getIdentifier());
            case LiteralTree valor when valor.getValue() instanceof Character letra -> String.valueOf((int) letra);
            case LiteralTree valor when valor.getValue() instanceof Boolean cierto -> cierto ? "1" : "0";
            case LiteralTree valor -> String.valueOf(valor.getValue());
            case AssignmentTree asigna -> ultimoNombre(asigna.getVariable());
            case CompoundAssignmentTree asigna -> ultimoNombre(asigna.getVariable());
            case UnaryTree uno -> ultimoNombre(uno.getExpression());
            default -> "";
        };
        return suyo.replace("\\", "\\\\").replace("\n", "\\n").replace("\t", "\\t").replace("\r", "\\r");
    }

    private static String ultimoNombre(Tree nodo) {
        return switch (nodo) {
            case IdentifierTree nombre -> nombre.getName().toString();
            case MemberSelectTree miembro -> miembro.getIdentifier().toString();
            case ParameterizedTypeTree tipo -> ultimoNombre(tipo.getType());
            case ParenthesizedTree dentro -> ultimoNombre(dentro.getExpression());
            default -> "";
        };
    }
}
