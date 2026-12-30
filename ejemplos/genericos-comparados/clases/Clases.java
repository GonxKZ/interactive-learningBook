import java.util.ArrayList;

class Pila<T> { ArrayList<T> datos = new ArrayList<>(); }

class Clases {
    public static void main(String[] args) {
        Pila<Integer> notas = new Pila<>();
        Pila<String> nombres = new Pila<>();
        Object una = notas, otra = nombres;
        System.out.println(una.getClass() == otra.getClass());
    }
}
