import java.util.ArrayList;
import java.util.List;

public class Cartel {
    // region: ancho
    static int ancho(List<String> titulos) {
        int ancho = 0;
        for (String titulo : titulos)
            ancho = Math.max(ancho, titulo.length());
        return ancho;
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        List<String> titulos = new ArrayList<>();
        Archivo.apunta(titulos);
        System.out.println("hay " + titulos.size());
        System.out.println(ancho(titulos));
        // endregion
    }
}
