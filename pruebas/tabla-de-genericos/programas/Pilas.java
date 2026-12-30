import java.util.ArrayList;
class Pila<T> {
    ArrayList<T> datos = new ArrayList<>();
    void meter(T x) { datos.add(x); }
}
record Persona(String nombre, int edad) {}
class Pilas {
    public static void main(String[] args) throws Exception {
        Pila<Integer> enteros = new Pila<>(); enteros.meter(7);
        Pila<Double> decimales = new Pila<>(); decimales.meter(2.5);
        Pila<String> textos = new Pila<>(); textos.meter("Ada");
        Pila<Persona> personas = new Pila<>(); personas.meter(new Persona("Ada", 36));
        Object[] pilas = {enteros, decimales, textos, personas};
        for (int i = 0; i < 4; ++i)
            for (int j = i + 1; j < 4; ++j) {
                var uno = pilas[i].getClass().getDeclaredMethod("meter", Object.class);
                var otro = pilas[j].getClass().getDeclaredMethod("meter", Object.class);
                System.out.println(i + " " + j + (uno.equals(otro) ? " mismo" : " otro")
                    + (pilas[i].getClass() == pilas[j].getClass() ? " misma" : " otra"));
            }
        System.out.println("se llama " + enteros.getClass().getTypeName());
    }
}
