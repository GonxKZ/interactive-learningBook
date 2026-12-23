class Masas {
    record Particula(double x, double masa) {}

    public static void main(String[] args) {
        Particula[] todas = {
            new Particula(0, 1.5), new Particula(3, 2), new Particula(8, 0.5)
        };
        double suma = 0;
        for (Particula una : todas) {
            suma += una.masa();
        }
        System.out.println(suma);
    }
}
