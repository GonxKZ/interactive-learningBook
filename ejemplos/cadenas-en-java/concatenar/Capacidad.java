public class Capacidad {
    public static void main(String[] args) {
        // region: uso
        StringBuilder s = new StringBuilder();
        int sitio = 0;
        for (int letras = 0; letras <= 1000; letras++) {
            if (s.capacity() != sitio) {
                sitio = s.capacity();
                System.out.print(sitio + " ");
            }
            s.append('x');
        }
        System.out.println();
        // endregion
    }
}
