#pragma once
#include <stddef.h>

typedef long sumador(const long *tabla, size_t tam, const size_t *indices, size_t n);
extern sumador sumar_comprobando, sumar_con_barrera, sumar_con_mascara;
