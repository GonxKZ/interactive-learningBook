import java.util.Iterator;

class DosNext implements Iterator {
    private int quedan = 3;

    public boolean hasNext() { return quedan > 0; }

    // region: dos
    public Integer next() { return quedan--; }

    public Object next() { return this.next(); }
    // endregion
}
