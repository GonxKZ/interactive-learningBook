import sun.misc.Unsafe;

class Cabecera {
    static String mira(Unsafe u, Object o) {
        long nueva = u.getLong(o, 0L);
        int hash = System.identityHashCode(o);
        long despues = u.getLong(o, 0L);
        synchronized (o) {
            return nueva + " " + hash + " " + despues;
        }
    }
}
