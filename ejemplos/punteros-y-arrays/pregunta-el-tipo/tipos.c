// Cinco errores a propósito, para que el compilador diga cada tipo.
int main(void) {
  int a[10];
  char *p1 = a;
  char *p2 = &a[0];
  char *p3 = a + 1;
  char *p4 = &a;
  char *p5 = &a + 1;
  return 0;
}
