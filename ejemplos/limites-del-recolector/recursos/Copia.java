import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;

class Copia {
    // region: a-mano
    static void copia(String de, String a) throws IOException {
        FileInputStream entra = null;
        BufferedOutputStream sale = null;
        try {
            entra = new FileInputStream(de);
            sale = new BufferedOutputStream(new FileOutputStream(a));
            sale.write(entra.readAllBytes());
        } finally {
            if (sale != null) sale.close();
            if (entra != null) entra.close();
        }
    }
    // endregion

    // region: con-try
    static void copiaConTry(String de, String a) throws IOException {
        try (var entra = new FileInputStream(de);
             var sale = new BufferedOutputStream(new FileOutputStream(a))) {
            sale.write(entra.readAllBytes());
        }
    }
    // endregion

    interface Copiadora {
        void copia(String de, String a) throws IOException;
    }

    static int abiertos() {
        return new File("/proc/self/fd").list().length;
    }

    // region: main
    static void prueba(String como, Copiadora copiadora) {
        int habia = abiertos();
        for (int i = 0; i < 20; i++) {
            try {
                copiadora.copia("saludo.txt", "/dev/full");
            } catch (IOException e) {
                if (i == 0) System.out.print(como + ": " + e.getMessage());
            }
        }
        System.out.println(". Tras 20 intentos quedan abiertos " + (abiertos() - habia));
    }
    // endregion

    public static void main(String[] args) {
        prueba("con finally", Copia::copia);
        prueba("con try", Copia::copiaConTry);
    }
}
