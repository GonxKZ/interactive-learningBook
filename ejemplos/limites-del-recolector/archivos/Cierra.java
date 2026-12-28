import java.io.FileInputStream;
import java.io.IOException;

class Cierra {
    // region: cierra
    static int lee(String nombre) throws IOException {
        try (var archivo = new FileInputStream(nombre)) {
            return archivo.read();
        }
    }
    // endregion

    public static void main(String[] args) throws IOException {
        for (int i = 0; i < 1000; i++) lee("saludo.txt");
        System.out.println("abiertos los 1000");
    }
}
