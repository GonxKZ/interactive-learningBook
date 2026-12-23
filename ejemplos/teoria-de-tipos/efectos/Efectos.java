import java.io.IOException;

class Efectos {
    static void leer() throws IOException {
        throw new IOException("no hay disco");
    }

    static void usar() {
        leer();
    }
}
