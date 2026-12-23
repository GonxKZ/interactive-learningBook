interface Figura {
    double area();
    String nombre();
}

record Cuadrado(double lado) implements Figura {
    public double area() { return lado * lado; }
}
