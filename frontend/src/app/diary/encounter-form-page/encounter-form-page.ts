import { Component, ElementRef, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { EncounterEntity, EncounterData, EncounterStatus, EncounterType, ENCOUNTER_STATUS_LABELS, ENCOUNTER_TYPE_LABELS, ENCOUNTER_TYPES } from '../encounter.model';
import { EncounterService } from '../encounter.service';
import { EntityService } from '../../compendium/entity.service';
import { MapPin, PinPicker } from '../../map/pin-picker/pin-picker';
import { fieldError } from '../../shared/forms/field-error';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { Card } from '../../shared/ui/card/card';
import { Field } from '../../shared/ui/field/field';
import { SessionService } from '../session.service';
import { focusFirstInvalid } from '../../shared/forms/focus-first-invalid';

/** Mateixes regles que POST i PATCH /api/campaigns/:cid/encounters. */
const TITLE_MAX = 120;
const DESCRIPTION_MAX = 5000;

/** Una opció d'un selector: l'entitat i com es mostra (el màster veu si és secreta o arxivada). */
interface EntityOption {
  id: string;
  label: string;
  type: EncounterEntity['type'];
}

/** Per filtrar: sense majúscules, accents ni punt volat, com la cerca del compendi (D51). */
export const searchKey = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/·/g, '').toLowerCase().trim();

/** Els tipus que es poden triar per filtrar els participants. */
export type ParticipantKind = 'all' | 'npc' | 'faction';

const optionLabel = (entity: { name: string; isSecret?: boolean; archivedAt: string | null }) =>
  entity.name + (entity.isSecret ? ' (secreta)' : '') + (entity.archivedAt ? ' (arxivada)' : '');

/**
 * Un sol formulari per crear (/encontres/nou?sessio=…) i editar (/encontres/:encounterId/editar)
 * un encontre (HU-21, HU-22, HU-25). Només el màster hi arriba (masterGuard); l'API ho torna a
 * comprovar i dona un 400 clar si el lloc o un participant no és vàlid.
 * - Lloc: localitzacions no arxivades. Participants: PNJ i faccions no arxivats (D42: sense F4).
 * - En editar, el lloc i els participants que ja tenia es mantenen encara que s'hagin arxivat.
 * - Sessió: les no cancel·lades. Canviar-la mou l'encontre al final de l'altra sessió.
 * - Mapa (HU-65): si la campanya té mapa i el lloc triat encara no hi és, un minimapa permet marcar-hi on és; la posició es desa al lloc en desar l'encontre. Si ja hi és, el minimapa només el mostra.
 */

