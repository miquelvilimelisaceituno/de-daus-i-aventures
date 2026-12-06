Feature: Visibilitat dels encontres planificats
  Com a màster, vull preparar encontres com a planificats i marcar-los com a jugats després de la partida (HU-22).
  Un jugador mai veu un encontre planificat: ni a la sessió ni per URL directa.

  Background:
    Given la campanya "El final infinit" amb el màster "Miquel" i el jugador "Pau"
    And la sessió 12 té l'encontre "Emboscada al pont" en estat "planificat"

  Scenario: El màster veu els encontres planificats
    When el "Miquel" obre la sessió 12
    Then veu l'encontre "Emboscada al pont" marcat com a "Planificat"

  Scenario: El jugador no veu els encontres planificats
    When el "Pau" obre la sessió 12
    Then no veu l'encontre "Emboscada al pont"

  Scenario: El jugador accedeix per URL directa
    When el "Pau" obre l'adreça de l'encontre "Emboscada al pont"
    Then rep un «no trobat»

  Scenario: Marcar un encontre com a jugat
    When el "Miquel" marca "Emboscada al pont" com a "Jugat"
    And el "Pau" obre la sessió 12
    Then veu l'encontre "Emboscada al pont"
