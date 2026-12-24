import java.util.Collection;
import java.util.Iterator;

class Mayor {
    static Object de(Collection c) {
        Iterator i = c.iterator();
        Object mayor = i.next();
        while (i.hasNext()) {
            Object otro = i.next();
            if (((Comparable) otro).compareTo(mayor) > 0) mayor = otro;
        }
        return mayor;
    }
}
