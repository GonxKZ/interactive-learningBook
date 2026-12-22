int saldo = 100;
static int intentos = 3;

static void anotar(void) { intentos--; }

void retirar(int cuanto) {
    saldo -= cuanto;
    anotar();
}
