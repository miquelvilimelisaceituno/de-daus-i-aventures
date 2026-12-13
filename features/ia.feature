Feature: Idees de la IA per a la propera sessió

  Background:
    Given la campanya "El final infinit" amb el màster "Miquel" i el jugador "Pau"
    And el lloc revelat "Yrrossa" i el PNJ secret "Capitana Orintia"
    And la sessió 1 jugada amb el resum "Els herois fugen de la presó" i un combat jugat a "Yrrossa"
    And la sessió 2 cancel·lada amb el resum "Ningú no hi va poder anar"
    And la sessió 3 programada amb un encontre social planificat "Parlar amb la capitana"
    And Claude respon amb 3 idees, una de les quals parla de "Yrrossa" i de "Ningú Inventat"

  Scenario: El màster rep 3 idees
    When el "Miquel" demana idees
    Then rep 3 idees amb un tipus, un títol i una llavor
    And l'entitat "Yrrossa" té enllaç i "Ningú Inventat" no en té

  Scenario: Claude rep la història, els secrets i el text del màster
    When el "Miquel" demana idees amb el text "un combat al desert"
    Then Claude rep "Els herois fugen de la presó" i "Parlar amb la capitana"
    And Claude rep "Capitana Orintia" marcada com a secreta
    And Claude rep "un combat al desert"
    But Claude no rep "Ningú no hi va poder anar" ni el nom del jugador "Pau"

  Scenario: Un jugador no pot demanar idees
    When el "Pau" demana idees
    Then rep un «no permès»
    And Claude no rep cap petició

  Scenario: Text massa llarg
    When el "Miquel" demana idees amb un text de 301 caràcters
    Then rep un error de validació
    And Claude no rep cap petició

  Scenario: Claude falla
    Given Claude no respon
    When el "Miquel" demana idees
    Then rep l'error "No s'han pogut generar les idees. Torna-ho a provar d'aquí a una estona."

  Scenario: Massa peticions en una hora
    Given el "Miquel" ja ha demanat idees 10 vegades en l'última hora
    When el "Miquel" demana idees
    Then rep un «massa peticions»
    And Claude no rep cap petició

  Scenario: Campanya arxivada
    Given la campanya està arxivada
    When el "Miquel" demana idees
    Then rep un «conflicte»
