// Un array no se copia con = ni se mueve con ++.
int main(void) {
  int a[5] = {1, 2, 3, 4, 5};
  int b[5];
  b = a;
  a++;
  return b[0];
}
