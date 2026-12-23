class Caja:
    def __len__(self):
        return 3

caja = Caja()
caja.__len__ = lambda: 100

print(caja.__len__())
print(len(caja))
