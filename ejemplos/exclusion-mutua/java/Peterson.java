class Peterson {
    static volatile boolean banderaA, banderaB;
    static volatile int turno;
    static int contador;

    static void a(int veces) {
        for (int i = 0; i < veces; i++) {
            banderaA = true;
            turno = 1;
            while (banderaB && turno == 1) {}
            contador++;
            banderaA = false;
        }
    }

    static void b(int veces) {
        for (int i = 0; i < veces; i++) {
            banderaB = true;
            turno = 0;
            while (banderaA && turno == 0) {}
            contador++;
            banderaB = false;
        }
    }

    public static void main(String[] argumentos) throws InterruptedException {
        int veces = 5_000_000;
        var a = new Thread(() -> a(veces));
        var b = new Thread(() -> b(veces));
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println("faltan " + (2 * veces - contador));
    }
}
