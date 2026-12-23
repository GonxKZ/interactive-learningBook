import java.io.IOException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;

/** El servidor de saludos, con un hilo virtual por conexión. */
public class Servidor {
    // region: atiende
    static void atiende(Socket conexion) {
        try (conexion) {
            var entrada = conexion.getInputStream();
            var salida = conexion.getOutputStream();
            var trozo = new byte[100];
            String nombre = new String(trozo, 0, entrada.read(trozo));
            salida.write(("Hola, " + nombre).getBytes());
            for (int leidos; (leidos = entrada.read(trozo)) > 0; ) {
                salida.write((nombre + ": " + new String(trozo, 0, leidos)).getBytes());
            }
        } catch (IOException e) {
            System.out.println("conexión perdida: " + e.getMessage());
        }
    }
    // endregion

    // region: sirve
    static void sirve(ServerSocket servidor) throws IOException {
        while (true) {
            Socket conexion = servidor.accept();
            Thread.startVirtualThread(() -> atiende(conexion));
        }
    }
    // endregion

    static String manda(Socket enchufe, String texto) throws IOException {
        enchufe.getOutputStream().write(texto.getBytes());
        var trozo = new byte[100];
        return new String(trozo, 0, enchufe.getInputStream().read(trozo));
    }

    public static void main(String[] args) throws Exception {
        var servidor = new ServerSocket(0, 300, InetAddress.getLoopbackAddress());
        Thread.startVirtualThread(() -> {
            try {
                sirve(servidor);
            } catch (IOException e) {
                System.out.println(e.getMessage());
            }
        });
        var callados = new Socket[200];
        for (int i = 0; i < callados.length; i++) callados[i] = new Socket(servidor.getInetAddress(), servidor.getLocalPort());
        var luis = new Socket(servidor.getInetAddress(), servidor.getLocalPort());
        System.out.println("Luis: " + manda(luis, "Luis"));
        System.out.println("Luis: " + manda(luis, "sigo aquí"));
    }
}
