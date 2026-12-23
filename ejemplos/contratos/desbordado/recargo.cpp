// region: recargo
int con_recargo(int precio) { return precio + 100; }

int mitad(int precio) [[pre: con_recargo(precio) > precio]] { return precio / 2; }

int mitad_bien(int precio) [[pre: precio <= 2147483547]] { return precio / 2; }
// endregion
