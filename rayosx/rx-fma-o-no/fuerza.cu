// Lo que empuja una partícula a otra, y la velocidad después.
__global__ void una_pareja(const float *p, float *v) {
    float dx = p[0] - p[2], dy = p[1] - p[3];
    float r2 = dx * dx + dy * dy;
    float w = 1.0f - r2;
    float f = 64.0f * w * w;
    v[0] = v[0] + f * dx;
    v[1] = v[1] + f * dy;
}
