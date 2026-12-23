import java.io.*;

public class Olvida {
    public static void main(String[] args) throws IOException {
        // region: olvida
        Writer notas = new BufferedWriter(new OutputStreamWriter(new FileOutputStream("notas.txt")));
        notas.write("comprar pan");
        System.out.println("escrito");
        // endregion
    }
}
