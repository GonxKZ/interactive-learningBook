public class Dos {
    // region: principal
    public static void main(String[] args) throws Exception {
        Class<?> uno = new Propio("uno", "Punto").loadClass("Punto");
        Class<?> otro = new Propio("otro", "Punto").loadClass("Punto");
        System.out.println("se llaman igual: " + uno.getName().equals(otro.getName()));
        System.out.println("son la misma:    " + (uno == otro));

        uno.getConstructor().newInstance();
        System.out.println(uno.getConstructor().newInstance());
        Object p = otro.getConstructor().newInstance();
        System.out.println(p);
        System.out.println(uno.cast(p));
    }
    // endregion
}
