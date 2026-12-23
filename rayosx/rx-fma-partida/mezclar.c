/* A cada uno de dieciséis números le hace una multiplicación y una suma. */
void mezclar(float *restrict y, const float *restrict x, float por) {
    for (int i = 0; i < 16; i++) y[i] = y[i] * por + x[i];
}
