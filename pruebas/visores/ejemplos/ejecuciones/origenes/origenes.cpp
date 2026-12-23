#include <cstdio>
#include <iostream>

#define DOBLE(x) ((x) * 2)
#define CAMBIA(a, b) do { int t = a; a = b; b = t; } while (0)

int fib(int n) {
    if (n < 2) return n;
    return fib(n - 1) + fib(n - 2);
}

int mayor(int a, int b) { return a > b ? a : b; }

int pares() {
    static int veces = 1;
    veces += 1;
    return veces;
}

int nones() {
    static int veces = 1;
    veces += 1;
    int copia = veces;
    return copia;
}

struct Cuenta {
    int saldo;
    void mete(int cuanto) {
        saldo += cuanto;
    }
    int doble() const { return saldo * 2; }
};

int main() {
    int a = 1, b = 1;
    a = fib(3);
    a = mayor(b, 0) + mayor(b, 0);
    for (int turno = 0; a < 5; turno = (turno + 1) % 2) {
        a += turno;
        b += DOBLE(turno);
    }
    CAMBIA(a, b);
    pares();
    a = nones();
    Cuenta cuenta = {1};
    cuenta.mete(b);
    b = cuenta.doble();
    a = 1;
    std::cout << "Paso 1: " << a << "\n";
    std::cout << mayor(a, 0) << " de " << mayor(1, a) << "\n";
    std::printf("%d%% de %d\n", a, mayor(a, 0));
    return 0;
}
