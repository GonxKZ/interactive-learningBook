const int siete = 7;
int contador = 42;
int cero;
thread_local int mia = 5;
thread_local int mia_cero;

int sumar(int a) {
    static int veces;
    static int paso = 10;
    int local = a + paso;
    veces++;
    return local + veces + siete + contador + cero + mia + mia_cero;
}
