import java.util.concurrent.atomic.AtomicReference;

public class Goles {
    record Marcador(int locales, int visitantes) {
        Marcador gol() { return new Marcador(locales + 1, visitantes); }
    }

    // region: suma
    static volatile Marcador suelto = new Marcador(0, 0);
    static final AtomicReference<Marcador> cuidado = new AtomicReference<>(new Marcador(0, 0));

    public static void main(String[] args) throws InterruptedException {
        Runnable marca = () -> {
            for (int i = 0; i < 1_000_000; i++) {
                suelto = suelto.gol();
                cuidado.updateAndGet(Marcador::gol);
            }
        };
        // endregion
        var a = new Thread(marca);
        var b = new Thread(marca);
        a.start(); b.start();
        a.join(); b.join();
        System.out.println("goles marcados: 2000000");
        System.out.println("con una variable: " + (suelto.locales() < 2_000_000 ? "faltan" : "están todos"));
        System.out.println("con updateAndGet: " + cuidado.get().locales());
    }
}
