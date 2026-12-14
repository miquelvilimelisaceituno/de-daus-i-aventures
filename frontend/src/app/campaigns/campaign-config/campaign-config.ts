import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import { Card } from '../../shared/ui/card/card';
import { Member } from '../campaign.model';
import { CampaignContext } from '../campaign-context.service';
import { CampaignService } from '../campaign.service';
import { MemberList } from '../member-list/member-list';
import { ConfirmService } from '../../shared/ui/confirm-dialog/confirm.service';

/** Mateixes regles que PATCH /api/campaigns/:cid. */
const MAX_PLAYERS_MIN = 1;
const MAX_PLAYERS_MAX = 12;

/** La imatge del mapa (F6) i la de la campanya (D64): una adreça completa, com la valida l'API (http/https, fins a 500). */
const MAP_URL = /^https?:\/\/\S+$/;
const MAP_URL_MAX = 500;

/**
 * Configuració del màster (/c/:id/config): codi d'invitació (HU-11), invitacions obertes i màxim de jugadors (HU-16), imatge de la campanya (D64), imatge del mapa (HU-61) i membres amb expulsar (HU-14). Una campanya arxivada és només de lectura.
 */
@Component({
  imports: [ReactiveFormsModule, Button, Card, MemberList],
  selector: 'app-campaign-config',
  styleUrl: './campaign-config.scss',
  templateUrl: './campaign-config.html',
})
export class CampaignConfig {
  private readonly confirmService = inject(ConfirmService);
  protected readonly context = inject(CampaignContext);
  private readonly campaignService = inject(CampaignService);

  protected readonly members = this.campaignService.members(() => this.context.campaign()?.id);
  protected readonly playerCount = computed(
    () => this.members.value().filter((member) => member.role === 'player').length,
  );

  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({
    inviteOpen: [true],
    maxPlayers: [
      6,
      [
        Validators.required,
        Validators.min(MAX_PLAYERS_MIN),
        Validators.max(MAX_PLAYERS_MAX),
        Validators.pattern(/^\d+$/),
      ],
    ],
  });

  /** La imatge de la campanya (D64): formulari a part, com el del mapa. */
  protected readonly imageForm = this.fb.group({
    imageUrl: ['', [Validators.maxLength(MAP_URL_MAX), Validators.pattern(MAP_URL)]],
  });

  /** La imatge del mapa: un formulari a part, perquè es desa amb el seu botó (HU-61). */
  protected readonly mapForm = this.fb.group({
    mapImageUrl: ['', [Validators.maxLength(MAP_URL_MAX), Validators.pattern(MAP_URL)]],
  });

  /** El màxim que hi ha escrit ara mateix (signal), per avisar abans de desar. */
  private readonly maxPlayersValue = toSignal(this.form.controls.maxPlayers.valueChanges, {
    initialValue: this.form.controls.maxPlayers.value,
  });
  /** Hi ha més jugadors que el màxim: ningú no és expulsat, però no hi pot entrar ningú més. */
  protected readonly overLimit = computed(() => this.playerCount() > this.maxPlayersValue());

  // Codi d'invitació
  protected readonly regenerating = signal(false);
  protected readonly copied = signal(false);
  protected readonly codeError = signal<string | null>(null);
  // Invitacions
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly saveError = signal<string | null>(null);
  // Imatge de la campanya
  protected readonly savingImage = signal(false);
  protected readonly imageSaved = signal(false);
  protected readonly imageError = signal<string | null>(null);
    // Mapa
  protected readonly savingMap = signal(false);
  protected readonly mapSaved = signal(false);
  protected readonly mapError = signal<string | null>(null);
  // Membres
  protected readonly archiving = signal(false);
  protected readonly archiveError = signal<string | null>(null);

  protected readonly expelling = signal(false);
  protected readonly membersError = signal<string | null>(null);

