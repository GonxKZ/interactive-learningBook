// La distancia al cuadrado de dos partículas, con tres redondeos y con dos.
#include <math.h>
#include <stdio.h>

int main(void) {
    float dx = 0.6f, dy = 0.2f;
    // region: redondeos
    float dy2 = dy * dy;                // redondea
    float por_partes = dx * dx + dy2;   // redondea dos veces más
    float con_fma = fmaf(dx, dx, dy2);  // redondea una
    // endregion
    printf("sin redondear  %.10f\n", (double)dx * dx + (double)dy * dy);
    printf("por partes     %.10f\n", por_partes);
    printf("con FMA        %.10f\n", con_fma);
}
