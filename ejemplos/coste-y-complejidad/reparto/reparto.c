// Repartir cajas entre dos camiones para que lleven el mismo peso, probando todos los repartos.
#include <stdio.h>

// region: probar
long repartos = 0;

// ¿Se pueden colocar las cajas desde la i en adelante y acabar con los dos camiones igualados?
int probar(const int peso[], int n, int i, int diferencia) {
  if (i == n) {
    repartos++;
    return diferencia == 0;
  }
  return probar(peso, n, i + 1, diferencia + peso[i]) ||
         probar(peso, n, i + 1, diferencia - peso[i]);
}
// endregion

int main(void) {
  // Una caja pesa más que todas las demás juntas, así que no hay reparto que valga.
  for (int n = 10; n <= 28; n += 3) {
    int peso[28];
    peso[0] = 1000;
    for (int i = 1; i < n; i++) {
      peso[i] = 2 * i;
    }
    repartos = 0;
    int hay = probar(peso, n, 0, 0);
    printf("%d cajas: %s, tras probar %9ld repartos\n", n, hay ? "si" : "no", repartos);
  }
  return 0;
}
