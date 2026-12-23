// region: empuja
void empuja(float* vx, const float* viento, int n) {
    for (int i = 0; i < n; ++i) vx[i] += *viento;
}
// endregion

// region: restrict
void empuja_restrict(float* __restrict vx, const float* __restrict viento, int n) {
    for (int i = 0; i < n; ++i) vx[i] += *viento;
}
// endregion

// region: copia
void empuja_con_copia(float* vx, const float* viento, int n) {
    const float este = *viento;
    for (int i = 0; i < n; ++i) vx[i] += este;
}
// endregion
