#include <stdint.h>

struct caja {
  int casillas[64];
};

void vaciar(struct caja *c) { *c = (struct caja){0}; }
uint32_t dividir32(uint32_t a, uint32_t b) { return a / b; }
uint64_t dividir64(uint64_t a, uint64_t b) { return a / b; }
uint64_t multiplicar64(uint64_t a, uint64_t b) { return a * b; }
float sumar_float(float a, float b) { return a + b; }
double sumar_double(double a, double b) { return a + b; }
