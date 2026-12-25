float producto(const float *x, int n) {
    float s = 1;
    for (int i = 0; i < n; i++)
        s *= x[i];
    return s;
}
