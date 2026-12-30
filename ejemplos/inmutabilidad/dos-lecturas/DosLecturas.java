public class DosLecturas {
    record Marcador(int locales, int visitantes) {
        Marcador unGolCadaUno() {
            return new Marcador(locales + 1, visitantes + 1);
        }
    }

    static volatile Marcador fijo = new Marcador(0, 0);
    static volatile boolean acaba;

    // region: lee
    static boolean leyendoDos() {
        return fijo.locales() == fijo.visitantes();
    }

    static boolean leyendoUna() {
        var este = fijo;
        return este.locales() == este.visitantes();
    }
    // endregion

    public static void main(String[] args) throws InterruptedException {
        var escribe = new Thread(() -> {
            while (!acaba) fijo = fijo.unGolCadaUno();
        });
        escribe.start();

        boolean iguales = true;
        for (int i = 0; i < 20_000_000; i++) iguales &= leyendoUna();
        System.out.println("con una lectura, " + (iguales ? "iguales veinte millones de veces" : "distintos"));

        for (int i = 0; i < 20_000_000 && iguales; i++) iguales = leyendoDos();
        System.out.println("con dos, " + (iguales ? "iguales también" : "distintos"));

        acaba = true;
        escribe.join();
    }
}
