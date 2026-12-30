#define MAYOR(a, b) ((a) > (b) ? (a) : (b))

static inline int mayor(int a, int b) { return a > b ? a : b; }

int con_macro(int a, int b) { return MAYOR(a, b); }
int con_funcion(int a, int b) { return mayor(a, b); }
