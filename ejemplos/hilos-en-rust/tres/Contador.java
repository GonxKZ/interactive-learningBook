public class Contador {
    static int total = 0;

    public static void main(String[] args) throws InterruptedException {
        for (int intento = 0; intento < 3; intento++) {
            total = 0;
            var hilos = new Thread[4];
            for (int i = 0; i < 4; i++) {
                hilos[i] = new Thread(() -> {
                    for (int n = 0; n < 1_000_000; n++) total++;
                });
                hilos[i].start();
            }
            for (var hilo : hilos) hilo.join();
            System.out.println(total);
        }
    }
}
