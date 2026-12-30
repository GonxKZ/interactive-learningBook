int mcd(int a, int b) {
  while (b != 0) {
    int resto = a % b;
    a = b;
    b = resto;
  }
}

int main() {
  mcd(1071, 462);
}
