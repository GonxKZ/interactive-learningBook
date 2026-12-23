import java.util.Arrays;

public class Parecidos {
    // region: metodos
    static void reasigna(Particula p) {
        p = new Particula(99);
        p.x = p.x + 1;
    }

    static void dobla(int[] v) {
        for (int i = 0; i < v.length; i++) {
            v[i] = 2 * v[i];
        }
    }

    static void suma(Integer n) {
        n++;
    }

    static void saluda(String s) {
        s = s + ", hola";
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        Particula a = new Particula(10);
        reasigna(a);
        System.out.println("reasigna: " + a.x);

        int[] v = { 1, 2, 3 };
        dobla(v);
        System.out.println("dobla:    " + Arrays.toString(v));

        Integer n = 5;
        suma(n);
        System.out.println("suma:     " + n);

        String s = "Ada";
        saluda(s);
        System.out.println("saluda:   " + s);
        // endregion
    }
}
