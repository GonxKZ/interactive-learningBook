static const int *numero;

void guarda(const int *p) { numero = p; }
int lee(void) { return *numero; }
