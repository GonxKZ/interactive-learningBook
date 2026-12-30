public class Mezcla {
    public static void main(String[] args) {
        String[] nombres = { "azul", "rojo" };
        Object[] cosas = nombres;
        cosas[0] = "verde";
        System.out.println(nombres[0]);
        cosas[1] = 5;
        System.out.println(nombres[1]);
    }
}
