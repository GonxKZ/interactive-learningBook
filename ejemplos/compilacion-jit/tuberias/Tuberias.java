import java.util.List;
import java.util.stream.IntStream;

public class Tuberias {
    record Particula(double velocidad) {
        double energia() {
            return velocidad * velocidad / 2;
        }
    }

    // region: energia
    static double energia(List<Particula> todas) {
        return todas.stream().mapToDouble(p -> p.energia()).sum();
    }
    // endregion

    // region: otras
    static double otras(List<Particula> todas) {
        return todas.stream().mapToDouble(p -> p.velocidad()).sum()
            + todas.stream().mapToDouble(p -> -p.velocidad()).max().getAsDouble()
            + todas.stream().mapToDouble(p -> p.velocidad() + 1).filter(v -> v > 3).count();
    }
    // endregion

    public static void main(String[] args) {
        List<Particula> todas = IntStream.range(0, 1000).mapToObj(i -> new Particula(i)).toList();
        double total = 0;
        if (args.length > 0) for (int vez = 0; vez < 20_000; vez++) total += otras(todas);
        for (int vez = 0; vez < 20_000; vez++) total += energia(todas);
        System.out.println(total);
    }
}
