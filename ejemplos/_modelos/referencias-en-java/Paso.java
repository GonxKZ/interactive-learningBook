public class Paso {
    static void cambiar(StringBuilder texto) {
        // Cambia el objeto al que apuntan las dos referencias: la de aquí y la de main.
        texto.append(" mundo");
        // Solo cambia la copia local de la referencia: main no se entera.
        texto = new StringBuilder("otro");
    }

    public static void main(String[] argumentos) {
        StringBuilder saludo = new StringBuilder("hola");
        cambiar(saludo);
        System.out.println(saludo);
    }
}
