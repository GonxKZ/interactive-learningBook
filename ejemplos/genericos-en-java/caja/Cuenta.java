import java.util.Iterator;

// region: cuenta
class Cuenta implements Iterator<Integer> {
    private int quedan = 3;

    public boolean hasNext() { return quedan > 0; }

    public Integer next() { return quedan--; }
}
// endregion
