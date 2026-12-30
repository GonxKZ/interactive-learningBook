import java.util.ArrayList;
import java.util.List;

class Quita {
    public static void main(String[] args) {
        List<Integer> numeros = new ArrayList<>(List.of(2, 4, 6, 7));
        for (Integer n : numeros)
            if (n % 2 == 0)
                numeros.remove(n);
        System.out.println(numeros);
    }
}
