#include <stdio.h>

enum { PACIENCIA = 100, HASTA = 2000 };
typedef enum { EL_TIC, EL_ULTIMO, CON_PARTES } Recarga;
typedef enum { NINGUNA, BUCLE, ESPERA } Averia;

static Recarga recarga;
static Averia averia;
static int ahora, perro;                      // lo que le queda al contador del chip
static bool vivo[2];                          // quién ha dado parte desde la última recarga
static bool reiniciado;

// region: interrupcion
/** Pasa 1 ms. El contador del perro baja solo, corra quien corra. */
static void un_milisegundo(void) {
    ahora++;
    if (--perro == 0) reiniciado = true;
    if (recarga == EL_TIC) perro = PACIENCIA;     // la interrupción, que también entra siempre
}

static bool sigue(void) { return !reiniciado && ahora < HASTA; }
// endregion

// region: tareas
static void motor(void) {
    if (averia == BUCLE && ahora >= 500) while (sigue()) un_milisegundo();   // no sale nunca
    vivo[0] = true;
}

static void radio(void) {
    if (averia == ESPERA && ahora >= 500) return;     // aguarda un aviso que se ha perdido
    vivo[1] = true;
}

static void ultimo(void) {                    // la menos urgente
    if (recarga == EL_ULTIMO) perro = PACIENCIA;
    if (recarga == CON_PARTES && vivo[0] && vivo[1]) {
        perro = PACIENCIA;
        vivo[0] = vivo[1] = false;
    }
}
// endregion

static void probar(const char *quien) {
    printf("%s", quien);
    for (averia = NINGUNA; averia <= ESPERA; averia++) {
        ahora = 0;
        perro = PACIENCIA;
        vivo[0] = vivo[1] = reiniciado = false;
        while (sigue()) {
            un_milisegundo();
            if (ahora % 10 != 0) continue;
            motor();
            if (!sigue()) break;               // si se ha atascado, las demás no corren
            radio();
            ultimo();
        }
        if (reiniciado) printf("  reinicia en el %4d", ahora);
        else printf("  %-19s", "no reinicia");
    }
    puts("");
}

int main(void) {
    puts("quién recarga             sin avería           bucle sin fin        espera sin fin");
    recarga = EL_TIC;     probar("la interrupción del tic ");
    recarga = EL_ULTIMO;  probar("la tarea menos urgente  ");
    recarga = CON_PARTES; probar("solo si todas dan parte ");
}
