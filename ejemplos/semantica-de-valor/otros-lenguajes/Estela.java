import java.util.ArrayList;
import java.util.List;

class Estela {
    public static void main(String[] args) {
        // region: copiar
        var real = new ArrayList<>(List.of(10.0, 9.5, 8.1));
        var prueba = real;
        prueba.set(2, 99.0);
        System.out.println("real " + real.get(2) + ", prueba " + prueba.get(2));

        var otra = new ArrayList<>(real);
        otra.set(2, 0.0);
        System.out.println("real " + real.get(2) + ", otra " + otra.get(2));
        // endregion
    }
}
