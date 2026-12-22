#include <stdio.h>

int main(void) {
    const double C = 1e-15; /* un femtofaradio */
    const double V = 1.0;   /* un voltio */

    for (double R = 1000; R <= 100000; R *= 10) {
        double paso = R * C / 100000, tiempo = 0, noventa = 0;
        double carga = 0, calor = 0;
        while (tiempo < 20 * R * C) {
            double corriente = (V - carga / C) / R;
            calor += corriente * corriente * R * paso;
            carga += corriente * paso;
            tiempo += paso;
            if (noventa == 0 && carga >= 0.9 * C * V) noventa = tiempo;
        }
        double guardada = carga * carga / (2 * C);
        printf("R = %6.0f ohmios: al 90 %% en %6.2f ps; guarda %.3f fJ y calienta %.3f fJ\n",
               R, noventa * 1e12, guardada * 1e15, calor * 1e15);
    }
}
