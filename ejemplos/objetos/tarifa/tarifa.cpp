#include <cstdio>

// region: clases
struct vehiculo {
  int cuota() const { return 2; }
  virtual int tarifa() const { return 2; }
};

struct camion : vehiculo {
  int cuota() const { return 9; }
  int tarifa() const override { return 9; }
};
// endregion

// region: cobra
void cobra(const vehiculo &v) {
  std::printf("cuota %d, tarifa %d\n", v.cuota(), v.tarifa());
}
// endregion

int main() {
  camion c;
  cobra(c);
}
