int falta(int);  // está en otro archivo, y se usa
int nadie(int);  // está en otro archivo, y no se usa

int contador;
int limite = 100;
static int veces = 3;

static int doble(int n) { return 2 * n; }

[[gnu::visibility("hidden")]]
int interna(int n) { return n + veces++; }

int suma(int n) {
    static int llamadas;
    llamadas++;
    return falta(doble(n)) + interna(n);
}
