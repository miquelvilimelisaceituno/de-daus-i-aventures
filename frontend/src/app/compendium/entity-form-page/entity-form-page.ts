import { Component, ElementRef, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, ValidationErrors, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CampaignContext } from '../../campaigns/campaign-context.service';
import { fieldError } from '../../shared/forms/field-error';
import { apiErrorMessage } from '../../shared/http/api-error';
import { Button } from '../../shared/ui/button/button';
import { Loading } from '../../shared/ui/loading/loading';
import { Card } from '../../shared/ui/card/card';
import { Field } from '../../shared/ui/field/field';
import { EntityData, ENTITY_TYPE_LABELS, ENTITY_TYPES, EntityType } from '../entity.model';
import { EntityService } from '../entity.service';
import { focusFirstInvalid } from '../../shared/forms/focus-first-invalid';

/** Mateixes regles que POST i PATCH /api/campaigns/:cid/entities. */
const NAME_MAX = 80;
const DESCRIPTION_MAX = 5000;
const URL_MAX = 500;

/** Posició al mapa (F6): percentatge de la imatge, de 0 a 100. */
const MAP_MIN = 0;
const MAP_MAX = 100;

/** x i y del mapa van juntes: totes dues o cap (com a l'API). */
function wholePin(group: AbstractControl): ValidationErrors | null {
  const { mapX, mapY } = group.value as { mapX: number | null; mapY: number | null };
  return (mapX === null) === (mapY === null) ? null : { mapPair: true };
}

/**
 * Un sol formulari per crear (/compendi/nova) i editar (/compendi/:entityId/editar) una
 * entitat (HU-30, CRUD §3.4). Només el màster hi arriba (masterGuard); l'API ho torna a comprovar.
 * Una localització té posició al mapa (x i y): és l'alternativa amb teclat a clicar el mapa (HU-62).
 * Des del mapa s'hi arriba amb ?tipus=location&x=…&y=…&tornar=mapa, i en desar es torna al mapa.
 */

