int normal;
volatile int registro;

void escribir_dos() { normal = 1; normal = 2; }
void escribir_dos_volatile() { registro = 1; registro = 2; }

int leer_dos() { return normal + normal; }
int leer_dos_volatile() { return registro + registro; }
