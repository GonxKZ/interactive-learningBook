public class Biblioteca {
    record Libro(int paginas) {}

    static int largo(Libro[] libros, int minimo) {
        int cuantos = 0;
        for (Libro libro : libros) {
            if (libro.paginas() > minimo) cuantos++;
        }
        return cuantos;
    }

    public static void main(String[] args) {
        Libro[] libros = new Libro[1000];
        for (int i = 0; i < 1000; i++) libros[i] = new Libro(i);
        long total = 0;
        for (int vez = 0; vez < 20_000; vez++) total += largo(libros, 2000);
        System.out.println(total);
        System.out.println(largo(libros, 500));
    }
}
