public class Vuelo {
    record Vec2(double x, double y) {
        Vec2 mas(Vec2 otro) {
            return new Vec2(x + otro.x, y + otro.y);
        }

        Vec2 por(double cuanto) {
            return new Vec2(x * cuanto, y * cuanto);
        }
    }

    static final Vec2 GRAVEDAD = new Vec2(0, -1);

    // region: particula
    static class Particula {
        Vec2 sitio = new Vec2(8, 8);
        Vec2 velocidad = new Vec2(1, 0);

        void avanza(double paso) {
            velocidad = velocidad.mas(GRAVEDAD.por(paso));
            sitio = sitio.mas(velocidad.por(paso));
        }
    }
    // endregion

    public static void main(String[] args) {
        // region: vuela
        Particula[] todas = new Particula[1024];
        for (int i = 0; i < 1024; i++) todas[i] = new Particula();
        for (int paso = 0; paso < 3600; paso++) {
            for (Particula una : todas) una.avanza(0.01);
        }
        System.out.println(todas[0].sitio);
        // endregion
    }
}
