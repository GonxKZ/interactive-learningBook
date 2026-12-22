#include <math.h>
#include <stdio.h>

struct chip {
    const char *nombre;
    int anio;
    double transistores;
};

int main(void) {
    const struct chip primero = {"8086", 1978, 29e3};
    const struct chip otros[] = {
        {"Intel386 DX", 1985, 275e3},   {"Intel486 DX", 1989, 1.2e6},
        {"Pentium", 1993, 3.1e6},       {"Pentium II", 1997, 7e6},
        {"Pentium 4", 2000, 42e6},      {"Core 2 Extreme X6800", 2006, 291e6},
        {"Core i7-965", 2008, 731e6},   {"Core i7-2600K", 2011, 995e6},
    };
    for (size_t i = 0; i < sizeof otros / sizeof otros[0]; i++) {
        double veces = log2(otros[i].transistores / primero.transistores);
        double meses = 12.0 * (otros[i].anio - primero.anio) / veces;
        printf("%d %-21s se ha duplicado %4.1f veces, una cada %2.0f meses\n",
               otros[i].anio, otros[i].nombre, veces, meses);
    }
    double prometidos = primero.transistores * pow(2, 12.0 * (2011 - 1978) / 18);
    printf("duplicando cada 18 meses, en 2011 tocaban %.0f mil millones\n", prometidos / 1e9);
}
