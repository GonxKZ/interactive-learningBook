class Suma {
    public static void main(String[] args) {
        float[] x = new float[1 << 24];
        int z = 1;
        for (int i = 0; i < x.length; i++) {
            z = z * 1664525 + 1013904223;
            x[i] = (z >>> 8) * 0x1p-24f;
        }
        // region: suma
        float s = 0;
        for (int i = 0; i < x.length; i++) s += x[i];
        // endregion
        System.out.println("Java     %-18s %08x".formatted((int) s + ".0", Float.floatToIntBits(s)));
    }
}
