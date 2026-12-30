int uno, dos, tres;
int fila[3];

int* a[3]{&uno, &dos, &tres};
int (*b)[3] = &fila;

int leer_a() { return *a[1]; }
int leer_b() { return (*b)[1]; }
