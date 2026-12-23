typedef double Funcion(double);

Funcion *por(double factor) {
  double multiplica(double x) { return factor * x; }
  return multiplica;
}