  constructor() {
    // El masterGuard ja ha carregat la campanya: omplim el formulari amb la configuració actual.
    const campaign = this.context.campaign();
    if (campaign) {
      this.form.setValue({
        inviteOpen: campaign.inviteOpen ?? true,
        maxPlayers: campaign.maxPlayers ?? 6,
      });
      this.imageForm.setValue({ imageUrl: campaign.imageUrl ?? '' });
      this.mapForm.setValue({ mapImageUrl: campaign.mapImageUrl ?? '' });
    }
    this.lockForms(this.context.isArchived());
    // La casella «Invitacions obertes» es desa sola en canviar-la (prova final, 14/12).
    this.form.controls.inviteOpen.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => void this.save());
  }

  /** Una campanya arxivada és només de lectura: els formularis es desactiven. */
  private lockForms(archived: boolean) {
    for (const form of [this.form, this.imageForm, this.mapForm]) {
      // Sense events: activar o desactivar no és un canvi del màster i no s'ha de desar.
      if (archived) form.disable({ emitEvent: false });
      else form.enable({ emitEvent: false });
    }
  }

  /** Arxivar o desarxivar la campanya (HU-17). Arxivar demana confirmació. */
  protected async toggleArchived(): Promise<void> {
    const campaign = this.context.campaign();
    if (!campaign || this.archiving()) return;
    const archived = this.context.isArchived();
    if (
      !archived &&
      !(await this.confirmService.ask(
        'Vols arxivar la campanya? Quedarà només de lectura per a tothom i no s’hi podrà unir ningú. La podràs desarxivar.',
        'Arxiva',
      ))
    ) {
      return;
    }

    this.archiving.set(true);
    this.archiveError.set(null);
    try {
      const updated = archived
        ? await this.campaignService.unarchive(campaign.id)
        : await this.campaignService.archive(campaign.id);
      this.context.patch(updated);
      this.lockForms(this.context.isArchived());
    } catch (error) {
      this.archiveError.set(apiErrorMessage(error, 'No s’ha pogut canviar. Torna-ho a provar'));
    } finally {
      this.archiving.set(false);
    }
  }

  protected maxPlayersError(): string | null {
    const control = this.form.controls.maxPlayers;
    if (control.valid) return null;
    return `Ha de ser un nombre enter entre ${MAX_PLAYERS_MIN} i ${MAX_PLAYERS_MAX}`;
  }

  protected imageUrlError(): string | null {
    if (this.imageForm.controls.imageUrl.valid) return null;
    return `Ha de ser una adreça completa (http o https) de com a màxim ${MAP_URL_MAX} caràcters`;
  }

  /** Desa la imatge de la campanya; el camp buit la treu (null). */
  protected saveImage(): Promise<void> {
    const url = this.imageForm.controls.imageUrl.value.trim();
    return this.updateImage(url || null);
  }

  /** Treu la imatge: no cal confirmar, no es perd res més. */
  protected removeImage(): Promise<void> {
    this.imageForm.setValue({ imageUrl: '' });
    return this.updateImage(null);
  }

  private async updateImage(imageUrl: string | null): Promise<void> {
    const campaign = this.context.campaign();
    this.imageSaved.set(false);
    this.imageError.set(null);
    if (!campaign || this.imageForm.invalid || this.savingImage()) return;

    this.savingImage.set(true);
    try {
      const updated = await this.campaignService.update(campaign.id, { imageUrl });
      this.context.patch(updated);
      this.imageForm.setValue({ imageUrl: updated.imageUrl ?? '' });
      this.imageForm.markAsPristine();
      this.imageSaved.set(true);
    } catch (error) {
      this.imageError.set(apiErrorMessage(error, 'No s’ha pogut desar la imatge. Torna-ho a provar'));
    } finally {
      this.savingImage.set(false);
    }
  }

    protected mapUrlError(): string | null {
    const control = this.mapForm.controls.mapImageUrl;
    if (control.valid) return null;
    return `Ha de ser una adreça completa (http o https) de com a màxim ${MAP_URL_MAX} caràcters`;
  }

  /** Desa la imatge del mapa; el camp buit la treu (null). */
  protected saveMap(): Promise<void> {
    const url = this.mapForm.controls.mapImageUrl.value.trim();
    return this.updateMap(url || null);
  }

  /** Treu el mapa: els pins dels llocs no es perden, i tornen a sortir amb una imatge nova. */
  protected async removeMap(): Promise<void> {
    if (!(await this.confirmService.ask('Vols treure el mapa? Els llocs conserven la seva posició.', 'Treu el mapa'))) return;
    // El que hi hagi escrit al camp no compta: potser és una adreça a mig escriure.
    this.mapForm.setValue({ mapImageUrl: '' });
    return this.updateMap(null);
  }

  private async updateMap(mapImageUrl: string | null): Promise<void> {
    const campaign = this.context.campaign();
    this.mapSaved.set(false);
    this.mapError.set(null);
    if (!campaign || this.mapForm.invalid || this.savingMap()) return;

    this.savingMap.set(true);
    try {
      const updated = await this.campaignService.update(campaign.id, { mapImageUrl });
      this.context.patch(updated);
      this.mapForm.setValue({ mapImageUrl: updated.mapImageUrl ?? '' });
      this.mapForm.markAsPristine();
      this.mapSaved.set(true);
    } catch (error) {
      this.mapError.set(apiErrorMessage(error, 'No s’ha pogut desar el mapa. Torna-ho a provar'));
    } finally {
      this.savingMap.set(false);
    }
  }

  protected async copyCode(code: string): Promise<void> {
    this.codeError.set(null);
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
    } catch {
      this.codeError.set('No s’ha pogut copiar. Selecciona el codi i copia’l a mà');
    }
  }

  protected async regenerateCode(): Promise<void> {
    const campaign = this.context.campaign();
    if (!campaign || this.regenerating()) return;
    if (!(await this.confirmService.ask('El codi actual deixarà de funcionar a l’instant. Vols generar-ne un de nou?', 'Genera’n un de nou'))) return;

    this.regenerating.set(true);
    this.codeError.set(null);
    this.copied.set(false);
    try {
      const inviteCode = await this.campaignService.regenerateInviteCode(campaign.id);
      this.context.patch({ inviteCode });
    } catch (error) {
      this.codeError.set(apiErrorMessage(error, 'No s’ha pogut generar el codi. Torna-ho a provar'));
    } finally {
      this.regenerating.set(false);
    }
  }

  protected async save(): Promise<void> {
    const campaign = this.context.campaign();
    this.saved.set(false);
    this.saveError.set(null);
    if (!campaign || this.form.invalid || this.saving()) return;

    this.saving.set(true);
    try {
      const updated = await this.campaignService.update(campaign.id, this.form.getRawValue());
      this.context.patch(updated);
      this.form.markAsPristine();
      this.saved.set(true);
    } catch (error) {
      this.saveError.set(apiErrorMessage(error, 'No s’han pogut desar els canvis. Torna-ho a provar'));
    } finally {
      this.saving.set(false);
    }
  }

  protected async expel(member: Member): Promise<void> {
    const campaign = this.context.campaign();
    if (!campaign || this.expelling()) return;
    if (!(await this.confirmService.ask(`Segur que vols expulsar ${member.name}? Perdrà l’accés a la campanya a l’instant.`, 'Expulsa'))) return;

    this.expelling.set(true);
    this.membersError.set(null);
    try {
      await this.campaignService.removeMember(campaign.id, member.userId);
      this.members.reload();
    } catch (error) {
      // 404: ja no és membre (ha sortit o l'ha expulsat una altra pestanya). La llista estava desfasada.
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.membersError.set(`${member.name} ja no forma part de la campanya.`);
        this.members.reload();
      } else {
        this.membersError.set(apiErrorMessage(error, 'No s’ha pogut expulsar. Torna-ho a provar'));
      }
    } finally {
      this.expelling.set(false);
    }
  }
}