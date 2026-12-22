// Los mismos corchetes sobre una matriz y sobre una lista de filas.
int de_matriz(int m[3][4], long i, long j) {
  return m[i][j];
}

int de_lista(int *filas[3], long i, long j) {
  return filas[i][j];
}
