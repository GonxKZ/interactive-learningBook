print(b"5 \xe2\x82 al mes".decode("utf-8", errors="replace"))

pedido = b"\xc0\xae\xc0\xae/claves.txt"
print(pedido.decode("utf-8", errors="replace"))
pedido.decode("utf-8")
