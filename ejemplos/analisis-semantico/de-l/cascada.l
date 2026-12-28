fn principal() {
  sea precio = "tres" * 2;
  sea iva = precio * 21 / 100;
  sea total = precio + iva;
  si total > 100 { escribe("caro"); }
}
