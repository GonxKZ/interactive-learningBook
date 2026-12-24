class Producto {
    static float producto(float[] x) {
        float s = 1;
        for (int i = 0; i < x.length; i++)
            s *= x[i];
        return s;
    }
}
