// region: fuerza
/** Lo que se empujan dos partículas a esta distancia, partido por la distancia. */
__global__ void fuerza(float dx, float dy, float *sitio) {
    float r2 = dx * dx + dy * dy;
    float w = 1.0f - r2;
    *sitio = 64.0f * w * w;
}
// endregion
