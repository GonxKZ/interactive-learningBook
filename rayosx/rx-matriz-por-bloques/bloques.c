enum { N = 240 };

void por_bloques(double (*restrict c)[N], const double (*a)[N], const double (*b)[N], int lado) {
    for (int ii = 0; ii < N; ii += lado)
        for (int jj = 0; jj < N; jj += lado)
            for (int kk = 0; kk < N; kk += lado)
                for (int i = ii; i < ii + lado; i++)
                    for (int j = jj; j < jj + lado; j++)
                        for (int k = kk; k < kk + lado; k++)
                            c[i][j] += a[i][k] * b[k][j];
}
