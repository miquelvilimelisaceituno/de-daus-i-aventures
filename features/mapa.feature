Feature: Gestionar els llocs des del mapa
  Com a màster, vull posar els llocs al mapa i moure'ls (HU-62, HU-63, HU-65) i triar la imatge del mapa (HU-61).
  Com a membre, vull veure els llocs al mapa; el jugador només veu els revelats (HU-60).
  El mapa fa servir la mateixa API que el compendi: les coordenades són percentatges de la imatge (0–100).

  Background:
    Given la campanya "El final infinit" amb el màster "Miquel" i el jugador "Pau"
    And el lloc revelat "Yrrossa" i el lloc secret "La presó secreta", sense pin

  Scenario: Posar un lloc al mapa
    When el "Miquel" posa "Yrrossa" a x 41.5 i y 52
    Then "Yrrossa" és al mapa a x 41.5 i y 52

  Scenario: Coordenades fora del mapa
    When el "Miquel" posa "Yrrossa" a x 120 i y 52
    Then rep un error de validació
    And "Yrrossa" continua sense pin

  Scenario: Només els llocs van al mapa
    Given el PNJ revelat "Guerad"
    When el "Miquel" posa "Guerad" a x 10 i y 10
    Then rep un error de validació

  Scenario: El jugador no veu el pin d'un lloc secret
    Given el "Miquel" ha posat "La presó secreta" a x 20 i y 30
    When el "Pau" demana els llocs
    Then veu "Yrrossa" però no "La presó secreta"

  Scenario: Un jugador no pot moure pins
    Given el "Miquel" ha posat "Yrrossa" a x 41.5 i y 52
    When el "Pau" posa "Yrrossa" a x 10 i y 10
    Then rep un «no permès»
    And "Yrrossa" continua a x 41.5 i y 52

  Scenario: Triar la imatge del mapa
    When el "Miquel" posa la imatge del mapa "https://exemple.cat/mapa.jpg"
    Then el "Pau" veu la campanya amb la imatge del mapa "https://exemple.cat/mapa.jpg"
