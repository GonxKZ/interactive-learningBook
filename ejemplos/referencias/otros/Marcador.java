class Nota {
    int valor;
    Nota(int valor) { this.valor = valor; }
}

class Marcador {
    public static void main(String[] args) {
        Nota casa = new Nota(10), visita = new Nota(20);
        Nota marcador = casa;
        marcador = visita;
        System.out.println(casa.valor + " " + marcador.valor);
    }
}
