// Una matriz no se deja pasar como puntero a puntero.
int esquina(int **m) {
  return m[2][3];
}

int main(void) {
  int m[3][4] = {{0}};
  return esquina(m);
}
