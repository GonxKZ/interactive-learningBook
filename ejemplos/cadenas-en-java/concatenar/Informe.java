import java.io.StringWriter;
import java.io.Writer;
import java.io.IOException;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Informe {
    static final int LINEAS = 10_000;

    static String linea(int i) {
        return "compás " + (10_000 + i) + ", negra\n";
    }

    // region: mas
    static String conMas() {
        String todo = "";
        for (int i = 0; i < LINEAS; i++) {
            todo += linea(i);
        }
        return todo;
    }
    // endregion

    // region: builder
    static String conBuilder() {
        StringBuilder todo = new StringBuilder();
        for (int i = 0; i < LINEAS; i++) {
            todo.append(linea(i));
        }
        return todo.toString();
    }
    // endregion

    // region: escribe
    static void escribe(Writer salida) throws IOException {
        for (int i = 0; i < LINEAS; i++) {
            salida.write(linea(i));
        }
    }
    // endregion

    static Object aNinguna() {
        try {
            escribe(Writer.nullWriter());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        return null;
    }

    public static void main(String[] args) {
        System.out.println("letras:            " + conBuilder().length());
        System.out.println("solo las líneas:   " + Medida.bytes(Informe::aNinguna));
        System.out.println("con StringBuilder: " + Medida.bytes(Informe::conBuilder));
        System.out.println("con +=:            " + Medida.bytes(Informe::conMas));
    }
}
