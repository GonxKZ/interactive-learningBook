import java.io.IOException;
import java.net.*;

/** Se interrumpe a un hilo que espera un mensaje de la red que no va a llegar. */
public class Red {
    // region: lee
    static void lee(Socket conexion) {
        try {
            conexion.getInputStream().read();
        } catch (IOException e) {
            System.out.println("  salta " + e);
        }
    }
    // endregion

    // region: prueba
    static void prueba(String clase, Thread.Builder constructor, int puerto) throws Exception {
        try (Socket conexion = new Socket("localhost", puerto)) {
            Thread hilo = constructor.start(() -> lee(conexion));
            Thread.sleep(200);
            hilo.interrupt();
            hilo.join(1000);
            System.out.println(clase + ": " + (hilo.isAlive() ? "un segundo después sigue esperando" : "ha terminado")
                + ", y la conexión está " + (conexion.isClosed() ? "cerrada" : "abierta"));
            conexion.close();
            hilo.join();
        }
    }
    // endregion

    public static void main(String[] args) throws Exception {
        try (var callado = new ServerSocket(0)) {
            prueba("hilo virtual", Thread.ofVirtual(), callado.getLocalPort());
            prueba("hilo del sistema", Thread.ofPlatform().daemon(), callado.getLocalPort());
        }
    }
}
