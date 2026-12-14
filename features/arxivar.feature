Feature: Arxivar una campanya
  Com a màster, vull arxivar una campanya que ja no es juga sense perdre'n la història,
  i poder-la tornar a obrir si m'he equivocat (HU-17).

  Background:
    Given la campanya "Prova final" amb el màster "Miquel" i la jugadora "Laia"

  Scenario: El màster arxiva la campanya
    When el "Miquel" arxiva la campanya
    Then la resposta té el codi 200
    And la "Laia" continua veient "Prova final" a les seves campanyes, arxivada
    And el "Miquel" ja no pot crear entitats a la campanya

  Scenario: Una jugadora no pot arxivar la campanya
    When la "Laia" arxiva la campanya
    Then la resposta té el codi 403
    And la campanya no està arxivada

  Scenario: El màster la desarxiva
    Given el "Miquel" ha arxivat la campanya
    When el "Miquel" desarxiva la campanya
    Then la resposta té el codi 200
    And el "Miquel" torna a poder crear entitats a la campanya
