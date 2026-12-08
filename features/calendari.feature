Feature: Gestionar les sessions des del calendari
  Com a màster, vull crear, moure i eliminar sessions directament des del calendari (HU-54).
  El calendari fa servir la mateixa API que el diari: el que canvia en un es veu a l'altre.

  Background:
    Given la campanya "El final infinit" amb el màster "Miquel" i el jugador "Pau"
    And la sessió 1 "La taverna del Corb" jugada el "2026-12-05" de 17:00 a 21:00
    And la sessió 2 "El pont de boira" programada el "2026-12-12" de 17:00 a 21:00

  Scenario: Crear una sessió clicant un dia
    When el "Miquel" crea la sessió "La cripta" el "2026-12-19" a les 17:00 sense número
    Then la sessió "La cripta" té el número 3 i està programada

  Scenario: Moure una sessió manté l'hora i la durada
    When el "Miquel" mou la sessió 2 al "2026-12-19"
    Then la sessió 2 comença el "2026-12-19" a les 17:00 i acaba a les 21:00
    And el diari mostra la sessió 2 entre les del "2026-12-19"

  Scenario: No es pot eliminar una sessió amb encontres jugats
    Given la sessió 1 té un encontre jugat
    When el "Miquel" elimina la sessió 1
    Then veu l'error "Té encontres jugats: cancel·la-la en lloc d'eliminar-la"
    And la sessió 1 continua al diari

  Scenario: Un jugador no pot moure sessions
    When el "Pau" mou la sessió 2 al "2026-12-19"
    Then rep un «no permès»
    And la sessió 2 continua començant el "2026-12-12" a les 17:00
