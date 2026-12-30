import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.IOException;

class Insiste {
    static int recogidas = 0;

    // region: insiste
    static FileInputStream abre(String nombre) throws IOException, InterruptedException {
        for (int intento = 0; ; intento++) {
            try {
                return new FileInputStream(nombre);
            } catch (FileNotFoundException e) {
                if (intento == 10) throw e;
                System.gc();
                recogidas++;
                Thread.sleep(1); // que al otro hilo le dé tiempo a cerrar
            }
        }
    }
    // endregion

    public static void main(String[] args) throws Exception {
        long antes = System.nanoTime();
        for (int i = 0; i < 1000; i++) abre("saludo.txt").read();
        System.out.printf("sin cerrar, los 1000 en %.0f ms, con %d recogidas%n", (System.nanoTime() - antes) / 1e6, recogidas);
        antes = System.nanoTime();
        for (int i = 0; i < 1000; i++) {
            try (var archivo = new FileInputStream("saludo.txt")) {
                archivo.read();
            }
        }
        System.out.printf("cerrando, los 1000 en %.0f ms%n", (System.nanoTime() - antes) / 1e6);
        recogidas = 0;
        try {
            abre("no-existe.txt");
        } catch (FileNotFoundException e) {
            System.out.println(e.getMessage() + ", después de " + recogidas + " recogidas");
        }
    }
}
