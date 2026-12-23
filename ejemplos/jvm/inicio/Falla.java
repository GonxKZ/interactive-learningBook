class Ajustes {
    // region: ajustes
    static final int HILOS = Integer.parseInt(System.getProperty("hilos"));
    // endregion

    static int hilos() { return HILOS; }
}

public class Falla {
    // region: principal
    public static void main(String[] args) {
        for (int vez = 1; vez <= 2; vez++) {
            try {
                System.out.println(Ajustes.hilos());
            } catch (Throwable e) {
                System.out.println(vez + ": " + e + "\n   por " + e.getCause());
            }
        }
    }
    // endregion
}
