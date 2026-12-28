#include "motor.h"

#if VERSION < 3
float caida(float segundos) { return 9.8f * segundos * segundos / 2; }
#endif
#if VERSION > 1
float altura(float pisos) { return 3 * pisos; }
#endif
