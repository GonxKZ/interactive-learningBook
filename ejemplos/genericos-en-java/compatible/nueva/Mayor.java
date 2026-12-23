import java.util.Collection;

// region: mayor
class Mayor {
    static <T extends Object & Comparable<T>> T de(Collection<T> c) {
        T mayor = null;
        for (T otro : c)
            if (mayor == null || otro.compareTo(mayor) > 0) mayor = otro;
        return mayor;
    }
}
// endregion
