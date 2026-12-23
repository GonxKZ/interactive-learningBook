class Busca {
    public static void main(String[] args) {
        int[][] tabla = {{4, 8, 1}, {5, 7, 2}, {9, 7, 6}};
        // region: busca
        filas:
        for (int fila = 0; fila < 3; fila++) {
            for (int columna = 0; columna < 3; columna++) {
                if (tabla[fila][columna] == 7) {
                    System.out.println(fila + ", " + columna);
                    break filas;
                }
            }
        }
        // endregion
    }
}
