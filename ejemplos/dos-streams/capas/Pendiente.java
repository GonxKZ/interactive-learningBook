import java.io.*;
import java.nio.file.*;

public class Pendiente {
    // region: chivato
    static class Chivato extends FilterOutputStream {
        Chivato(OutputStream otro) {
            super(otro);
        }

        @Override
        public void close() throws IOException {
            System.out.println("cierran al de dentro");
            super.close();
        }
    }
    // endregion

    static void mide(String cuando) throws IOException {
        System.out.println(cuando + ": " + Files.size(Path.of("notas.txt")) + " bytes en el archivo");
    }

    public static void main(String[] args) throws IOException {
        // region: pendiente
        Writer notas = new BufferedWriter(new OutputStreamWriter(new Chivato(new FileOutputStream("notas.txt"))));
        notas.write("comprar pan");
        mide("después de escribir");
        notas.close();
        mide("después de cerrar");
        // endregion
    }
}
