/** Lo que hace cada recorrido de Java de `lam-tres-modelos-de-variable`. */
class Particula {
    int x = 0, v = 3;
}

class Casos {
    static void otra() {
        Particula p = new Particula();
        Particula q = p;
        q = new Particula();
        q.x = 9;
        System.out.println("con otro new: p.x = " + p.x + ", q.x = " + q.x);
    }

    static void nadie() {
        Particula p = new Particula();
        Particula q = p;
        q = null;
        System.out.println("con null: p.x = " + p.x);
        try {
            q.x = 9;
        } catch (NullPointerException error) {
            System.out.println(error.getMessage());
        }
    }

    static void numeroEnUnObjeto() {
        Integer n = 5;
        Integer m = n;
        System.out.println("con Integer, después de m = n: " + (n == m));
        m = 6;
        System.out.println("con Integer, después de m = 6: n = " + n + ", m = " + m);
        m = null;
        try {
            int suelto = m;
        } catch (NullPointerException error) {
            System.out.println(error.getMessage());
        }
    }

    public static void main(String[] args) {
        otra();
        nadie();
        numeroEnUnObjeto();
    }
}
