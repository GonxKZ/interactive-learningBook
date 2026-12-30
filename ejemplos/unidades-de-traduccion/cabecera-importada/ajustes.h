#ifndef GRAVEDAD
#define GRAVEDAD 9.8f
#endif

inline float caida(float t) { return GRAVEDAD * t * t / 2; }
