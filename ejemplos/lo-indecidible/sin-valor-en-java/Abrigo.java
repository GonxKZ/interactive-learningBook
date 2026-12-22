class Abrigo {
    static int abrigo(int grados) {
        int capas;
        if (grados < 15) {
            capas = 2;
        }
        if (grados < 15) {
            return capas;
        }
        return 0;
    }

    public static void main(String[] args) {
        System.out.println("abrigo(8) = " + abrigo(8));
    }
}
