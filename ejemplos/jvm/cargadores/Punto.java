public class Punto {
    static int creados;

    public Punto() { creados++; }

    @Override public String toString() { return "punto número " + creados; }
}
