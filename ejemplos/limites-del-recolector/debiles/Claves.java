import java.util.WeakHashMap;

class Claves {
    // region: claves
    public static void main(String[] args) throws InterruptedException {
        var lugares = new WeakHashMap<Object, String>();
        lugares.put("cala", "Cádiz");
        lugares.put(new String("faro"), "Cádiz");
        lugares.put(7, "Cádiz");
        lugares.put(700, "Cádiz");
        System.gc();
        Thread.sleep(100);
        System.out.println("quedan " + lugares.keySet());
    }
    // endregion
}