@Component({
  imports: [ReactiveFormsModule, RouterLink, Button, Card, Field, PinPicker, Loading],
  selector: 'app-encounter-form-page',
  styleUrl: './encounter-form-page.scss',
  templateUrl: './encounter-form-page.html',
})
export class EncounterFormPage implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly context = inject(CampaignContext);
  private readonly encounterService = inject(EncounterService);
  private readonly router = inject(Router);

  /** :encounterId de la ruta. Sense → crear; amb → editar. */
  readonly encounterId = input<string>();
  /** ?sessio= en crear-lo des de la fitxa d'una sessió. */
  readonly sessio = input<string>();
  protected readonly editing = computed(() => !!this.encounterId());

  protected readonly typeLabels = ENCOUNTER_TYPE_LABELS;
  protected readonly types = ENCOUNTER_TYPES;
  protected readonly statusLabels = ENCOUNTER_STATUS_LABELS;
  protected readonly descriptionMax = DESCRIPTION_MAX;

  private readonly campaignId = () => this.context.campaign()?.id;
  private readonly sessions = inject(SessionService).list(this.campaignId);
  /** Sense filtres: el màster rep totes les no arxivades, també les secretes. */
  private readonly entityService = inject(EntityService);
  private readonly entities = this.entityService.list(this.campaignId, () => ({}));

  /** L'encontre tal com era en obrir el formulari (editar). */
  private readonly original = signal<{ sessionId: string; location: EncounterEntity | null; participants: EncounterEntity[] } | null>(null);

  protected readonly sessionOptions = computed(() =>
    this.sessions
      .value()
      .filter((s) => s.status !== 'cancelled' || s.id === this.original()?.sessionId)
      .map((s) => ({ id: s.id, label: `Sessió ${s.number} · ${s.title}` })),
  );

  protected readonly locationOptions = computed(() =>
    this.withOriginal(
      this.entities.value().filter((e) => e.type === 'location'),
      this.original()?.location ? [this.original()!.location!] : [],
    ),
  );

  protected readonly participantOptions = computed(() =>
    this.withOriginal(
      this.entities.value().filter((e) => e.type !== 'location'),
      this.original()?.participants ?? [],
    ),
  );

  // Filtres dels desplegables (prova final, 14/12): amb 87 entitats, trobar-ne una era lent.
  protected readonly locationFilter = signal('');
  protected readonly participantFilter = signal('');
  protected readonly participantKind = signal<ParticipantKind>('all');
  protected readonly participantKinds: { value: ParticipantKind; label: string }[] = [
    { value: 'all', label: 'Tots' },
    { value: 'npc', label: 'PNJ' },
    { value: 'faction', label: 'Faccions' },
  ];

  /** Els llocs que passen el filtre; el triat sempre hi és, perquè el <select> no quedi buit. */
  protected readonly visibleLocations = computed(() => {
    const query = searchKey(this.locationFilter());
    const selected = this.locationId();
    return this.locationOptions().filter((o) => o.id === selected || searchKey(o.label).includes(query));
  });

  /** Els participants que passen el filtre de text i de tipus; els marcats sempre es veuen. */
  protected readonly visibleParticipants = computed(() => {
    const query = searchKey(this.participantFilter());
    const kind = this.participantKind();
    const checked = this.participantIds();
    return this.participantOptions().filter(
      (o) => checked.includes(o.id) || ((kind === 'all' || o.type === kind) && searchKey(o.label).includes(query)),
    );
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(TITLE_MAX)]],
    type: ['' as EncounterType | '', Validators.required],
    sessionId: ['', Validators.required],
    status: ['planned' as EncounterStatus],
    locationId: [''],
    participantIds: [[] as string[]],
    description: ['', Validators.maxLength(DESCRIPTION_MAX)],
  });

  /** La imatge del mapa de la campanya (F6); sense, no hi ha minimapa. */
  protected readonly mapImageUrl = computed(() => this.context.campaign()?.mapImageUrl ?? null);
  private readonly locationId = toSignal(this.form.controls.locationId.valueChanges, {
    initialValue: this.form.controls.locationId.value,
  });
  private readonly participantIds = toSignal(this.form.controls.participantIds.valueChanges, {
    initialValue: this.form.controls.participantIds.value,
  });
  /** El lloc triat, tal com és al compendi (amb la seva posició al mapa, si en té). */
  protected readonly location = computed(
    () => this.entities.value().find((entity) => entity.id === this.locationId()) ?? null,
  );
  /** On és el lloc al mapa ara mateix, o null si encara no hi és. */
  protected readonly locationPin = computed<MapPin | null>(() => {
    const location = this.location();
    return location?.mapX != null && location.mapY != null ? { mapX: location.mapX, mapY: location.mapY } : null;
  });
  /** La posició que el màster ha marcat al minimapa per al lloc triat (es desa amb l'encontre). */
  private readonly picked = signal<{ locationId: string; pin: MapPin } | null>(null);
  protected readonly newPin = computed(() => {
    const picked = this.picked();
    return picked && picked.locationId === this.locationId() ? picked.pin : null;
  });

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly pending = signal(false);
  protected readonly formError = signal<string | null>(null);

  /** On torna «Cancel·la»: la sessió de l'encontre, si se sap; si no, la llista d'encontres. */
  protected readonly backLink = computed(() => {
    const sessionId = this.original()?.sessionId ?? this.sessio();
    return sessionId ? ['/c', this.campaignId(), 'diari', sessionId] : ['/c', this.campaignId(), 'encontres'];
  });

  async ngOnInit(): Promise<void> {
    const id = this.encounterId();
    const campaignId = this.campaignId();
    if (!id) {
      this.form.controls.sessionId.setValue(this.sessio() ?? '');
      return;
    }
    if (!campaignId) return;

    this.loading.set(true);
    try {
      const encounter = await this.encounterService.get(campaignId, id);
      this.original.set(encounter);
      this.form.setValue({
        title: encounter.title,
        type: encounter.type,
        sessionId: encounter.sessionId,
        status: encounter.status,
        locationId: encounter.location?.id ?? '',
        participantIds: encounter.participants.map((p) => p.id),
        description: encounter.description ?? '',
      });
    } catch (error) {
      this.loadError.set(
        error instanceof HttpErrorResponse && error.status === 404
          ? 'Aquest encontre no existeix.'
          : apiErrorMessage(error, 'No s’ha pogut carregar l’encontre. Torna-ho a provar'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  /** Clicar el minimapa: la posició del lloc triat, que encara no era al mapa (HU-65). */
  protected pick(pin: MapPin): void {
    this.picked.set({ locationId: this.locationId(), pin });
  }

  protected isParticipant(id: string): boolean {
    return this.form.controls.participantIds.value.includes(id);
  }

  protected toggleParticipant(id: string, checked: boolean): void {
    const ids = this.form.controls.participantIds.value.filter((p) => p !== id);
    this.form.controls.participantIds.setValue(checked ? [...ids, id] : ids);
  }

  protected titleError() {
    return fieldError(this.form.controls.title, this.submitted(), {
      required: 'El títol és obligatori',
      pattern: 'El títol és obligatori',
      maxlength: `El títol pot tenir com a màxim ${TITLE_MAX} caràcters`,
    });
  }

  protected typeError() {
    return fieldError(this.form.controls.type, this.submitted(), { required: 'Tria un tipus' });
  }

  protected sessionError() {
    return fieldError(this.form.controls.sessionId, this.submitted(), { required: 'Tria una sessió' });
  }

  protected descriptionError() {
    return fieldError(this.form.controls.description, this.submitted(), {
      maxlength: `La descripció pot tenir com a màxim ${DESCRIPTION_MAX} caràcters`,
    });
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.formError.set(null);
    const campaignId = this.campaignId();
    if (this.form.invalid) focusFirstInvalid(this.host.nativeElement);
    if (!campaignId || this.form.invalid || this.pending()) return;

    const value = this.form.getRawValue();
    const data: EncounterData = {
      sessionId: value.sessionId,
      title: value.title.trim(),
      type: value.type as EncounterType,
      status: value.status,
      // Buit vol dir «sense lloc»: s'envia null perquè l'API el tregui.
      locationId: value.locationId || null,
      participantIds: value.participantIds,
      description: value.description.trim() || null,
    };

    this.pending.set(true);
    try {
      // Primer el pin del lloc (HU-65): si falla, no s'ha desat res i es pot tornar a provar sense
      // duplicar l'encontre. Si després falla l'encontre, el lloc ja queda al mapa, que és correcte.
      const pin = this.newPin();
      if (pin && data.locationId) {
        await this.entityService.update(campaignId, data.locationId, pin);
        this.entities.update((list) => list.map((e) => (e.id === data.locationId ? { ...e, ...pin } : e)));
      }
      const id = this.encounterId();
      const saved = id
        ? await this.encounterService.update(campaignId, id, data)
        : await this.encounterService.create(campaignId, data);
      await this.router.navigate(['/c', campaignId, 'diari', saved.sessionId]);
    } catch (error) {
      this.formError.set(apiErrorMessage(error, 'No s’ha pogut desar l’encontre. Torna-ho a provar'));
    } finally {
      this.pending.set(false);
    }
  }

  /** Les opcions del selector més les que l'encontre ja tenia (encara que ara estiguin arxivades). */
  private withOriginal(options: EncounterEntity[], original: EncounterEntity[]): EntityOption[] {
    const missing = original.filter((o) => !options.some((e) => e.id === o.id));
    return [...options, ...missing].map((e) => ({ id: e.id, label: optionLabel(e), type: e.type }));
  }
}
