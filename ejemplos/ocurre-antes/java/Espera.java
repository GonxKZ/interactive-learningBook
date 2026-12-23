// Un hilo da vueltas hasta que ve la bandera. Se la levantan al segundo,
// y se le deja otro para que se entere.
class Espera {
    static boolean corriente = false;
    static volatile boolean volatil = false;
    static long vueltas = 0;

    public static void main(String[] nada) throws InterruptedException {
        var uno = new Thread(() -> { while (!corriente) vueltas++; });
        var otro = new Thread(() -> { while (!volatil) vueltas++; });
        uno.setDaemon(true);
        uno.start();
        otro.start();
        Thread.sleep(1000);
        corriente = true;
        volatil = true;
        Thread.sleep(1000);
        System.out.println("corriente  " + (uno.isAlive() ? "sigue" : "ha parado"));
        System.out.println("volatile   " + (otro.isAlive() ? "sigue" : "ha parado"));
    }
}
