// region: lanzar
__global__ void comprobar(const int *x) {
    if (*x < 0) throw *x;
}
// endregion
