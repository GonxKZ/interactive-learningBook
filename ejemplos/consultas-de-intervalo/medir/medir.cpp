#include <algorithm>
#include <cstdio>
#include <cstring>
#include <random>

#include "ciclos.h"
#include "arboles.h"

static std::mt19937 azar(29);
static std::vector<int> donde(4096);
static volatile int visto;
static double ciclo;

// Ciclos por operación en la mejor de muchas tandas de 4096. Cada tanda
// saca posiciones nuevas, para que el procesador no se las aprenda.
template <class Saca, class Haz>
static double mide(int tandas, Saca saca, Haz haz) {
    double menor = 1e18;
    for (int tanda = 0; tanda < tandas; tanda++) {
        for (int &k : donde)
            k = saca();
        double antes = nanosegundos();
        for (int k : donde)
            haz(k);
        menor = std::min(menor, nanosegundos() - antes);
    }
    return menor / donde.size() / ciclo;
}

template <class Arbol>
static void prueba(const char *nombre, int n) {
    Arbol t(n);
    auto saca = [&] { return int(azar() % n); };
    double cambia = mide(1000, saca, [&](int k) { t.cambia(k, k & 7); });
    int total = 0;
    double suma = mide(1000, saca, [&](int k) { total += t.hasta(k); });
    visto = total;
    printf("  %-22s %8.0f %8.0f\n", nombre, cambia, suma);
}

// region: las-primeras
// Se cambian solo las 256 primeras de un árbol cada vez más grande.
static void las_primeras() {
    printf("               líneas en el            con\n");
    printf("casillas pasos mismo conjunto Fenwick huecos\n");
    for (int p = 14; p <= 22; p++) {
        Fenwick f(1 << p);
        ConHuecos h(1 << p);
        auto saca = [] { return int(azar() % 256); };
        double uno = mide(2000, saca, [&](int k) { f.cambia(k, 1); });
        double otro = mide(2000, saca, [&](int k) { h.cambia(k, 1); });
        printf("    2^%d %5d %14d %7.0f %6.0f\n",
               p, p - 7, p - 9, uno, otro);
    }
}
// endregion

static int vueltas(int k, int n) {
    int van = 0;
    for (k++; k <= n; k += k & -k)
        van++;
    return van;
}

static void las_mismas_vueltas() {
    const int n = 1024;
    Fenwick f(n);
    auto cambia = [&](int k) { f.cambia(k, 1); };
    printf("1024 casillas, ciclos por cambio\n");
    double igual = mide(9000, [&] { return int(azar() % n); }, cambia);
    printf("  posiciones al azar, 6 vueltas de media %4.0f\n", igual);
    double seis = mide(9000, [&] {
        int k;
        do
            k = azar() % n;
        while (vueltas(k, n) != 6);
        return k;
    }, cambia);
    printf("  al azar entre las que dan 6 vueltas    %4.0f\n", seis);
}

static void pequenos() {
    printf("%-22s %10s %8s\n", "ciclos", "cambiar", "sumar");
    for (int n : {64, 256, 1024, 4096, 16384}) {
        printf("%d números\n", n);
        prueba<Lista>("una lista", n);
        prueba<Fenwick>("Fenwick", n);
    }
}

int main(int cuantos, char **args) {
    ciclo = un_ciclo();
    if (cuantos > 1 && !strcmp(args[1], "primeras"))
        las_primeras();
    else if (cuantos > 1 && !strcmp(args[1], "pequenos"))
        pequenos();
    else if (cuantos > 1 && !strcmp(args[1], "vueltas"))
        las_mismas_vueltas();
    else
        for (int p : {16, 20, 24}) {
            printf("2^%d casillas, %d KiB el de Fenwick\n",
                   p, 4 << p >> 10);
            printf("  %-22s %8s %8s\n", "ciclos", "cambiar", "sumar");
            prueba<Fenwick>("Fenwick", 1 << p);
            if (cuantos > 1)
                prueba<ConHuecos>("Fenwick con huecos", 1 << p);
            prueba<Segmentos>("segmentos", 1 << p);
            prueba<SinSaltos>("segmentos sin saltos", 1 << p);
            if (cuantos > 1)
                prueba<Ancho>("nodos de 16", 1 << p);
        }
}
