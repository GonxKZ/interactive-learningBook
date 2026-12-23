import java.util.ArrayList;
import java.util.List;

class NoVale {
    static void meter(List<? extends Number> numeros) {
        numeros.add(7);
    }

    public static void main(String[] args) {
        List<Number> numeros = new ArrayList<Integer>();
    }
}