@Component({
  imports: [ReactiveFormsModule, RouterLink, Button, Card, Field, Loading],
  selector: 'app-entity-form-page',
  styleUrl: './entity-form-page.scss',
  templateUrl: './entity-form-page.html',
})
export class EntityFormPage implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly context = inject(CampaignContext);
  private readonly entityService = inject(EntityService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** :entityId de la ruta. Sense → crear; amb → editar. */
  readonly entityId = input<string>();
  /** Query params del mapa (HU-62): el tipus, on s'ha clicat i on s'ha de tornar. */
  readonly tipus = input<string>();
  readonly x = input<string>();
  readonly y = input<string>();
  readonly tornar = input<string>();
  protected readonly fromMap = computed(() => this.tornar() === 'mapa');
  /** On tornen «Torna» i «Cancel·la»: al mapa si se'n ve, si no a la llista o a la fitxa. */
  protected readonly back = computed(() => (this.fromMap() ? '../../mapa' : '..'));
  protected readonly editing = computed(() => !!this.entityId());

  protected readonly types = ENTITY_TYPES;
  protected readonly typeLabels = ENTITY_TYPE_LABELS;
  protected readonly descriptionMax = DESCRIPTION_MAX;

  protected readonly mapMin = MAP_MIN;
  protected readonly mapMax = MAP_MAX;

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      type: ['' as EntityType | '', Validators.required],
      // pattern(/\S/): un nom només amb espais és com no posar-ne cap.
      name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(NAME_MAX)]],
      description: ['', Validators.maxLength(DESCRIPTION_MAX)],
      imageUrl: ['', [Validators.pattern(/^https?:\/\/\S+$/), Validators.maxLength(URL_MAX)]],
      isSecret: [true],
      // Posició al mapa (F6): buides = no és al mapa.
      mapX: [null as number | null, [Validators.min(MAP_MIN), Validators.max(MAP_MAX)]],
      mapY: [null as number | null, [Validators.min(MAP_MIN), Validators.max(MAP_MAX)]],
    },
    { validators: wholePin },
  );

  /** El tipus triat ara mateix: la posició al mapa només es mostra per a una localització. */
  private readonly typeValue = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });
  protected readonly isLocation = computed(() => this.typeValue() === 'location');

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly pending = signal(false);
  protected readonly formError = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const id = this.entityId();
    const campaignId = this.context.campaign()?.id;
    if (!id) return this.prefillFromMap();
    if (!campaignId) return;

    // Editar: omplim el formulari amb l'entitat tal com és ara.
    this.loading.set(true);
    try {
      const entity = await this.entityService.get(campaignId, id);
      this.form.setValue({
        type: entity.type,
        name: entity.name,
        description: entity.description ?? '',
        imageUrl: entity.imageUrl ?? '',
        isSecret: entity.isSecret ?? false,
        mapX: entity.mapX ?? null,
        mapY: entity.mapY ?? null,
      });
    } catch (error) {
      this.loadError.set(
        error instanceof HttpErrorResponse && error.status === 404
          ? 'Aquesta entitat no existeix.'
          : apiErrorMessage(error, 'No s’ha pogut carregar l’entitat. Torna-ho a provar'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  /** Crear des del mapa (HU-62): el tipus i la posició on s'ha clicat. Valors estranys s'ignoren. */
  private prefillFromMap(): void {
    const type = this.tipus();
    if (type && (ENTITY_TYPES as string[]).includes(type)) {
      this.form.controls.type.setValue(type as EntityType);
    }
    const x = Number(this.x());
    const y = Number(this.y());
    const inMap = (n: number) => this.x() !== undefined && Number.isFinite(n) && n >= MAP_MIN && n <= MAP_MAX;
    if (inMap(x) && inMap(y)) this.form.patchValue({ mapX: x, mapY: y });
  }

  protected mapError(): string | null {
    const { mapX, mapY } = this.form.controls;
    if (!(this.submitted() || mapX.touched || mapY.touched)) return null;
    if (mapX.invalid || mapY.invalid) return `La x i la y han de ser entre ${MAP_MIN} i ${MAP_MAX}`;
    if (this.form.hasError('mapPair')) return 'Cal la x i la y alhora (o cap de les dues)';
    return null;
  }

  protected typeError() {
    return fieldError(this.form.controls.type, this.submitted(), { required: 'Tria un tipus' });
  }

  protected nameError() {
    return fieldError(this.form.controls.name, this.submitted(), {
      required: 'El nom és obligatori',
      pattern: 'El nom és obligatori',
      maxlength: `El nom pot tenir com a màxim ${NAME_MAX} caràcters`,
    });
  }

  protected descriptionError() {
    return fieldError(this.form.controls.description, this.submitted(), {
      maxlength: `La descripció pot tenir com a màxim ${DESCRIPTION_MAX} caràcters`,
    });
  }

  protected imageUrlError() {
    return fieldError(this.form.controls.imageUrl, this.submitted(), {
      pattern: 'Ha de ser una adreça que comenci per http:// o https://',
      maxlength: `L’adreça pot tenir com a màxim ${URL_MAX} caràcters`,
    });
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.formError.set(null);
    // Si ja no és una localització, la posició no es veu: no pot ser el motiu de no poder desar.
    if (!this.isLocation()) this.form.patchValue({ mapX: null, mapY: null });
    const campaignId = this.context.campaign()?.id;
    if (this.form.invalid) focusFirstInvalid(this.host.nativeElement);
    if (!campaignId || this.form.invalid || this.pending()) return;

    const value = this.form.getRawValue();
    const data: EntityData = {
      type: value.type as EntityType,
      name: value.name.trim(),
      // Un camp buit vol dir «sense»: s'envia null perquè l'API l'esborri.
      description: value.description.trim() || null,
      imageUrl: value.imageUrl.trim() || null,
      isSecret: value.isSecret,
      // Només una localització va al mapa: per a la resta, null (també treu el pin si en tenia).
      mapX: value.type === 'location' ? value.mapX : null,
      mapY: value.type === 'location' ? value.mapY : null,
    };

    this.pending.set(true);
    try {
      const id = this.entityId();
      if (id) {
        await this.entityService.update(campaignId, id, data);
        await this.router.navigate([this.back()], { relativeTo: this.route });
      } else {
        const created = await this.entityService.create(campaignId, data);
        const next = this.fromMap() ? [this.back()] : ['..', created.id];
        await this.router.navigate(next, { relativeTo: this.route });
      }
    } catch (error) {
      this.formError.set(apiErrorMessage(error, 'No s’ha pogut desar l’entitat. Torna-ho a provar'));
    } finally {
      this.pending.set(false);
    }
  }
}
