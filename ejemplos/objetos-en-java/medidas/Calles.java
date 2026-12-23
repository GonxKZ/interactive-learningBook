public class Calles {
    static final int N = 1_000_000;

    // region: clase
    static class Tramo {
        int origen, destino;
        float metros;
        boolean cortado;
    }
    // endregion

    static Object enObjetos() {
        Tramo[] todos = new Tramo[N];
        for (int i = 0; i < N; i++) {
            todos[i] = new Tramo();
        }
        return todos;
    }

    // region: columnas
    static class Tramos {
        final int[] origen = new int[N];
        final int[] destino = new int[N];
        final float[] metros = new float[N];
        final boolean[] cortado = new boolean[N];
    }
    // endregion

    public static void main(String[] args) {
        System.out.println("un objeto cada tramo: " + Medida.bytes(Calles::enObjetos));
        System.out.println("un array cada campo:  " + Medida.bytes(Tramos::new));
    }
}
