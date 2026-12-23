import java.io.*;

public class Corta {
    public static void main(String[] args) throws IOException {
        // region: corta
        InputStream datos = new FileInputStream("datos.bin");
        int cuantos = 0;
        byte b;
        while ((b = (byte) datos.read()) != -1) cuantos++;
        System.out.println(cuantos);
        // endregion
        datos.close();
    }
}
