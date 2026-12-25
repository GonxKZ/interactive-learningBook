kernel void suma(global const float *x, global float *s, int n) {
    float t = 0;
    for (int i = 0; i < n; i++)
        t += x[i];
    *s = t;
}
