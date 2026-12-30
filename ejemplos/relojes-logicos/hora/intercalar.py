"""El segundo 60 del último minuto de 2016, visto por un programa."""

import calendar
from datetime import datetime, timezone

# region: resta
antes = datetime(2016, 12, 31, 23, 59, 59, tzinfo=timezone.utc)
despues = datetime(2017, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
print("de 23:59:59 a 00:00:00 van", (despues - antes).seconds, "s")
# endregion

try:
    datetime(2016, 12, 31, 23, 59, 60)
except ValueError as error:
    print("datetime dice:", error)

for texto, partes in (("23:59:59", (2016, 12, 31, 23, 59, 59)),
                      ("23:59:60", (2016, 12, 31, 23, 59, 60)),
                      ("00:00:00", (2017, 1, 1, 0, 0, 0))):
    print(f"{texto}  segundo {calendar.timegm(partes)} de Unix")
