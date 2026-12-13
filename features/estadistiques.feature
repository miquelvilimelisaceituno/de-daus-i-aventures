Feature: Estadístiques de la campanya

  Background:
    Given la campanya "El final infinit" amb el màster "Miquel" i el jugador "Pau"
    And el lloc revelat "Yrrossa" i el lloc secret "La presó secreta"
    And la sessió 1 jugada amb un combat jugat a "Yrrossa" i un encontre social jugat a "La presó secreta"
    And la sessió 2 jugada amb una exploració jugada a "Yrrossa"
    And la sessió 3 programada amb un descobriment planificat a "Yrrossa"

  Scenario: Només compten els encontres jugats
    When el "Miquel" demana les estadístiques
    Then veu 2 sessions jugades i 1 de programada
    And veu 1 combat, 1 encontre social, 1 exploració i cap descobriment
    And veu "Yrrossa" amb 2 encontres i "La presó secreta" amb 1

  Scenario: El jugador no veu els llocs secrets
    When el "Pau" demana les estadístiques
    Then veu 1 combat, 1 encontre social, 1 exploració i cap descobriment
    And veu la sessió 1 amb 2 encontres, la sessió 2 amb 1 i la sessió 3 amb cap
    And veu "Yrrossa" amb 2 encontres però no "La presó secreta"

  Scenario: Limitar les estadístiques a un interval de sessions
    When el "Miquel" demana les estadístiques de la sessió 2 a la sessió 3
    Then veu 1 sessió jugada i 1 de programada
    And veu 1 exploració i cap combat
    And veu "Yrrossa" amb 1 encontre

  Scenario: Interval no vàlid
    When el "Miquel" demana les estadístiques de la sessió 3 a la sessió 1
    Then rep un error de validació

  Scenario: Algú de fora de la campanya
    Given l'usuari "Laia", que no és de la campanya
    When la "Laia" demana les estadístiques
    Then rep un «no permès»