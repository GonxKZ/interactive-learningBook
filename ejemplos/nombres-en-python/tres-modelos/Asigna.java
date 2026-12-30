class Particula {
    int x = 0, v = 3;
}

class Asigna {
    public static void main(String[] args) {
        Particula p = new Particula();
        Particula q = p;
        q.x = 9;
        System.out.println("p.x = " + p.x + ", q.x = " + q.x);

        int n = 5;
        int m = n;
        m = 6;
        System.out.println("n = " + n + ", m = " + m);
    }
}
