public class Marcador {
    // region: cambia
    static class Cambia {
        volatile int locales, visitantes;
        void empatan() { locales++; visitantes++; }
    }
    // endregion

    // region: no-cambia
    record Fijo(int locales, int visitantes) {
        Fijo empatan() { return new Fijo(locales + 1, visitantes + 1); }
    }
    // endregion

    static volatile boolean acaba;
    static final Cambia cambia = new Cambia();
    static volatile Fijo fijo = new Fijo(0, 0);

    public static void main(String[] args) throws InterruptedException {
        // region: lee
        var escribe = new Thread(() -> {
            while (!acaba) {
                cambia.empatan();
                fijo = fijo.empatan();
            }
        });
        escribe.start();

        boolean descuadre = false;
        while (!descuadre) {
            int l = cambia.locales, v = cambia.visitantes;
            descuadre = l != v;
        }
        System.out.println("el que cambia se ha visto descuadrado");

        descuadre = false;
        for (int i = 0; i < 20_000_000; i++) {
            var f = fijo;
            descuadre |= f.locales() != f.visitantes();
        }
        System.out.println("el fijo se ha visto descuadrado en veinte millones de lecturas: " + descuadre);
        acaba = true;
        escribe.join();
        // endregion
    }
}
