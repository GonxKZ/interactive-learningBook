class Casilla {
    static int di(String lado, int n) {
        System.out.print(lado + " ");
        return n;
    }

    public static void main(String[] args) {
        int[] v = {7, 7, 7};
        v[di("izquierda", 0)] = di("derecha", 1);
        System.out.println();
    }
}
