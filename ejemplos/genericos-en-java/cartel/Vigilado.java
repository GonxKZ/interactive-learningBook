import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Vigilado {
    public static void main(String[] args) {
        // region: uso
        List<String> titulos =
            Collections.checkedList(new ArrayList<>(), String.class);
        Archivo.apunta(titulos);
        // endregion
        System.out.println(Cartel.ancho(titulos));
    }
}
