"""Lo que hemos cambiado en Cluster, sin tocar el original."""

from cluster import Leader, Replica


# region: mira
class MiraElNumero(Leader):
    """No hace caso de las promesas de un número que ya no usa."""

    def do_Adopted(self, sender, ballot_num, accepted_proposals):
        if ballot_num == self.ballot_num:
            super().do_Adopted(sender, ballot_num, accepted_proposals)
        else:
            self.scouting = False       # que pregunte otra vez
# endregion


# region: acaba
class SigueConLoQueHay(MiraElNumero):
    """Al ganar, vuelve a mandar todo lo que le han contado."""

    def do_Adopted(self, sender, ballot_num, accepted_proposals):
        super().do_Adopted(sender, ballot_num, accepted_proposals)
        if self.active:
            self.proposals = dict(accepted_proposals)
            for slot in accepted_proposals:
                self.spawn_commander(ballot_num, slot)


class RepiteSiSePide(SigueConLoQueHay):
    """Si le piden una que ya tenía, la manda otra vez."""

    def do_Propose(self, sender, slot, proposal):
        if self.active and slot in self.proposals:
            self.spawn_commander(self.ballot_num, slot)
        else:
            super().do_Propose(sender, slot, proposal)


class InsisteEnLaBuena(Replica):
    """Insiste en la posición que todavía no ha perdido."""

    def do_Invoke(self, sender, caller, client_id, input_value):
        self.proposals = {slot: suya for slot, suya in
                          self.proposals.items()
                          if self.decisions.get(slot, suya) == suya}
        super().do_Invoke(sender, caller, client_id, input_value)
# endregion
