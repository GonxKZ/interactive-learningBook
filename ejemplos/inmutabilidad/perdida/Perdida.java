import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

public class Perdida {
    public static void main(String[] args) {
        // region: pierde
        var camino = new ArrayList<>(List.of(3, 5));
        var caminos = new HashSet<List<Integer>>();
        caminos.add(camino);
        System.out.println("el hash de " + camino + " es " + camino.hashCode());

        camino.add(8);
        System.out.println("el hash de " + camino + " es " + camino.hashCode());
        System.out.println("dentro hay " + caminos);
        System.out.println("¿está [3, 5, 8]? " + caminos.contains(camino));
        System.out.println("¿está [3, 5]? " + caminos.contains(List.of(3, 5)));

        caminos.add(camino);
        System.out.println("y al volver a meterlo, " + caminos);
        // endregion
    }
}
