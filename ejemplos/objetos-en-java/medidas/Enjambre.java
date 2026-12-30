public class Enjambre {
    static final int N = 100_000;

    // region: clase
    static class Particula {
        int id;
        float x, y;
        float vx, vy;
    }
    // endregion

    // region: maneras
    static Object enObjetos() {
        Particula[] todas = new Particula[N];
        for (int i = 0; i < N; i++) {
            todas[i] = new Particula();
        }
        return todas;
    }

    static class Particulas {
        final int[] id = new int[N];
        final float[] x = new float[N];
        final float[] y = new float[N];
        final float[] vx = new float[N];
        final float[] vy = new float[N];
    }
    // endregion

    public static void main(String[] args) {
        System.out.println("un objeto cada una:   " + Medida.bytes(Enjambre::enObjetos));
        System.out.println("un array cada campo:  " + Medida.bytes(Particulas::new));
    }
}
