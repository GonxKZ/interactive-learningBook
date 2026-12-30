import java.io.*;

public class Cuenta {
    public static void main(String[] args) throws IOException {
        // region: cuenta
        InputStream datos = new FileInputStream("datos.bin");
        if (args.length > 0) datos = new BufferedInputStream(datos);
        int cuantos = 0;
        while (datos.read() != -1) cuantos++;
        // endregion
        System.out.println(cuantos + " bytes");
        datos.close();
    }
}
