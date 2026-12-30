public class Quien {
    // region: principal
    public static void main(String[] args) throws Exception {
        for (Class<?> clase : new Class<?>[] {String.class, java.sql.Driver.class, Quien.class}) {
            System.out.printf("%-16s la ha cargado %s%n", clase.getName(), nombre(clase.getClassLoader()));
        }
        for (ClassLoader uno = Quien.class.getClassLoader(); uno != null; uno = uno.getParent()) {
            System.out.println(nombre(uno) + " pregunta antes a " + nombre(uno.getParent()));
        }
    }
    // endregion

    static String nombre(ClassLoader cargador) {
        return cargador == null ? "el de arranque" : cargador.getName();
    }
}
