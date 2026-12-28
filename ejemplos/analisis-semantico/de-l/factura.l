fn factura(precio: Num, dias: Ent) -> Num {
  sea total = precio * num(dias) * 1.21;
  devuelve max(total, 30.0);
}
