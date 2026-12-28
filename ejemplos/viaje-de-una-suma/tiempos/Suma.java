class Suma {
    static float suma(float[] x) {
        float s = 0;
        for (int i = 0; i < x.length; i++) s += x[i];
        return s;
    }

    public static void main(String[] args) {
        float[] x = new float[1 << 24];
        int z = 1;
        for (int i = 0; i < x.length; i++) {
            z = z * 1664525 + 1013904223;
            x[i] = (z >>> 8) * 0x1p-24f;
        }
        double primera = 0, mejor = Double.MAX_VALUE;
        float s = 0;
        for (int vez = 0; vez < 20; vez++) {
            long antes = System.nanoTime();
            s = suma(x);
            double tarda = (System.nanoTime() - antes) / 1e6;
            if (vez == 0) primera = tarda;
            mejor = Math.min(mejor, tarda);
        }
        System.out.println("Java, la primera vez              %9s ms   %s".formatted(dos(primera), (int) s + ".0"));
        System.out.println("Java, la mejor de veinte           %9s ms   %s".formatted(dos(mejor), (int) s + ".0"));
    }

    static String dos(double t) {
        return String.format(java.util.Locale.ROOT, "%.2f", t);
    }
}
