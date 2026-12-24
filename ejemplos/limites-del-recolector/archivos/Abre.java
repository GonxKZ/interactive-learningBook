import java.io.FileInputStream;
import java.io.IOException;

class Abre {
    // region: abre
    static int lee(String nombre) throws IOException {
        var archivo = new FileInputStream(nombre);
        return archivo.read();
    }
    // endregion

    // region: mil
    public static void main(String[] args) {
        int abiertos = 0;
        try {
            for (; abiertos < 1000; abiertos++) lee("saludo.txt");
            System.out.println("abiertos los 1000");
        } catch (IOException e) {
            System.out.println("abiertos " + abiertos + ", y el siguiente falla: " + e.getMessage());
        }
    }
    // endregion
}
