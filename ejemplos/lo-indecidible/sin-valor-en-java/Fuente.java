class Fuente {
    static int litros(int porHora) {
        int[] horas = new int[24];
        for (int h = 1; h < 24; h++) {
            horas[h] = porHora;
        }
        int suma = 0;
        for (int h = 0; h < 24; h++) {
            suma = suma + horas[h];
        }
        return suma;
    }

    public static void main(String[] args) {
        System.out.println("litros(5) = " + litros(5));
    }
}
