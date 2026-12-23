class Particulas {
    // region: paso
    record Particula(double x, double velocidad) {
        Particula mueve() {
            double nueva = x + velocidad;
            return new Particula(nueva, nueva < 0 || nueva > 1 ? -velocidad : velocidad);
        }
    }

    static void paso(Particula[] particulas) {
        for (int i = 0; i < particulas.length; i++) particulas[i] = particulas[i].mueve();
    }
    // endregion

    public static void main(String[] args) {
        var particulas = new Particula[100_000];
        for (int i = 0; i < particulas.length; i++) {
            particulas[i] = new Particula(i / 100_000.0, (i % 7 - 3) / 64.0);
        }
        for (int k = 0; k < 300; k++) paso(particulas);
        double suma = 0;
        for (var p : particulas) suma += p.x();
        System.out.printf(java.util.Locale.ROOT, "suma de las posiciones: %.6f%n", suma);
    }
}
